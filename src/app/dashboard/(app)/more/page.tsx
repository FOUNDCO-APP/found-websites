import { requireDashboardAccess } from "@/lib/auth/getAuthUser"
import { getCompany, requireOwnerAccess, hasMultipleCompanies } from "@/lib/dashboard/getCompany"
import AccountMenu from "@/components/dashboard/AccountMenu"
import { TabPageHeader } from "@/components/dashboard/InnerPageBar"
import DashboardPages, { EditDockButton } from "@/components/dashboard/DashboardPages"
import { getEffectiveAddons } from "@/lib/featureAccess"
import { createAdminClient } from "@/lib/supabase/admin"
import { redirect } from "next/navigation"

export default async function MorePage() {
  const user = await requireDashboardAccess()

  const company = await getCompany(user?.id ?? "", user?.email ?? "")

  // Workers have a dedicated field-work home now. More is an owner-only
  // management surface, so do not show a stripped-down account page here.
  if (company && !(await requireOwnerAccess(user?.id ?? "", user?.email ?? "", company))) {
    redirect("/")
  }

  let activeAddonSlugs: string[] = []
  if (company?.id) {
    const admin = createAdminClient()
    const { data: addonRows } = await admin
      .from("addon_subscriptions")
      .select("addon_slug")
      .eq("company_id", company.id)
      .eq("active", true)
    activeAddonSlugs = (addonRows ?? []).map((r: { addon_slug: string }) => r.addon_slug)
  }
  const hasMultiple = user ? await hasMultipleCompanies(user.id, user.email ?? "") : false
  const effectiveAddonSlugs = getEffectiveAddons(company?.plan, activeAddonSlugs, company?.included_addon_slug, company?.disabled_addons ?? [])

  return (
    <main style={{ padding: "0 20px 60px" }}>
      {/* One glass bar (approved Dec 12); the gear lives here too. */}
      <TabPageHeader bleed={20} gutter={20} title="More" leading={<EditDockButton />} actions={<AccountMenu hasMultiple={hasMultiple} />} />
      <div style={{ height: 12 }} />

      <DashboardPages
        companyName={company?.name ?? null}
        industry={company?.industry_category ?? null}
        subIndustry={company?.sub_industry ?? null}
        activeAddons={effectiveAddonSlugs}
        plan={company?.plan ?? null}
        primaryIntent={company?.primary_intent ?? null}
        formIntent={company?.form_intent ?? null}
      />
    </main>
  )
}
