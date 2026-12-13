"use server"

import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendTrackedEmail } from "@/lib/emailLog"
import { requestAccountDeletion, requestBusinessDeletion, getOwnedLiveCompanies } from "@/lib/accountDeletion"
import { headers } from "next/headers"
import { checkPublicRateLimit } from "@/lib/security/rateLimit"

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"

async function currentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user?.email ? { supabase, user, email: user.email.toLowerCase() } : null
}

/** Emails a one-time code so a stolen unlocked phone can't delete the account. */
export async function sendDeletionCode(): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const session = await currentUser()
  if (!session) return { ok: false, error: "Sign in again to delete your account." }
  const limit = checkPublicRateLimit(await headers(), { key: `delete-code:${session.user.id}`, limit: 5, windowMs: 15 * 60 * 1000 })
  if (!limit.allowed) return { ok: false, error: "Too many codes sent. Wait a few minutes and try again." }

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: session.email,
    options: { redirectTo: `https://my.${ROOT_DOMAIN}/delete-account` },
  })
  const code = typeof data?.properties?.email_otp === "string" ? data.properties.email_otp : ""
  if (error || !code) return { ok: false, error: "Couldn't send a code. Please try again." }

  const sent = await sendTrackedEmail({
    to: session.email,
    subject: `${code} is your code to delete your Found account`,
    html: simpleEmail(
      "Confirm account deletion",
      `Your code is <strong style="font-size:28px;letter-spacing:0.2em;color:#ffffff;">${code}</strong><br><br>Enter it in Found to finish deleting your account. If you didn't ask for this, ignore this email and nothing will change.`,
    ),
    text: `Your code to delete your Found account: ${code}\n\nIf you didn't ask for this, ignore this email and nothing will change.`,
    recipientType: "client_owner",
    emailType: "account_deletion_code",
    source: "dashboard/delete-account",
    admin,
  })
  if (!sent) return { ok: false, error: "Couldn't send a code. Please try again." }
  return { ok: true, email: session.email }
}

export type DeletionScope = { kind: "business"; businessId: string } | { kind: "account" }

/** What the person must type: DELETE, or the number of businesses when deleting several at once. */
function requiredConfirmation(ownedCount: number, scope: DeletionScope["kind"]) {
  return scope === "account" && ownedCount >= 2 ? String(ownedCount) : "DELETE"
}

export async function confirmAccountDeletion(input: { code: string; typed: string; scope: DeletionScope; expectedCount?: number }): Promise<
  { ok: true; purgeAfter: string; companies: string[]; scope: DeletionScope["kind"] } | { ok: false; error: string }
> {
  const session = await currentUser()
  if (!session) return { ok: false, error: "Sign in again to continue." }

  const limit = checkPublicRateLimit(await headers(), { key: `delete-confirm:${session.user.id}`, limit: 8, windowMs: 15 * 60 * 1000 })
  if (!limit.allowed) return { ok: false, error: "Too many tries. Wait a few minutes and try again." }

  const admin = createAdminClient()
  const owned = await getOwnedLiveCompanies(admin, session.user.id, session.email)
  const expectedTyped = requiredConfirmation(owned.length, input.scope.kind)
  if (input.typed.trim().toUpperCase() !== expectedTyped) {
    return { ok: false, error: expectedTyped === "DELETE" ? "Type DELETE to confirm." : `Type ${expectedTyped} to confirm.` }
  }
  if (input.scope.kind === "business" && !owned.some(c => c.id === (input.scope as { businessId: string }).businessId)) {
    return { ok: false, error: "Only the owner can delete this business." }
  }

  const token = input.code.replace(/\D/g, "")
  if (token.length < 6) return { ok: false, error: "Enter the code from your email." }
  const { data: verified, error: verifyError } = await session.supabase.auth.verifyOtp({ email: session.email, token, type: "email" })
  if (verifyError || verified.user?.id !== session.user.id) {
    return { ok: false, error: "That code didn't work. Check it, or send a new one." }
  }

  let result
  try {
    result = input.scope.kind === "business"
      ? await requestBusinessDeletion(admin, session.user.id, session.email, input.scope.businessId)
      : await requestAccountDeletion(admin, session.user.id, session.email, input.expectedCount ?? owned.length)
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Couldn't delete. Please try again." }
  }

  const until = new Date(result.purgeAfter).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Phoenix" })
  const names = result.companies.join(", ")
  const isBusiness = input.scope.kind === "business"
  const subject = isBusiness ? `${result.companies[0]} is deleted` : "Your Found account is deleted"
  const html = isBusiness
    ? `We took <strong style="color:#ffffff;">${escapeHtml(names)}</strong> offline and stopped its Found billing. Your other businesses and your login are not affected.<br><br>It will be permanently erased on <strong style="color:#ffffff;">${until}</strong>. Changed your mind? Open Found, go to Business Info, and tap Restore before then.<br><br>Payment records are kept for taxes.`
    : result.companies.length
      ? `We took ${escapeHtml(names)} offline and stopped your Found billing.<br><br>Everything will be permanently erased on <strong style="color:#ffffff;">${until}</strong>. Changed your mind? Sign in at my.${ROOT_DOMAIN} before then and tap Restore.<br><br>Payment records are kept for taxes.`
      : "You've been removed from every team on Found and your login is deleted."
  const text = html.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "")
  await sendTrackedEmail({
    to: session.email,
    subject,
    html: simpleEmail(isBusiness ? "Business deleted" : "Your account is deleted", html),
    text,
    recipientType: "client_owner",
    emailType: isBusiness ? "business_deletion_confirmation" : "account_deletion_confirmation",
    source: "dashboard/delete-account",
    admin,
  }).catch(() => null)

  // Deleting one business keeps you signed in to the rest.
  if (!isBusiness) await session.supabase.auth.signOut().catch(() => null)
  return { ok: true, purgeAfter: result.purgeAfter, companies: result.companies, scope: input.scope.kind }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]!))
}

function simpleEmail(title: string, body: string) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#080A09;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#080A09;"><tr><td align="center" style="padding:56px 24px;">
<table width="100%" style="max-width:460px;" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:0 0 40px;"><span style="font-size:16px;font-weight:300;color:#ffffff;letter-spacing:14px;">FOUND</span></td></tr>
<tr><td align="center" style="padding:0 0 20px;"><h1 style="margin:0;font-size:32px;font-weight:300;color:#ffffff;">${title}</h1></td></tr>
<tr><td align="center"><p style="margin:0;font-size:16px;line-height:1.7;color:rgba(255,255,255,0.6);">${body}</p></td></tr>
</table></td></tr></table></body></html>`
}
