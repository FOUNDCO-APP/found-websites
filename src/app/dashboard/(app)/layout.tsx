import { requireDashboardAccess } from "@/lib/auth/getAuthUser"
import HomeOnlyHeader from "@/components/dashboard/HomeOnlyHeader"
import PushAlertsSetup from "@/components/dashboard/PushAlertsSetup"
import AppLock from "@/components/dashboard/AppLock"
import { APP_LOCK_BOOT_SCRIPT } from "@/lib/nativeAppLock"
import { getCompany, isAdminOverrideActive, getCompanyRole } from "@/lib/dashboard/getCompany"
import { createAdminClient } from "@/lib/supabase/admin"
import { redirect } from "next/navigation"
import DashboardNav from "@/components/dashboard/DashboardNav"
import DashboardLaunchLoader from "@/components/dashboard/DashboardLaunchLoader"
import UploadStatusProvider from "@/components/dashboard/UploadStatusProvider"
import UploadStatusInline from "@/components/dashboard/UploadStatusInline"
import CustomerActivityTracker from "@/components/dashboard/CustomerActivityTracker"
import InstallPrompt from "@/components/dashboard/InstallPrompt"
import TabDataWarmup from "@/components/dashboard/TabDataWarmup"
import Link from "next/link"
import ActivationBanner from "@/components/dashboard/ActivationBanner"
import { getEffectiveAddons } from "@/lib/featureAccess"
import { exitAdminView } from "@/app/admin/businesses/actions"
import { Suspense } from "react"

import { BLACK } from "@/lib/dashboard/typography"

export const metadata = { title: "Found" }
export const dynamic = "force-dynamic"
export const revalidate = 0

function DashboardShellFallback() {
  return (
    <div style={{ minHeight: "100dvh", backgroundColor: BLACK, fontFamily: "var(--font-inter, system-ui, sans-serif)" }}>
      <HomeOnlyHeader>
        <div aria-hidden className="found-dashboard-header" style={{ height: "env(safe-area-inset-top, 0px)" }} />
      </HomeOnlyHeader>
      <main style={{ maxWidth: 760, margin: "0 auto", padding: "28px 20px 120px" }}>
        <DashboardLaunchLoader compact />
      </main>
    </div>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: APP_LOCK_BOOT_SCRIPT }} />
      <AppLock />
      <Suspense fallback={<DashboardShellFallback />}>
        <DashboardChrome>{children}</DashboardChrome>
      </Suspense>
    </>
  )
}

