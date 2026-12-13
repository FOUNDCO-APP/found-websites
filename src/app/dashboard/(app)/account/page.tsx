import { redirect } from "next/navigation"
import { TabPageHeader } from "@/components/dashboard/InnerPageBar"
import { requireDashboardAccess } from "@/lib/auth/getAuthUser"
import { getAllCompanies, getCompany, requireOwnerAccess, isAdminOverrideActive } from "@/lib/dashboard/getCompany"
import { createAdminClient } from "@/lib/supabase/admin"
import { getOwnedLiveCompanies, getRestorableCompanies } from "@/lib/accountDeletion"
import AccountClient from "./AccountClient"

export const dynamic = "force-dynamic"

// Everything about *you* (your businesses, deleted ones, your login) lives
// here, one tap from the gear. Business Info only covers the business you
// are in, so nothing about another business ever shows up inside it.
export default async function AccountPage() {
  const user = await requireDashboardAccess()
  const company = await getCompany(user?.id ?? "", user?.email ?? "")
  if (!company) redirect(user ? "/select" : "/admin")
  if (!(await requireOwnerAccess(user?.id ?? "", user?.email ?? "", company))) redirect("/photos")

  const isAdminView = !user?.email || (await isAdminOverrideActive())
  const email = user?.email?.toLowerCase() ?? ""
  const admin = createAdminClient()

  const [all, owned, restorable] = isAdminView
    ? [[], [], []]
    : await Promise.all([
        getAllCompanies(user!.id, email),
        getOwnedLiveCompanies(admin, user!.id, email),
        getRestorableCompanies(admin, user!.id, email),
      ])
  const ownedIds = new Set(owned.map(c => c.id))

  const live = company.subscription_status === "active" || company.subscription_status === "trialing" || company.is_comp

  return (
    <main style={{ padding: "0 20px 60px" }}>
      <TabPageHeader bleed={20} gutter={20} title="Account" />
      <div style={{ height: 20 }} />
      <AccountClient
        current={{
          id: company.id,
          name: company.name,
          logoUrl: company.logo_url,
          color: company.primary_color,
          live: !!live,
        }}
        others={all.filter(c => c.id !== company.id).map(c => ({
          id: c.id,
          name: c.name,
          color: c.primary_color,
          teamMember: !ownedIds.has(c.id),
        }))}
        recentlyDeleted={restorable.map(c => ({
          id: c.id,
          name: c.name,
          until: new Date(c.deletion_purge_after ?? Date.now()).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/Phoenix" }),
        }))}
        email={user?.email ?? null}
        isAdminView={isAdminView}
        addBusinessUrl={`https://${process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"}/onboarding`}
      />
    </main>
  )
}
