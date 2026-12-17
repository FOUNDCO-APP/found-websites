"use server"

import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { headers } from "next/headers"
import { sendTrackedEmail } from "@/lib/emailLog"
import { after } from "next/server"
import { notifyBusinessOwners } from "@/lib/server/pushNotifications"
import {
  buildLeadEmail,
  buildAutoReplyEmail,
  buildReservationEmail,
  buildReservationAutoReply,
} from "@/lib/emailBuilders"
import { normalizeSubmittedRequestSource, normalizeSubmittedRequestType } from "@/lib/dashboard/requestKinds"
import { checkPublicRateLimit, publicRateLimitMessage } from "@/lib/security/rateLimit"
import { checkLeadSpam, type SpamCheck } from "@/lib/security/spamGuard"
import { shieldPublicForm, type FormKind } from "@/lib/security/formShield"
import { messageLooksLikePitch } from "@/lib/security/messageCheck"

// Word checks plus the shared form shield (invisible bot check and limits that hold
// across every server). Anything suspicious is saved as held spam and sends nothing.
async function screenSubmission(
  kind: FormKind,
  companyId: string,
  spamCheck: SpamCheck,
  read?: { companyName: string; name?: string; email?: string; service?: string; message?: string },
) {
  const shield = await shieldPublicForm(await headers(), { companyId, kind })
  if (shield.verdict === "block") return { blocked: true as const }
  const reasons = [...spamCheck.reasons, ...shield.reasons]
  let isSpam = spamCheck.isSpam || shield.verdict === "hold"
  // Passed every other check: read the message itself for a typed sales pitch.
  if (!isSpam && read) {
    const pitch = await messageLooksLikePitch(read)
    if (pitch) {
      isSpam = true
      reasons.push(pitch)
    }
  }
  return { blocked: false as const, isSpam, spamCheck: { ...spamCheck, isSpam, reasons } }
}

const TOO_MANY = "Too many requests from this connection. Please call us or try again later."

