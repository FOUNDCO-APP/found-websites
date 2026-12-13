import { requireDashboardAccess } from "@/lib/auth/getAuthUser"
import { getCompany, requireOwnerAccess } from "@/lib/dashboard/getCompany"
import DockOrganizer from "@/components/dashboard/DockOrganizer"
import { getEffectiveAddons } from "@/lib/featureAccess"
import { createAdminClient } from "@/lib/supabase/admin"
import { redirect } from "next/navigation"

// Organize Dock as its own page (approved Dec 12): back arrow returns to More.
export default async function OrganizeDockPage() {
  const user = await requireDashboardAccess()
  const company = await getCompany(user?.id ?? "", user?.email ?? "")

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
  const effectiveAddonSlugs = getEffectiveAddons(company?.plan, activeAddonSlugs, company?.included_addon_slug, company?.disabled_addons ?? [])

  return (
    <DockOrganizer
      companyName={company?.name ?? null}
      industry={company?.industry_category ?? null}
      subIndustry={company?.sub_industry ?? null}
      activeAddons={effectiveAddonSlugs}
      plan={company?.plan ?? null}
      primaryIntent={company?.primary_intent ?? null}
        formIntent={company?.form_intent ?? null}
    />
  )
}
