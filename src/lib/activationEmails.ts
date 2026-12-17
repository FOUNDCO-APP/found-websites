import { sendTrackedEmail } from "@/lib/emailLog"
import { polishBusinessName } from "@/lib/copyPolish"
import { foundEmailLogo } from "@/lib/emailBrand"

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || `https://${ROOT_DOMAIN}`
const GREEN = "#32D074"
const BLACK = "#080A09"
const CARD = "#111311"
const MUTED = "#8F938D"

type CompanyEmailRow = {
  id: string
  name: string
  slug: string
  email: string | null
  site_live_email_sent_at?: string | null
  activation_reminder_sent_at?: string | null
  subscription_status?: string | null
}

type AdminClient = any

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
}

function displayBusinessName(name: string) {
  return polishBusinessName(name, name).trim() || name
}

function textButton(label: string, href: string, filled = true) {
  return `<a href="${escapeHtml(href)}" style="display:block;text-align:center;border-radius:999px;padding:17px 22px;text-decoration:none;font-size:15px;font-weight:800;letter-spacing:0.01em;${filled ? `background:${GREEN};color:${BLACK};` : `background:${CARD};color:#F6F6F0;border:1px solid #4D514C;`}">${escapeHtml(label)}</a>`
}

function shell({ eyebrow, title, body, primary, secondary, footer }: {
  eyebrow: string
  title: string
  body: string
  primary: { label: string; href: string }
  secondary?: { label: string; href: string }
  footer: string
}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="supported-color-schemes" content="dark">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${BLACK};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#F6F6F0;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${BLACK};padding:36px 14px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:520px;background:${CARD};border-radius:24px;overflow:hidden;border:1px solid #2B2F2B;">
        <tr>
          <td style="padding:34px 32px 12px;text-align:center;">
            ${foundEmailLogo(20)}
          </td>
        </tr>
        <tr>
          <td style="padding:30px 32px 34px;text-align:left;">
            <p style="margin:0 0 14px;font-size:12px;font-weight:800;letter-spacing:2.4px;text-transform:uppercase;color:${GREEN};">${escapeHtml(eyebrow)}</p>
            <h1 style="margin:0 0 16px;font-size:34px;line-height:1.06;font-weight:800;letter-spacing:-0.02em;color:#F6F6F0;">${escapeHtml(title)}</h1>
            <p style="margin:0 0 30px;font-size:17px;line-height:1.55;color:#B7BAB3;">${escapeHtml(body)}</p>
            ${textButton(primary.label, primary.href, true)}
            ${secondary ? `<div style="height:10px;"></div>${textButton(secondary.label, secondary.href, false)}` : ""}
          </td>
        </tr>
        <tr>
          <td style="padding:22px 32px 28px;border-top:1px solid #2B2F2B;text-align:center;">
            <p style="margin:0;font-size:13px;line-height:1.5;color:${MUTED};">${escapeHtml(footer)}</p>
          </td>
        </tr>
      </table>
      <p style="margin:18px 0 0;font-size:12px;color:#696D67;">Reply anytime. A person will read it.</p>
    </td></tr>
  </table>
</body>
</html>`
}

export function buildSiteLiveEmail(company: { id: string; name: string; slug: string }) {
  const businessName = displayBusinessName(company.name)
  const siteUrl = `https://${company.slug}.${ROOT_DOMAIN}`
  const dashboardUrl = `https://my.${ROOT_DOMAIN}/api/select-company?id=${encodeURIComponent(company.id)}&activated=true`
  return {
    subject: `${businessName} is live.`,
    html: shell({
      eyebrow: "Site live",
      title: `${businessName} is live.`,
      body: "Your site is now open for customers. You can view it, edit details, or manage new leads from your dashboard.",
      primary: { label: "Open Dashboard", href: dashboardUrl },
      secondary: { label: "View Site", href: siteUrl },
      footer: `${company.slug}.${ROOT_DOMAIN}`,
    }),
    text: `${businessName} is live.\n\nYour site is now open for customers. You can view it, edit details, or manage new leads from your dashboard.\n\nOpen Dashboard:\n${dashboardUrl}\n\nView Site:\n${siteUrl}\n\n- The Found Team`,
  }
}

export function buildActivationReminderEmail(company: { name: string; slug: string }) {
  const businessName = displayBusinessName(company.name)
  const siteUrl = `https://${company.slug}.${ROOT_DOMAIN}`
  const activationUrl = `${APP_URL}/activate?slug=${company.slug}`
  return {
    subject: `${businessName} is ready when you are.`,
    html: shell({
      eyebrow: "Preview saved",
      title: `${businessName} is waiting.`,
      body: "Your preview is saved. Add payment when you are ready, and Found will turn the site on for customers.",
      primary: { label: "Activate your site", href: activationUrl },
      secondary: { label: "Preview your site", href: siteUrl },
      footer: `${company.slug}.${ROOT_DOMAIN}`,
    }),
    text: `${businessName} is ready when you are.\n\nYour preview is saved. Add payment to turn it on for customers.\n\nActivate your site:\n${activationUrl}\n\nPreview your site:\n${siteUrl}\n\n- The Found Team`,
  }
}

async function reserveEmailSend(admin: AdminClient, companyId: string, column: "site_live_email_sent_at" | "activation_reminder_sent_at", sentAt: string) {
  return admin
    .from("companies")
    .update({ [column]: sentAt })
    .eq("id", companyId)
    .is("retired_at", null)
    .is(column, null)
    .select("id")
    .maybeSingle()
}