export async function submitReservation(_: unknown, formData: FormData) {
  const companyId = formData.get("company_id") as string
  const name = (formData.get("name") as string)?.trim()
  const phone = (formData.get("phone") as string)?.trim()
  const email = (formData.get("email") as string)?.trim()
  const date = (formData.get("date") as string)?.trim()
  const time = (formData.get("time") as string)?.trim()
  const partySize = (formData.get("party_size") as string)?.trim()
  const notes = (formData.get("notes") as string)?.trim()
  const website = (formData.get("website") as string)?.trim()
  const formLoadedAt = (formData.get("form_loaded_at") as string)?.trim()

  if (!companyId || !name || !phone || !email || !date || !time) {
    return { success: false, error: "Name, phone, email, date, and time are required." }
  }

  const limit = checkPublicRateLimit(await headers(), { key: `lead-reservation:${companyId}`, limit: 6, windowMs: 10 * 60 * 1000 })
  if (!limit.allowed) return { success: false, error: publicRateLimitMessage(limit) }

  const supabase = await createClient()
  const leadId = crypto.randomUUID()
  const replyToken = crypto.randomUUID()
  const { data: company } = await supabase
    .from("companies")
    .select("name, email, phone, plan")
    .eq("id", companyId)
    .eq("active", true)
    .is("retired_at", null)
    .single()
  if (!company) return { success: false, error: "This form is unavailable." }
  const screened = await screenSubmission("reservation", companyId, checkLeadSpam({ name, phone, email, message: notes, companyName: company?.name, honeypot: website, loadedAt: formLoadedAt }), { companyName: company.name, name, email, message: notes })
  if (screened.blocked) return { success: false, error: TOO_MANY }
  const spamCheck = screened.spamCheck

  const admin = createAdminClient()
  const { error } = await admin
    .from("leads")
    .insert({
      id: leadId,
      company_id: companyId,
      name,
      phone,
      email: email || null,
      message: notes || null,
      type: "reservation_request",
      status: spamCheck.isSpam ? "spam" : "open",
      reply_token: replyToken,
      partial_answers: {
        date,
        time,
        party_size: partySize || null,
        ...(spamCheck.isSpam ? { spam_check: spamCheck } : {}),
      },
    })

  if (error) {
    console.error("Reservation insert error:", error.message)
    return { success: false, error: "Something went wrong. Please call us directly." }
  }

  if (spamCheck.isSpam) return { success: true }

  after(() => notifyBusinessOwners(companyId, {
    title: company.name || "New reservation",
    body: `New reservation request from ${name}${partySize ? `, party of ${partySize}` : ""}`,
    path: `/leads?lead=${leadId}`,
  }))

  const replyUrl = `https://foundco.app/reply/${replyToken}`
  const [hour, minute] = time.split(":")
  const h = parseInt(hour)
  const ampm = h >= 12 ? "PM" : "AM"
  const displayTime = `${h > 12 ? h - 12 : h || 12}:${minute} ${ampm}`
  const displayDate = new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })

  if (company?.email) {
    await sendTrackedEmail({
      from: `Found <hello@foundco.app>`,
      to: company.email,
      subject: `Reservation request: ${name} — ${displayDate} at ${displayTime}`,
      html: buildReservationEmail({ company, name, phone, email, date: displayDate, time: displayTime, partySize, notes, replyUrl }),
      text: `Reservation request from ${name} for ${displayDate} at ${displayTime}${partySize ? ` (party of ${partySize})` : ""}.\nPhone: ${phone}${email ? `\nEmail: ${email}` : ""}${notes ? `\nNotes: ${notes}` : ""}\n\nReply: ${replyUrl}`,
      companyId,
      leadId,
      recipientType: "client_owner",
      emailType: "reservation_notification",
      source: "actions/leads/submitReservation",
    })
  }

  if (email && company) {
    const firstName = name.split(" ")[0]
    await sendTrackedEmail({
      from: `${company.name} <hello@foundco.app>`,
      to: email,
      subject: `Reservation request received, ${firstName}`,
      html: buildReservationAutoReply({ company, name, date: displayDate, time: displayTime, partySize, phone: company.phone }),
      text: `Hi ${firstName},\n\nWe received your reservation request for ${displayDate} at ${displayTime}${partySize ? ` (party of ${partySize})` : ""}. We'll be in touch to confirm.\n\n— ${company.name}`,
      companyId,
      leadId,
      recipientType: "lead",
      emailType: "reservation_auto_reply",
      source: "actions/leads/submitReservation",
    })
  }

  // Pro/Business: auto-save reservation as contact
  if (leadId && company && ["found_pro", "found_business"].includes(company.plan ?? "")) {
    const query = admin.from("contacts").select("id").eq("company_id", companyId)
    const { data: existing } = await (email ? query.eq("email", email) : query.eq("phone", phone)).maybeSingle()
    if (!existing) {
      await admin.from("contacts").insert({
        company_id: companyId,
        name,
        phone: phone || null,
        email: email || null,
        notes: notes || null,
        tags: ["Lead"],
        source: "reservation",
        lead_id: leadId,
      }).then(({ error: e }) => { if (e) console.error("[contacts] auto-create reservation contact error:", e.message) })
    }
  }

  return { success: true }
}

