import { requireDashboardAccess } from "@/lib/auth/getAuthUser"
import { getCompany, isAdminOverrideActive, requireOwnerAccess } from "@/lib/dashboard/getCompany"
import { createAdminClient } from "@/lib/supabase/admin"
import { redirect } from "next/navigation"
import SiteEditor from "./SiteEditor"
import { getImportedStockPhotos } from "@/lib/ownerStockLibrary"

export default async function SitePage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const { open } = await searchParams
  const user = await requireDashboardAccess()
  const company = await getCompany(user?.id ?? "", user?.email ?? "")
  if (!company) redirect(user ? "/select" : "/admin")
  // Everything below only depends on the company, so load it all at once.
  // The owner check still decides what renders: nothing is shown to a
  // worker, who is sent to Photos.
  const admin = createAdminClient()
  const [isOwner, enableDomainConnectProbe, { data: config }, { data: photos }, { data: mediaPhotos }, { data: addonRows }, importedPhotos] = await Promise.all([
    requireOwnerAccess(user?.id ?? "", user?.email ?? "", company),
    isAdminOverrideActive(),
    admin.from("website_config").select("*").eq("company_id", company.id).single(),
    admin.from("company_photos").select("id, url, website_section, in_gallery, poster_url, thumb_url, album_id, for_social, created_at").eq("company_id", company.id).order("created_at", { ascending: false }),
    admin.from("media").select("id, url").eq("company_id", company.id).eq("website_flag", true),
    admin.from("addon_subscriptions").select("addon_slug").eq("company_id", company.id).eq("active", true),
    getImportedStockPhotos(admin, company.id),
  ])
  if (!isOwner) redirect("/photos")

  const stockImages = (config?.stock_images as string[]) ?? []
  const selectablePhotos = [...new Map([...(photos ?? []), ...importedPhotos].map(photo => [photo.id, photo])).values()]

  return (
    <SiteEditor
      company={{
        id: company.id,
        name: company.name,
        slug: company.slug,
        contact_name: company.contact_name,
        sub_industry: company.sub_industry,
        phone: company.phone,
        email: company.email,
        city: company.city,
        state: company.state,
        address: company.address,
        zip: company.zip,
        address_visible: company.address_visible,
        logo_url: company.logo_url,
        logo_white_url: company.logo_white_url,
      }}
      config={config}
      photos={selectablePhotos}
      stockImages={stockImages}
      mediaPhotos={mediaPhotos ?? []}
      primaryIntent={company.primary_intent ?? 'visit'}
      industryCategory={company.industry_category ?? ''}
      activeAddons={(addonRows ?? []).map((row: { addon_slug: string }) => row.addon_slug)}
      plan={company.plan}
      subscriptionStatus={company.subscription_status}
      bookingCtaLabel={company.booking_cta_label ?? null}
      vibe={company.vibe ?? 'bold'}
      layoutOverride={company.layout_override ?? null}
      primaryColor={company.primary_color}
      navbarDark={company.navbar_dark ?? false}
      includedAddonSlug={company.included_addon_slug ?? null}
      disabledAddons={company.disabled_addons ?? []}
      startOnContact={open === "contact"}
      enableDomainConnectProbe={enableDomainConnectProbe}
    />
  )
}