export async function sendSiteLiveEmailOnce(admin: AdminClient, companyId: string) {
  if (!process.env.RESEND_API_KEY) return { sent: false, reason: "missing_resend" }

  const { data: company, error } = await admin
    .from("companies")
    .select("id, name, slug, email, site_live_email_sent_at")
    .eq("id", companyId)
    .is("retired_at", null)
    .maybeSingle()

  if (error || !company?.email) return { sent: false, reason: error?.message ?? "missing_company_email" }
  if (company.site_live_email_sent_at) return { sent: false, reason: "already_sent" }

  const sentAt = new Date().toISOString()
  const { data: reserved, error: markError } = await reserveEmailSend(admin, company.id, "site_live_email_sent_at", sentAt)
  if (markError) return { sent: false, reason: markError.message }
  if (!reserved) return { sent: false, reason: "already_reserved" }

  const email = buildSiteLiveEmail(company)
  await sendTrackedEmail({
    to: company.email,
    subject: email.subject,
    html: email.html,
    text: email.text,
    companyId: company.id,
    recipientType: "client_owner",
    emailType: "site_live",
    source: "activationEmails/sendSiteLiveEmailOnce",
    admin,
  })

  return { sent: true }
}

export async function sendActivationReminderEmailOnce(admin: AdminClient, company: CompanyEmailRow) {
  if (!process.env.RESEND_API_KEY) return { sent: false, reason: "missing_resend" }
  if (!company.email) return { sent: false, reason: "missing_company_email" }
  if (company.activation_reminder_sent_at || company.site_live_email_sent_at) return { sent: false, reason: "already_sent" }
  if (company.subscription_status === "active" || company.subscription_status === "trialing") return { sent: false, reason: "already_active" }

  const sentAt = new Date().toISOString()
  const { data: reserved, error: markError } = await reserveEmailSend(admin, company.id, "activation_reminder_sent_at", sentAt)
  if (markError) return { sent: false, reason: markError.message }
  if (!reserved) return { sent: false, reason: "already_reserved" }

  const email = buildActivationReminderEmail(company)
  await sendTrackedEmail({
    to: company.email,
    subject: email.subject,
    html: email.html,
    text: email.text,
    companyId: company.id,
    recipientType: "client_owner",
    emailType: "activation_reminder",
    source: "activationEmails/sendActivationReminderEmailOnce",
    admin,
  })

  return { sent: true }
}

// Free-trial reminder: Stripe fires customer.subscription.trial_will_end
// 3 days before the first charge. One email per company per trial.
export function buildTrialEndingEmail(company: { id: string; name: string; slug: string }, chargeLabel: string, dateLabel: string) {
  const businessName = displayBusinessName(company.name)
  const billingUrl = `https://my.${ROOT_DOMAIN}/billing`
  const siteUrl = `https://${company.slug}.${ROOT_DOMAIN}`
  const body = `Your free trial ends ${dateLabel}. Your card will be charged ${chargeLabel} then, and ${businessName} stays live with nothing for you to do. Want to change plans or cancel? You can do it anytime before then from Plan & Billing.`
  return {
    subject: `Your Found free trial ends ${dateLabel}`,
    html: shell({
      eyebrow: "Free trial",
      title: "3 days left in your free trial.",
      body,
      primary: { label: "Plan & Billing", href: billingUrl },
      secondary: { label: "View your site", href: siteUrl },
      footer: `${company.slug}.${ROOT_DOMAIN}`,
    }),
    text: `3 days left in your free trial.\n\n${body}\n\nPlan & Billing:\n${billingUrl}\n\nView your site:\n${siteUrl}\n\n- The Found Team`,
  }
}

export async function sendTrialEndingEmailOnce(admin: AdminClient, subscription: {
  customer: string | { id: string } | null
  trial_end: number | null
  metadata?: Record<string, string> | null
  items?: { data: Array<{ price?: { unit_amount?: number | null; currency?: string | null } | null; quantity?: number | null }> }
}) {
  if (!process.env.RESEND_API_KEY) return { sent: false, reason: "missing_resend" }
  if (!subscription.trial_end) return { sent: false, reason: "no_trial" }
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id
  const companyId = subscription.metadata?.company_id
  let query = admin.from("companies").select("id, name, slug, email").is("retired_at", null)
  query = companyId ? query.eq("id", companyId) : query.eq("stripe_customer_id", customerId ?? "")
  const { data: company, error } = await query.maybeSingle()
  if (error || !company?.email) return { sent: false, reason: error?.message ?? "missing_company_email" }

  const since = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
  const { data: prior } = await admin.from("email_log").select("id")
    .eq("company_id", company.id).eq("email_type", "trial_ending").eq("success", true)
    .gte("created_at", since).limit(1)
  if (prior && prior.length > 0) return { sent: false, reason: "already_sent" }

  const cents = (subscription.items?.data ?? []).reduce((sum, item) =>
    sum + (item.price?.unit_amount ?? 0) * (item.quantity ?? 1), 0)
  const currency = subscription.items?.data?.[0]?.price?.currency ?? "usd"
  const chargeLabel = cents > 0
    ? `${new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase(), maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100)}/month`
    : "your monthly plan price"
  const dateLabel = new Date(subscription.trial_end * 1000).toLocaleDateString("en-US", {
    month: "long", day: "numeric", timeZone: "America/Phoenix",
  })

  const email = buildTrialEndingEmail(company, chargeLabel, dateLabel)
  await sendTrackedEmail({
    to: company.email,
    subject: email.subject,
    html: email.html,
    text: email.text,
    companyId: company.id,
    recipientType: "client_owner",
    emailType: "trial_ending",
    source: "activationEmails/sendTrialEndingEmailOnce",
    admin,
  })
  return { sent: true }
}
