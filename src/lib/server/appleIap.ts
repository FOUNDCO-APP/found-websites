import "server-only"
import crypto from "node:crypto"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendSiteLiveEmailOnce } from "@/lib/activationEmails"
import { captureFoundActivationCompleted } from "@/lib/foundFunnelServer"

// Apple in-app subscriptions for the FoundCo iPhone app (Dec 17, 2026).
// The app buys a plan with StoreKit; Found then asks Apple directly (App Store
// Server API) what that subscription's real state is and saves it on the
// business. Nothing the phone or a notification says is trusted by itself:
// they only tell Found which subscription to look up.
// A business is paid by card (Stripe) or by Apple, never both.
// Server settings (Vercel): APPLE_IAP_PRIVATE_KEY (.p8), APPLE_IAP_KEY_ID,
// APPLE_IAP_ISSUER_ID, APPLE_IAP_BUNDLE_ID (defaults to app.foundco).
// APPLE_IAP_SANDBOX_COMPANY_IDS: comma-separated UUIDs of approved test businesses.

const BUNDLE_ID = process.env.APPLE_IAP_BUNDLE_ID || "app.foundco"
const HOSTS = {
  Production: "https://api.storekit.itunes.apple.com",
  Sandbox: "https://api.storekit-sandbox.itunes.apple.com",
} as const
export type AppleEnvironment = keyof typeof HOSTS

export const APPLE_PRODUCT_PLANS: Record<string, "found" | "found_pro" | "found_business"> = {
  "app.foundco.starter.monthly": "found",
  "app.foundco.pro.monthly": "found_pro",
  "app.foundco.business.monthly": "found_business",
}
export const APPLE_PRODUCT_IDS = Object.keys(APPLE_PRODUCT_PLANS)

function privateKey(): string | null {
  const raw = process.env.APPLE_IAP_PRIVATE_KEY?.trim()
  if (!raw) return null
  return raw.includes("\\n") ? raw.replace(/\\n/g, "\n") : raw
}

let cachedToken: { value: string; madeAt: number } | null = null

function apiToken(): string | null {
  const key = privateKey()
  const kid = process.env.APPLE_IAP_KEY_ID
  const iss = process.env.APPLE_IAP_ISSUER_ID
  if (!key || !kid || !iss) return null
  const now = Math.floor(Date.now() / 1000)
  if (cachedToken && now - cachedToken.madeAt < 20 * 60) return cachedToken.value
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url")
  const unsigned = `${encode({ alg: "ES256", kid, typ: "JWT" })}.${encode({ iss, iat: now, exp: now + 30 * 60, aud: "appstoreconnect-v1", bid: BUNDLE_ID })}`
  const signature = crypto.sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")
  cachedToken = { value: `${unsigned}.${signature}`, madeAt: now }
  return cachedToken.value
}

/** Reads the middle part of Apple's signed text. Not a trust check. */
export function decodeApplePayload<T = Record<string, unknown>>(jws: unknown): T | null {
  if (typeof jws !== "string") return null
  const parts = jws.split(".")
  if (parts.length !== 3) return null
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as T
  } catch {
    return null
  }
}

type AppleTransaction = {
  transactionId?: string
  originalTransactionId?: string
  bundleId?: string
  productId?: string
  expiresDate?: number
  appAccountToken?: string
  offerType?: number
  offerDiscountType?: string
  revocationDate?: number
  environment?: string
}
type AppleRenewal = { autoRenewStatus?: number; autoRenewProductId?: string }
type AppleStatusResponse = {
  environment?: string
  bundleId?: string
  data?: { lastTransactions?: { originalTransactionId?: string; status?: number; signedTransactionInfo?: string; signedRenewalInfo?: string }[] }[]
}