async function DashboardChrome({ children }: { children: React.ReactNode }) {
  const user = await requireDashboardAccess()
  const admin = createAdminClient()

  const [company, adminKeyValid] = await Promise.all([
    getCompany(user?.id ?? "", user?.email ?? ""),
    isAdminOverrideActive(),
  ])

  if (!company) redirect(adminKeyValid || !user ? "/admin" : "/select")

  const [memberRole, paidAddonSlugs] = company
    ? await Promise.all([
        getCompanyRole(user?.id ?? "", user?.email ?? "", company),
        admin
          .from("addon_subscriptions")
          .select("addon_slug")
          .eq("company_id", company.id)
          .eq("active", true)
          .then(({ data }) => (data ?? []).map((row: { addon_slug: string }) => row.addon_slug)),
      ])
    : [null, [] as string[]]

  const viewingAsAdmin = Boolean(adminKeyValid && company)
  const effectiveAddons = getEffectiveAddons(company?.plan, paidAddonSlugs, company?.included_addon_slug, company?.disabled_addons ?? [])
  const isOwner = memberRole === "owner"
  // Data behind the main tabs, pre-loaded in the background after the page
  // settles. Only endpoints this person can actually open.
  const warmUrls = [
    "/api/company-slug",
    "/api/photos",
    "/api/albums",
    ...(isOwner ? ["/api/leads"] : []),
    ...(isOwner && effectiveAddons.includes("quote_payments") ? ["/api/estimates", "/api/rate-sheet"] : []),
  ]
  const cacheScope = `${user?.id ?? (adminKeyValid ? "found-admin" : "none")}:${company?.id ?? "none"}:${memberRole ?? "none"}`

  return (
    <UploadStatusProvider key={`${user?.id ?? "found-admin"}:${company?.id ?? "none"}`} companyId={company?.id ?? null} accountId={user?.id ?? (adminKeyValid ? "found-admin" : null)}>
    <div style={{ minHeight: "100dvh", backgroundColor: BLACK, fontFamily: "var(--font-inter, system-ui, sans-serif)" }}>
      <CustomerActivityTracker disabled={viewingAsAdmin || !user || !company} />
      <TabDataWarmup scope={cacheScope} urls={warmUrls} />

      {/* Main content shifts right of sidebar on desktop */}
      <div className="found-dashboard-main">

        {/* Header hidden on desktop; sidebar carries wordmark and company name */}
        {/* Home has no top bar (Dec 13): the greeting starts at the top and
            the gear sits on its line. Only a thin blur stays behind the clock
            and battery so scrolled content never collides with them. */}
        <HomeOnlyHeader>
          <div aria-hidden className="found-dashboard-header found-status-scrim" />
          <div aria-hidden className="found-dashboard-header" style={{ height: "env(safe-area-inset-top, 0px)" }} />
        </HomeOnlyHeader>


        {/* Viewing-as-admin banner - always visible while active, never silent */}
        {viewingAsAdmin && company && (
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
            padding: "10px 20px", backgroundColor: "#FF9500", color: "#080A09",
          }}>
            <span style={{ fontSize: 12, fontWeight: 800 }}>
              Viewing as {company.name} (Admin)
            </span>
            <form action={exitAdminView}>
              <button type="submit" style={{
                border: "none", background: "rgba(8,10,9,0.15)", color: "#080A09",
                fontSize: 11, fontWeight: 800, padding: "5px 10px", borderRadius: 100, cursor: "pointer",
              }}>
                Exit
              </button>
            </form>
          </div>
        )}

        <UploadStatusInline />

        {/* Activation banner */}
        {company && company.subscription_status !== "active" && company.subscription_status !== "trialing" && (
          <ActivationBanner
            slug={company.slug}
            companyName={company.name}
            isFoundingMember={!!company.is_founding_member}
          />
        )}

        <div className="found-dashboard-content" style={{ maxWidth: 760, margin: "0 auto", paddingBottom: 120 }}>
          {children}
        </div>

      </div>

      <InstallPrompt trigger="auto" />
      <PushAlertsSetup enabled={!viewingAsAdmin && !!user && !!company && memberRole !== "worker"} />

      <DashboardNav
        companyName={company?.name ?? null}
        newLeadCount={0}
        newOrderCount={0}
        newReservationCount={0}
        newLeadLatestAt={null}
        newOrderLatestAt={null}
        newReservationLatestAt={null}
        industry={company?.industry_category ?? null}
        subIndustry={company?.sub_industry ?? null}
        activeAddons={effectiveAddons}
        plan={company?.plan ?? null}
        primaryIntent={company?.primary_intent ?? null}
        formIntent={company?.form_intent ?? null}
        role={memberRole === "worker" ? "worker" : "owner"}
      />

      <style>{`
        /* No scroll bars in the dashboard (approved Dec 13): the bright
           bar distracted on dark screens. Scrolling still works. */
        html, body { scrollbar-width: none; }
        html::-webkit-scrollbar, body::-webkit-scrollbar,
        .found-dashboard-main *::-webkit-scrollbar { display: none; }
        .found-dashboard-main * { scrollbar-width: none; }
        .found-status-scrim {
          position: fixed; top: 0; left: 0; right: 0; z-index: 40;
          height: env(safe-area-inset-top, 0px);
          background-color: rgba(8,10,9,0.72);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          pointer-events: none;
        }
        html.found-hide-app-header .found-dashboard-header {
          display: none !important;
        }
        @media (min-width: 768px) {
          .found-dashboard-main {
            margin-left: 220px;
          }
          .found-dashboard-header {
            display: none !important;
          }
          .found-dashboard-content {
            padding-top: 28px;
            padding-bottom: 48px !important;
          }
        }
      `}</style>
    </div>
    </UploadStatusProvider>
  )
}
