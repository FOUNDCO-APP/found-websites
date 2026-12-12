import "server-only"
import Stripe from "stripe"
import type { SupabaseClient } from "@supabase/supabase-js"

// Account deletion (App Store guideline 5.1.1(v)).
// Step 1 (requestAccountDeletion): the owner's businesses go offline right
// away, the Found subscription stops, the custom domain is released, and
// everything is kept for 30 days so signing back in can undo it.
// Step 2 (purgeExpiredDeletions, daily cron): photos, videos, leads,
// contacts, estimates and the site are erased for good. Payment records
// (billing_* tables) are kept for taxes, so the company row stays as an
// anonymous stub they can still point at.

export const DELETION_GRACE_DAYS = 30
const STORAGE_BUCKET = "company-assets"

// Every table whose rows belong to one business. All of these cascade when
// a company row is deleted; we delete them explicitly because the company
// row itself is kept (billing records reference it).
const COMPANY_DATA_TABLES = [
  "estimates", "estimate_rate_sheets", "leads", "contacts", "company_photos", "photo_albums", "media", "projects",
  "website_config", "website_copy_versions", "subscriptions", "addon_subscriptions",
  "company_availability", "availability_blocks", "bookings", "email_campaigns",
  "email_sends", "contact_suppressions", "company_contact_templates",
  "company_locations", "client_activities", "company_members",
  "customer_activity_events", "profiles",
] as const

export type DeletableCompany = {
  id: string
  name: string
  slug: string | null
  email: string | null
  user_id: string | null
  stripe_customer_id: string | null
  deletion_purge_after?: string | null
}

const COMPANY_FIELDS = "id, name, slug, email, user_id, stripe_customer_id, deletion_purge_after"

function ownerFilter(userId: string, email: string) {
  const parts = [`user_id.eq.${userId}`]
  if (email) parts.push(`email.eq.${email}`)
  return parts.join(",")
}

/** Live businesses this person owns (not ones they only work on). */
export async function getOwnedLiveCompanies(admin: SupabaseClient, userId: string, email: string) {
  const { data } = await admin.from("companies").select(COMPANY_FIELDS)
    .is("retired_at", null)
    .or(ownerFilter(userId, email))
    .order("created_at", { ascending: true })
  return (data ?? []) as DeletableCompany[]
}

/** Businesses this person asked to delete that can still be restored. */
export async function getRestorableCompanies(admin: SupabaseClient, userId: string, email: string) {
  const { data } = await admin.from("companies").select(COMPANY_FIELDS)
    .not("deletion_requested_at", "is", null)
    .is("deletion_purged_at", null)
    .gt("deletion_purge_after", new Date().toISOString())
    .or(ownerFilter(userId, email))
    .order("created_at", { ascending: true })
  return (data ?? []) as DeletableCompany[]
}

/** Businesses this person works on as a team member (not the owner). */
export async function getActiveMemberships(admin: SupabaseClient, userId: string, email: string) {
  const parts = [`user_id.eq.${userId}`]
  if (email) parts.push(`email.eq.${email}`)
  const { data } = await admin.from("company_members")
    .select("id, company_id, companies!inner(name, retired_at)")
    .eq("status", "active")
    .or(parts.join(","))
  return ((data ?? []) as unknown as { id: string; company_id: string; companies: { name: string; retired_at: string | null } }[])
    .filter(row => !row.companies.retired_at)
    .map(row => ({ id: row.id, companyId: row.company_id, name: row.companies.name }))
}

async function cancelFoundSubscriptions(company: DeletableCompany): Promise<string | null> {
  if (!company.stripe_customer_id || !process.env.STRIPE_SECRET_KEY) return null
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { timeout: 15000, maxNetworkRetries: 1 })
  // Another business could share this Stripe customer; only cancel the ones
  // that are this business's (matching metadata), or all of them when the
  // customer belongs to this business alone.
  const admin = (await import("@/lib/supabase/admin")).createAdminClient()
  const { count } = await admin.from("companies").select("id", { count: "exact", head: true })
    .eq("stripe_customer_id", company.stripe_customer_id).neq("id", company.id)
    .is("retired_at", null)
  const shared = (count ?? 0) > 0
  const subs = await stripe.subscriptions.list({ customer: company.stripe_customer_id, status: "all", limit: 100 })
  for (const sub of subs.data) {
    if (sub.status === "canceled" || sub.status === "incomplete_expired") continue
    if (shared && sub.metadata?.company_id !== company.id) continue
    await stripe.subscriptions.cancel(sub.id, { invoice_now: false, prorate: false })
  }
  return null
}