export async function submitLead(_: unknown, formData: FormData) {
  const companyId = formData.get("company_id") as string
  const name = (formData.get("name") as string)?.trim()
  const phone = (formData.get("phone") as string)?.trim()
  const email = (formData.get("email") as string)?.trim()
  const service = (formData.get("service") as string)?.trim()
  const message = (formData.get("message") as string)?.trim()
  const website = (formData.get("website") as string)?.trim()
  const formLoadedAt = (formData.get("form_loaded_at") as string)?.trim()
  const requestType = normalizeSubmittedRequestType(formData.get("request_type"))
  const requestSource = normalizeSubmittedRequestSource(formData.get("request_source"))

  if (!companyId || !name || !phone) {
    return { success: false, error: "Name and phone number are required." }
  }
  if (!email) {
    return { success: false, error: "Email is required so we can send you a confirmation." }
  }

  const limit = checkPublicRateLimit(await headers(), { key: `lead-submit:${companyId}`, limit: 8, windowMs: 10 * 60 * 1000 })
  if (!limit.allowed) return { success: false, error: publicRateLimitMessage(limit) }

  // Collect industry-specific fields into partial_answers
  const extraKeys = ["job_address", "timeline", "budget", "home_type", "sq_footage", "frequency", "event_date", "guest_count", "project_type", "vehicle_info", "urgency"]
  const partialAnswers: Record<string, string> = {}
  for (const key of extraKeys) {
    const val = (formData.get(key) as string)?.trim()
    if (val) partialAnswers[key] = val
  }

  const supabase = await createClient()
  const leadId = crypto.randomUUID()
  const replyToken = crypto.randomUUID()
  const { data: company } = await supabase
    .from("companies")
    .select("name, email, phone, plan, primary_intent")
    .eq("id", companyId)
    .eq("active", true)
    .is("retired_at", null)
    .single()
  if (!company) return { success: false, error: "This form is unavailable." }
  const screened = await screenSubmission("lead", companyId, checkLeadSpam({ name, phone, email, service, message, companyName: company?.name, honeypot: website, loadedAt: formLoadedAt }), { companyName: company.name, name, email, service, message })
  if (screened.blocked) return { success: false, error: TOO_MANY }
  const spamCheck = screened.spamCheck

  const admin = createAdminClient()
  const { error } = await admin
    .from("leads")
    .insert({
      id: leadId,
      company_id: companyId,
      name,
      phone,
      email: email || null,
      service: service || null,
      message: message || null,
      type: requestType,
      source: requestSource,
      status: spamCheck.isSpam ? "spam" : "open",
      reply_token: replyToken,
      partial_answers: Object.keys(partialAnswers).length > 0 || spamCheck.isSpam
        ? { ...partialAnswers, ...(spamCheck.isSpam ? { spam_check: spamCheck } : {}) }
        : null,
    })

  if (error) {
    console.error("Lead insert error:", error.message)
    return { success: false, error: "Something went wrong. Please call us directly." }
  }

  if (spamCheck.isSpam) return { success: true }

  if (company) {
    after(() => notifyBusinessOwners(companyId, {
      title: company.name || "New lead",
      body: `New request from ${name}${service ? `: ${service}` : ""}`,
      path: `/leads?lead=${leadId}`,
    }))
  }

  const replyUrl = `https://foundco.app/reply/${replyToken}`

  // Notify the owner
  if (company?.email) {
    await sendTrackedEmail({
      from: `Found <hello@foundco.app>`,
      to: company.email,
      subject: `New lead: ${name}${service ? ` — ${service}` : ""}`,
      html: buildLeadEmail({ company, name, phone, email, service, message, replyUrl }),
      text: `New lead: ${name}${service ? ` — ${service}` : ""}\nPhone: ${phone}${email ? `\nEmail: ${email}` : ""}${message ? `\nMessage: ${message}` : ""}\n\nReply: ${replyUrl}`,
      companyId,
      leadId,
      recipientType: "client_owner",
      emailType: "lead_notification",
      source: "actions/leads/submitLead",
    })
  }

  // Auto-reply to the customer
  if (email && company) {
    const firstName = name.split(" ")[0]
    await sendTrackedEmail({
      from: `${company.name} <hello@foundco.app>`,
      to: email,
      subject: `We got your message, ${firstName}`,
      html: buildAutoReplyEmail({ company, name, phone: company.phone }),
      text: `Hi ${firstName},\n\nThank you for reaching out to ${company.name}. We received your message and someone will be in touch with you as soon as possible.\n\nIf you need to reach us right away, call us at ${company.phone || "the number on our website"}.\n\n— ${company.name}`,
      companyId,
      leadId,
      recipientType: "lead",
      emailType: "lead_auto_reply",
      source: "actions/leads/submitLead",
    })
  }

  // Pro/Business: auto-save lead as contact (skip if phone/email already exists)
  if (leadId && company && ["found_pro", "found_business"].includes(company.plan ?? "")) {
    const query = admin.from("contacts").select("id").eq("company_id", companyId)
    const { data: existing } = await (email ? query.eq("email", email) : query.eq("phone", phone)).maybeSingle()
    if (!existing) {
      await admin.from("contacts").insert({
        company_id: companyId,
        name,
        phone: phone || null,
        email: email || null,
        notes: message || null,
        tags: ["Lead"],
        source: "website",
        lead_id: leadId,
      }).then(({ error: e }) => { if (e) console.error("[contacts] auto-create error:", e.message) })
    }
  }

  return { success: true }
}