async function fetchStatuses(transactionId: string, environment: AppleEnvironment): Promise<AppleStatusResponse | "unavailable" | null> {
  const token = apiToken()
  if (!token) return null
  try {
    const response = await fetch(`${HOSTS[environment]}/inApps/v1/subscriptions/${encodeURIComponent(transactionId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    })
    if (!response.ok) {
      if (response.status !== 404) console.error("[appleIap] status lookup failed", environment, response.status)
      return response.status === 404 || response.status === 400 ? null : "unavailable"
    }
    return await response.json() as AppleStatusResponse
  } catch (err) {
    console.error("[appleIap] status lookup error", environment, err)
    return "unavailable"
  }
}

export type AppleSyncResult =
  | { ok: true; active: boolean; plan: string | null; companyId: string }
  | { ok: false; reason: "not_configured" | "not_found" | "wrong_app" | "no_business" | "other_business" | "has_card_plan" | "save_failed" | "sandbox_business" | "environment_conflict" | "apple_unavailable" }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/**
 * Looks one subscription up at Apple and saves its state on the business.
 * transactionId: any transaction of the subscription.
 * companyId: the business the signed-in owner is buying for (from the app).
 * Without it (Apple's notifications) the business is found by the saved
 * subscription, or by the business id Apple carries with the purchase.
 */
export async function syncAppleSubscription(
  transactionId: string,
  options: { companyId?: string; environment?: AppleEnvironment } = {},
): Promise<AppleSyncResult> {
  if (!apiToken()) return { ok: false, reason: "not_configured" }
  if (!/^[0-9]{1,40}$/.test(transactionId)) return { ok: false, reason: "not_found" }

  const order: AppleEnvironment[] = options.environment === "Sandbox" ? ["Sandbox", "Production"] : ["Production", "Sandbox"]
  let statuses: AppleStatusResponse | null = null
  let environment: AppleEnvironment = order[0]
  for (const env of order) {
    const result = await fetchStatuses(transactionId, env)
    if (result === "unavailable") return { ok: false, reason: "apple_unavailable" }
    statuses = result
    if (statuses) { environment = env; break }
  }
  if (!statuses) return { ok: false, reason: "not_found" }
  if (statuses.bundleId && statuses.bundleId !== BUNDLE_ID) return { ok: false, reason: "wrong_app" }

  const candidates = (statuses.data ?? []).flatMap(group => group.lastTransactions ?? [])
    .map(item => ({
      status: item.status ?? 0,
      transaction: decodeApplePayload<AppleTransaction>(item.signedTransactionInfo),
      renewal: decodeApplePayload<AppleRenewal>(item.signedRenewalInfo),
    }))
    .filter(item => item.transaction?.productId && APPLE_PRODUCT_PLANS[item.transaction.productId])
  // Prefer a live subscription, then the newest.
  candidates.sort((a, b) => {
    const live = (s: number) => (s === 1 || s === 4 ? 1 : 0)
    return live(b.status) - live(a.status) || (b.transaction?.expiresDate ?? 0) - (a.transaction?.expiresDate ?? 0)
  })
  const latest = candidates[0]
  if (!latest?.transaction?.originalTransactionId) return { ok: false, reason: "not_found" }
  const tx = latest.transaction
  if (tx.bundleId && tx.bundleId !== BUNDLE_ID) return { ok: false, reason: "wrong_app" }
  const originalId = String(tx.originalTransactionId)
  const boughtFor = typeof tx.appAccountToken === "string" ? tx.appAccountToken.toLowerCase() : null

  const admin = createAdminClient()
  const fields = "id, slug, plan, subscription_status, billing_provider, is_comp, is_test, apple_environment, apple_original_transaction_id, retired_at"
  type Row = { id: string; slug: string | null; plan: string | null; subscription_status: string | null; billing_provider: string | null; is_comp: boolean | null; is_test: boolean | null; apple_environment: string | null; apple_original_transaction_id: string | null; retired_at: string | null }

  const { data: owner } = await admin.from("companies").select(fields).eq("apple_original_transaction_id", originalId).maybeSingle()
  let company = owner as Row | null

  if (company?.apple_environment && company.apple_environment !== environment) {
    return { ok: false, reason: "environment_conflict" }
  }

  if (company && options.companyId && company.id !== options.companyId) {
    if (environment === "Sandbox") return { ok: false, reason: "other_business" }
    // The same Apple ID bought again, this time for another business. Allowed
    // only when the earlier business's plan has ended.
    const earlierLive = ["active", "trialing", "past_due"].includes(String(company.subscription_status ?? ""))
    if (earlierLive || boughtFor !== options.companyId.toLowerCase()) return { ok: false, reason: "other_business" }
    await admin.from("companies").update({ apple_original_transaction_id: null }).eq("id", company.id)
    company = null
  }
  if (!company) {
    // First time Found sees this subscription. It must have been bought for
    // this business: Apple carries the business id with the purchase.
    const targetId = options.companyId ?? (boughtFor && UUID.test(boughtFor) ? boughtFor : null)
    if (!targetId) return { ok: false, reason: "no_business" }
    if (boughtFor && boughtFor !== targetId.toLowerCase()) return { ok: false, reason: "other_business" }
    if (!boughtFor) return { ok: false, reason: "no_business" }
    const { data: target } = await admin.from("companies").select(fields).eq("id", targetId).maybeSingle()
    company = target as Row | null
    if (!company || company.retired_at) return { ok: false, reason: "no_business" }
    const hasOtherPlan = company.billing_provider !== "apple"
      && (company.is_comp || ["active", "trialing", "past_due"].includes(String(company.subscription_status ?? "")))
    if (hasOtherPlan) return { ok: false, reason: "has_card_plan" }
  }

  if (company.retired_at) return { ok: false, reason: "no_business" }
  if (company.apple_environment && company.apple_environment !== environment) {
    return { ok: false, reason: "environment_conflict" }
  }
  if (environment === "Sandbox") {
    const allowed = (process.env.APPLE_IAP_SANDBOX_COMPANY_IDS ?? "")
      .split(",").map(id => id.trim().toLowerCase())
    if (company.is_test !== true || company.is_comp || !allowed.includes(company.id.toLowerCase())) {
      return { ok: false, reason: "sandbox_business" }
    }
  }

  const live = (latest.status === 1 || latest.status === 4) && !tx.revocationDate
  const plan = APPLE_PRODUCT_PLANS[tx.productId as string]
  const expiresAt = tx.expiresDate ? new Date(tx.expiresDate).toISOString() : null
  const trial = live && (tx.offerDiscountType === "FREE_TRIAL" || (tx.offerType === 1 && !tx.offerDiscountType))
  const wasActive = ["active", "trialing"].includes(String(company.subscription_status ?? ""))

  const update: Record<string, string | boolean | null> = {
    billing_provider: "apple",
    apple_original_transaction_id: originalId,
    apple_product_id: tx.productId ?? null,
    apple_expires_at: expiresAt,
    apple_auto_renew: latest.renewal?.autoRenewStatus === 1,
    apple_environment: environment,
  }
  if (live) {
    update.plan = plan
    update.subscription_status = trial ? "trialing" : "active"
    update.pending_setup_intent_secret = null
    if (trial && expiresAt) update.trial_ends_at = expiresAt
  } else {
    // 3 = Apple is retrying the card; 2 = ended; 5 = refunded.
    update.subscription_status = latest.status === 3 ? "past_due" : "canceled"
  }

  let write = admin.from("companies").update(update).eq("id", company.id)
  write = company.apple_environment
    ? write.eq("apple_environment", company.apple_environment)
    : write.is("apple_environment", null)
  write = company.billing_provider
    ? write.eq("billing_provider", company.billing_provider)
    : write.is("billing_provider", null)
  write = company.subscription_status
    ? write.eq("subscription_status", company.subscription_status)
    : write.is("subscription_status", null)
  if (environment === "Sandbox") write = write.eq("is_test", true)
  const { data: saved, error } = await write.select("id").maybeSingle()
  if (error || !saved) {
    console.error("[appleIap] save failed", error?.message ?? "Business state changed")
    return { ok: false, reason: "save_failed" }
  }

  if (environment === "Production" && live && !wasActive) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await sendSiteLiveEmailOnce(admin as any, company.id).catch(err => console.error("[appleIap] site-live email failed", err))
    await captureFoundActivationCompleted({
      company_id: company.id,
      slug: company.slug ?? "",
      plan_name: plan,
      method: "apple",
      value: plan === "found_business" ? 79 : plan === "found_pro" ? 49 : 29,
      currency: "USD",
    }).catch(() => {})
  }
  return { ok: true, active: live, plan: live ? plan : company.plan, companyId: company.id }
}