async function releaseCustomDomain(admin: SupabaseClient, companyId: string) {
  const { data } = await admin.from("website_config").select("custom_domain").eq("company_id", companyId).maybeSingle()
  const domain = (data?.custom_domain as string | null)?.trim().toLowerCase().replace(/^www\./, "")
  if (!domain) return
  const token = process.env.VERCEL_API_TOKEN
  const projectId = process.env.VERCEL_PROJECT_ID
  if (token && projectId) {
    await Promise.all([domain, `www.${domain}`].map(host =>
      fetch(`https://api.vercel.com/v10/projects/${projectId}/domains/${host}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null)
    ))
  }
  await admin.from("website_config").update({ custom_domain: null, updated_at: new Date().toISOString() }).eq("company_id", companyId)
}

export type DeletionResult = { companies: string[]; leftBusinesses: string[]; purgeAfter: string; problems: string[] }

function purgeAfterFrom(now: Date) {
  return new Date(now.getTime() + DELETION_GRACE_DAYS * 86_400_000).toISOString()
}

/** Takes one business offline, stops its billing, releases its domain. Nothing is erased yet. */
async function retireCompanyForDeletion(admin: SupabaseClient, company: DeletableCompany, userId: string, now: Date, purgeAfter: string, problems: string[]) {
  try {
    await cancelFoundSubscriptions(company)
  } catch (err) {
    problems.push(`billing:${company.id}`)
    console.error("[accountDeletion] subscription cancel failed", company.id, err instanceof Error ? err.message : err)
  }
  try {
    await releaseCustomDomain(admin, company.id)
  } catch {
    problems.push(`domain:${company.id}`)
  }
  const { error } = await admin.from("companies").update({
    retired_at: now.toISOString(),
    active: false,
    deletion_requested_at: now.toISOString(),
    deletion_purge_after: purgeAfter,
    deletion_requested_by: userId,
    updated_at: now.toISOString(),
  }).eq("id", company.id).is("retired_at", null)
  if (error) throw new Error("Couldn't delete this business. Please try again.")
}

/**
 * Deletes ONE business the person owns. Their login and every other
 * business stay exactly as they are. Restorable for 30 days.
 */
export async function requestBusinessDeletion(admin: SupabaseClient, userId: string, email: string, companyId: string): Promise<DeletionResult> {
  const owned = await getOwnedLiveCompanies(admin, userId, email)
  const company = owned.find(c => c.id === companyId)
  if (!company) throw new Error("Only the owner can delete this business.")
  const now = new Date()
  const purgeAfter = purgeAfterFrom(now)
  const problems: string[] = []
  await retireCompanyForDeletion(admin, company, userId, now, purgeAfter, problems)
  return { companies: [company.name], leftBusinesses: [], purgeAfter, problems }
}

/**
 * Deletes the whole account: every business this person owns goes offline,
 * billing stops, domains are released and they leave every team. Nothing is
 * erased yet; restoreAccount() undoes it within 30 days.
 */
export async function requestAccountDeletion(admin: SupabaseClient, userId: string, email: string, expectedOwnedCount?: number): Promise<DeletionResult> {
  const now = new Date()
  const purgeAfter = purgeAfterFrom(now)
  const owned = await getOwnedLiveCompanies(admin, userId, email)
  // The person confirmed a specific number of businesses. If that changed
  // since the screen loaded, stop rather than delete something they didn't see.
  if (expectedOwnedCount !== undefined && expectedOwnedCount !== owned.length) {
    throw new Error("Your businesses changed while this screen was open. Go back and try again.")
  }
  const memberships = await getActiveMemberships(admin, userId, email)
  const ownedIds = new Set(owned.map(c => c.id))
  const problems: string[] = []

  for (const company of owned) {
    await retireCompanyForDeletion(admin, company, userId, now, purgeAfter, problems)
  }

  const leaving = memberships.filter(m => !ownedIds.has(m.companyId))
  if (leaving.length) {
    await admin.from("company_members").update({ status: "revoked" }).in("id", leaving.map(m => m.id))
  }

  // Someone who only worked on other people's businesses has nothing to
  // keep for 30 days: remove their login now.
  if (owned.length === 0) {
    await admin.auth.admin.deleteUser(userId).catch(() => null)
  }

  return { companies: owned.map(c => c.name), leftBusinesses: leaving.map(m => m.name), purgeAfter, problems }
}

async function restoreCompanies(admin: SupabaseClient, companies: DeletableCompany[]) {
  if (!companies.length) return []
  const { error } = await admin.from("companies").update({
    retired_at: null,
    active: true,
    deletion_requested_at: null,
    deletion_purge_after: null,
    deletion_requested_by: null,
    updated_at: new Date().toISOString(),
  }).in("id", companies.map(c => c.id))
  if (error) throw new Error("Couldn't restore. Please try again.")
  return companies
}

/** Brings back every deleted business within the 30 days. Billing must be restarted. */
export async function restoreAccount(admin: SupabaseClient, userId: string, email: string) {
  return restoreCompanies(admin, await getRestorableCompanies(admin, userId, email))
}

/** Brings back one deleted business within the 30 days. */
export async function restoreBusiness(admin: SupabaseClient, userId: string, email: string, companyId: string) {
  const companies = (await getRestorableCompanies(admin, userId, email)).filter(c => c.id === companyId)
  return restoreCompanies(admin, companies)
}

async function listAllPaths(admin: SupabaseClient, prefix: string): Promise<string[]> {
  const bucket = admin.storage.from(STORAGE_BUCKET)
  const out: string[] = []
  const folders = [prefix.replace(/\/$/, "")]
  while (folders.length) {
    const folder = folders.pop()!
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await bucket.list(folder, { limit: 1000, offset })
      if (error || !data?.length) break
      for (const item of data) {
        const path = `${folder}/${item.name}`
        if (item.id === null) folders.push(path)
        else out.push(path)
      }
      if (data.length < 1000) break
    }
  }
  return out
}

function storagePathsInText(text: string): string[] {
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`
  const paths = new Set<string>()
  let index = text.indexOf(marker)
  while (index !== -1) {
    const rest = text.slice(index + marker.length)
    const end = rest.search(/["'\s?#)\\]/)
    const path = decodeURIComponent(end === -1 ? rest : rest.slice(0, end))
    if (path) paths.add(path)
    index = text.indexOf(marker, index + marker.length)
  }
  return [...paths]
}

/** Erases one business for good, keeping only payment records. */
export async function purgeCompany(admin: SupabaseClient, companyId: string) {
  const { data: company } = await admin.from("companies").select("*").eq("id", companyId).single()
  if (!company || !company.deletion_requested_at || company.deletion_purged_at) return { skipped: true }

  // Files: everything under the business's folders, plus any file its
  // records point at (onboarding uploads live under a session folder).
  const { data: config } = await admin.from("website_config").select("*").eq("company_id", companyId).maybeSingle()
  const paths = new Set<string>([
    ...storagePathsInText(JSON.stringify(company)),
    ...storagePathsInText(JSON.stringify(config ?? {})),
  ])
  for (const prefix of [companyId, `logos/${companyId}`, `site-icons/${companyId}`]) {
    for (const path of await listAllPaths(admin, prefix)) paths.add(path)
  }
  const list = [...paths]
  for (let i = 0; i < list.length; i += 100) {
    const { error } = await admin.storage.from(STORAGE_BUCKET).remove(list.slice(i, i + 100))
    if (error) throw new Error(`storage remove failed: ${error.message}`)
  }

  for (const table of COMPANY_DATA_TABLES) {
    const { error } = await admin.from(table).delete().eq("company_id", companyId)
    if (error && !/does not exist|schema cache/i.test(error.message)) {
      throw new Error(`delete ${table} failed: ${error.message}`)
    }
  }
  await admin.from("email_log").update({ company_id: null }).eq("company_id", companyId)
  await admin.from("sales_prospects").update({ linked_company_id: null }).eq("linked_company_id", companyId)

  // Keep an anonymous stub so payment records still have something to
  // point at; nothing that identifies the owner or their customers stays.
  const now = new Date().toISOString()
  const { error } = await admin.from("companies").update({
    name: "Deleted business",
    slug: `deleted-${companyId.slice(0, 8)}`,
    email: null, phone: null, address: null, city: null, state: null, zip: null,
    contact_name: null, lead_phone: null, lead_email: null, logo_url: null, logo_white_url: null,
    google_place_id: null, photo_keywords: null, admin_notes: null, comp_reason: null,
    deferred_payment_note: null, pending_setup_intent_secret: null, user_id: null,
    active: false, deletion_purged_at: now, updated_at: now,
  }).eq("id", companyId)
  if (error) throw new Error(`company scrub failed: ${error.message}`)

  return { skipped: false, files: list.length, ownerId: company.deletion_requested_by as string | null, ownerEmail: company.email as string | null }
}

/** Removes the login once the person has nothing left on Found. */
export async function deleteLoginIfUnused(admin: SupabaseClient, userId: string | null, email: string | null) {
  if (!userId) return false
  const filter = ownerFilter(userId, email ?? "")
  const [{ count: owned }, { count: pending }, { count: member }] = await Promise.all([
    admin.from("companies").select("id", { count: "exact", head: true }).is("retired_at", null).or(filter),
    admin.from("companies").select("id", { count: "exact", head: true }).not("deletion_requested_at", "is", null).is("deletion_purged_at", null).or(filter),
    admin.from("company_members").select("id", { count: "exact", head: true }).eq("status", "active").or(filter),
  ])
  if ((owned ?? 0) + (pending ?? 0) + (member ?? 0) > 0) return false
  const { error } = await admin.auth.admin.deleteUser(userId)
  return !error
}

export async function purgeExpiredDeletions(admin: SupabaseClient, limit = 10) {
  const { data } = await admin.from("companies").select("id")
    .not("deletion_requested_at", "is", null)
    .is("deletion_purged_at", null)
    .lte("deletion_purge_after", new Date().toISOString())
    .limit(limit)
  const results: { id: string; ok: boolean; error?: string }[] = []
  for (const row of data ?? []) {
    try {
      const result = await purgeCompany(admin, row.id)
      if (!result.skipped) await deleteLoginIfUnused(admin, result.ownerId ?? null, result.ownerEmail ?? null)
      results.push({ id: row.id, ok: true })
    } catch (err) {
      results.push({ id: row.id, ok: false, error: err instanceof Error ? err.message : "unknown" })
    }
  }
  return results
}
