"use server"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"

function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
}

async function requireAdmin() {
  const cookieStore = await cookies()
  const adminKey = cookieStore.get("admin_key")?.value
  if (!adminKey || adminKey !== process.env.ADMIN_KEY) throw new Error("Not authorized")
}

// Sets the same cookie the normal company-switcher uses, but scoped to the
// whole root domain (not just whichever host served /admin) so it's read
// correctly on my.foundco.app. Shorter lifetime than a normal switch on
// purpose - this is a support/demo session, not a permanent choice, and
// should naturally expire rather than linger.
//
// Does NOT redirect - the caller (a client component) opens a new tab on
// the click itself, then points that tab here once this resolves. Keeping
// the redirect server-side would navigate the *current* admin tab away,
// which is exactly what Shawn asked not to happen.
export async function setViewAsCookie(companyId: string): Promise<{ success: boolean }> {
  await requireAdmin()
  const { data: eligible, error } = await getAdminClient().from("companies").select("id")
    .eq("id", companyId).is("retired_at", null).maybeSingle()
  if (error || !eligible) return { success: false }
  const cookieStore = await cookies()
  const domain = process.env.NODE_ENV === "production" ? `.${ROOT_DOMAIN}` : undefined
  const currentCompanyId = cookieStore.get("found_company_id")?.value

  if (currentCompanyId && currentCompanyId !== companyId) {
    cookieStore.set("found_admin_previous_company_id", currentCompanyId, {
      path: "/",
      domain,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 60 * 60 * 8,
    })
  }
  cookieStore.set("found_admin_company_id", companyId, {
    path: "/",
    domain,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: 60 * 60 * 8,
  })
  cookieStore.set("found_admin_view", "1", {
    path: "/",
    domain,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: 60 * 60 * 8,
  })
  cookieStore.set("admin_key", process.env.ADMIN_KEY!, {
    path: "/",
    domain,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: 60 * 60 * 8,
  })
  cookieStore.set("found_company_id", companyId, {
    path: "/",
    domain,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 8,
  })
  return { success: true }
}

export async function exitAdminView() {
  const cookieStore = await cookies()
  const domain = process.env.NODE_ENV === "production" ? `.${ROOT_DOMAIN}` : undefined
  const previousCompanyId = cookieStore.get("found_admin_previous_company_id")?.value
  if (previousCompanyId) {
    cookieStore.set("found_company_id", previousCompanyId, {
      path: "/",
      domain,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
    })
  } else {
    cookieStore.delete({ name: "found_company_id", path: "/", domain })
  }
  cookieStore.delete({ name: "found_admin_company_id", path: "/", domain })
  cookieStore.delete({ name: "found_admin_view", path: "/", domain })
  cookieStore.delete({ name: "found_admin_previous_company_id", path: "/", domain })
  redirect(`https://my.${ROOT_DOMAIN}/`)
}

// Comping a business also marks it active - every existing "is this
// account active" check in the app already reads subscription_status, so
// this is what actually unblocks their dashboard/activation banner without
// touching every one of those call sites individually.
export async function toggleComp(companyId: string, value: boolean) {
  await requireAdmin()
  const admin = getAdminClient()
  const patch: Record<string, unknown> = { is_comp: value }
  if (value) patch.subscription_status = "active"
  await admin.from("companies").update(patch).eq("id", companyId)
}

// Separate from is_comp (billing) on purpose - a real client could be
// comped and still deserve to be indexed, and a test company could be a
// full-price account Shawn is just trying out himself. This only controls
// whether src/app/sitemap.ts includes the business.
export async function toggleTest(companyId: string, value: boolean) {
  await requireAdmin()
  const admin = getAdminClient()
  await admin.from("companies").update({ is_test: value }).eq("id", companyId)
}

export async function saveNotes(companyId: string, notes: string) {
  await requireAdmin()
  const admin = getAdminClient()
  await admin.from("companies").update({ admin_notes: notes }).eq("id", companyId)
}

// A Found Pro company's one free/included add-on pick - not billed, not
// Stripe-synced (see src/lib/featureAccess.ts). A single nullable column,
// not a list, so picking a new one always replaces the old one - "one at a
// time" is enforced by the data shape itself, not extra logic here.
export async function setIncludedAddon(companyId: string, addonSlug: string | null) {
  await requireAdmin()
  const admin = getAdminClient()
  await admin.from("companies").update({ included_addon_slug: addonSlug }).eq("id", companyId)
}

// Found Business bundles all 5 add-ons free regardless of industry
// relevance - disabled_addons is what lets a specific one be hidden without
// losing the underlying feature (see toggleAddonVisibility in
// dashboard/(app)/more/actions.ts for the owner-facing equivalent, which
// lives in Edit Website since this is a visibility choice, not a billing
// one). This is the admin-side counterpart, so Shawn can set it up
// correctly before a client ever logs in, same as the Pro-plan
// included-addon picker above.
export async function setDisabledAddon(companyId: string, addonSlug: string, hide: boolean) {
  await requireAdmin()
  const { data, error } = await getAdminClient().rpc("set_addon_visibility_atomic", {
    p_company_id: companyId, p_addon_slug: addonSlug, p_hide: hide,
  })
  if (error || !data?.success) throw new Error("Could not save feature visibility.")
}

// Inbox name override (Dec 13): owners no longer pick it; the name comes from
// the industry. Found HQ can override it for an unusual business. Storage
// never changes: every request keeps its own saved type.
const INBOX_NAME_KEYS = new Set(["lead", "estimate_request", "inquiry", "booking", "reservation", "appointment"])
export async function setInboxName(companyId: string, intent: string | null) {
  await requireAdmin()
  const value = intent && INBOX_NAME_KEYS.has(intent) ? intent : null
  const { error } = await getAdminClient().from("companies").update({ form_intent: value }).eq("id", companyId)
  if (error) throw new Error("Could not save inbox name.")
}
