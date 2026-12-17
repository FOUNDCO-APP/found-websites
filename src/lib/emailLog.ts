import { Resend } from "resend"
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js"

export type EmailRecipientType = "client_owner" | "lead" | "admin" | "team_member" | "prospect"
export type EmailScope = "client" | "found"

function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
}

/**
 * Every outbound email Found sends should go through this - it's the one
 * place that both sends (via Resend) and logs to email_log, so /admin/emails
 * can show a real history instead of nothing. Never throws: a failed send is
 * logged and returned as false rather than blowing up the caller's flow (a
 * failed notification email should never break the underlying action, like
 * a lead being saved or a booking being confirmed). The html/text are stored
 * so Shawn can click into a row and see exactly what was sent, and leadId
 * (where known) links the email back to the lead it came from, so a
 * suspicious email can be flagged at the lead level in one click.
 *
 * emailScope marks whose voice the email speaks in: "client" (default) for
 * anything happening inside a tenant's own business - their leads, bookings,
 * orders, receipts, account access. "found" is reserved for Found Co.'s own
 * internal/operational correspondence (e.g. the new-signup alert to Shawn),
 * not a tenant's business talking to its customers.
 *
 * resend_email_id captures Resend's own message id so the Resend delivery
 * webhook (src/app/api/resend/webhook/route.ts) can match a bounce/delivered
 * event back to this exact row.
 */
function isPlainEmail(value: string): boolean {
  const v = value.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && !v.endsWith("@foundco.app")
}

export async function sendTrackedEmail({
  to,
  bcc,
  subject,
  html,
  text,
  from = "Found <hello@foundco.app>",
  companyId = null,
  leadId = null,
  recipientType,
  emailType,
  source,
  emailScope = "client",
  admin,
  idempotencyKey,
  replyTo,
}: {
  to: string
  bcc?: string | string[]
  subject: string
  html: string
  text: string
  from?: string
  companyId?: string | null
  leadId?: string | null
  recipientType: EmailRecipientType
  emailType: string
  source: string
  emailScope?: EmailScope
  admin?: SupabaseClient
  idempotencyKey?: string
  /** Where the recipient's Reply goes. Customer emails default to the business's own email. */
  replyTo?: string
}): Promise<boolean> {
  const client = admin ?? getAdminClient()

  try {
    const isLeadAutomation = emailType === "lead_notification" || emailType === "lead_auto_reply" || emailType.startsWith("lead_followup_") || emailType === "reservation_notification" || emailType === "reservation_auto_reply"
    // Retired or switched-off businesses never send request emails. Test businesses
    // do (Dec 16): the form shield (bot check, shared limits, spam hold) now guards
    // every public form, so a test site behaves exactly like a real one.
    if (companyId && isLeadAutomation) {
      const { data: tenant, error: tenantError } = await client.from("companies")
        .select("active, retired_at").eq("id", companyId).single()
      if (tenantError || !tenant || !tenant.active || tenant.retired_at) {
        return false
      }
    }
    // A stranger's inbox can't be flooded through Found: the same address gets at
    // most 3 automatic replies a day across every Found site.
    if (emailType === "lead_auto_reply" || emailType === "reservation_auto_reply") {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      const { count } = await client.from("email_log").select("id", { count: "exact", head: true })
        .eq("recipient_email", to).in("email_type", ["lead_auto_reply", "reservation_auto_reply"])
        .eq("success", true).gte("created_at", since)
      if ((count ?? 0) >= 3) return false
    }
    // Emails to a business's customers are sent from hello@foundco.app, so without
    // a reply address a customer's Reply reached Found instead of the business (Dec 17).
    let replyAddress = replyTo
    if (!replyAddress && companyId && recipientType === "lead") {
      const { data: owner } = await client.from("companies").select("email").eq("id", companyId).single()
      if (owner?.email && isPlainEmail(owner.email)) replyAddress = owner.email.trim()
    }
    const resend = new Resend(process.env.RESEND_API_KEY)
    const { data, error } = await resend.emails.send(
      { from, to, bcc, subject, html, text, ...(replyAddress ? { replyTo: replyAddress } : {}) },
      idempotencyKey ? { idempotencyKey } : undefined,
    )
    if (error || !data?.id) {
      throw new Error(error?.message || "Email provider did not accept the message")
    }
    await client.from("email_log").insert({
      company_id: companyId,
      lead_id: leadId,
      recipient_email: to,
      recipient_type: recipientType,
      email_type: emailType,
      subject,
      html,
      text_body: text,
      success: true,
      source,
      email_scope: emailScope,
      resend_email_id: data?.id ?? null,
    })
    return true
  } catch (err) {
    console.error(`[emailLog] send failed (${emailType} from ${source}):`, err)
    try {
      await client.from("email_log").insert({
        company_id: companyId,
        lead_id: leadId,
        recipient_email: to,
        recipient_type: recipientType,
        email_type: emailType,
        subject,
        html,
        text_body: text,
        success: false,
        error: err instanceof Error ? err.message : String(err),
        source,
        email_scope: emailScope,
      })
    } catch (logErr) {
      console.error("[emailLog] failed to write failure row:", logErr)
    }
    return false
  }
}
