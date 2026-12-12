import { TabPageHeader } from "@/components/dashboard/InnerPageBar"
import { requireDashboardAccess } from "@/lib/auth/getAuthUser"
import { getCompany, requireOwnerAccess, isAdminOverrideActive } from "@/lib/dashboard/getCompany"
import { createAdminClient } from "@/lib/supabase/admin"
import { getRestorableCompanies } from "@/lib/accountDeletion"
import RecentlyDeleted from "./RecentlyDeleted"
import { redirect } from "next/navigation"
import Link from "next/link"
import InstallButton from "@/components/dashboard/InstallButton"
import { TYPE, TEXT_OPACITY, ICON, GREEN } from "@/lib/dashboard/typography"

function ChevronRight() {
  return (
    <svg width={ICON.action} height={ICON.action} viewBox="0 0 24 24" fill="none"
      stroke={`rgba(255,255,255,${TEXT_OPACITY.disabled})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  )
}

function Row({ href, external, label, sub, children }: { href: string; external?: boolean; label: string; sub?: string; children?: React.ReactNode }) {
  return (
    <Link href={href} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} style={{ textDecoration: "none", display: "block" }}>
      <div style={{
        borderRadius: 14, backgroundColor: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.06)",
        padding: "15px 18px",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
      }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, ...TYPE.subhead, color: "white" }}>{label}</p>
          {sub && <p style={{ margin: "2px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>{sub}</p>}
        </div>
        {children ?? <ChevronRight />}
      </div>
    </Link>
  )
}

export default async function BusinessInfoPage() {
  const user = await requireDashboardAccess()

  const company = await getCompany(user?.id ?? "", user?.email ?? "")
  if (!company) redirect(user ? "/select" : "/admin")
  if (!(await requireOwnerAccess(user?.id ?? "", user?.email ?? "", company))) redirect("/photos")

  // Deleting is for the signed-in owner only, never an admin "View As" session.
  const canDelete = !!user?.email && !(await isAdminOverrideActive())
  const recentlyDeleted = canDelete
    ? (await getRestorableCompanies(createAdminClient(), user!.id, user!.email!.toLowerCase())).map(c => ({
        id: c.id,
        name: c.name,
        until: new Date(c.deletion_purge_after ?? Date.now()).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/Phoenix" }),
      }))
    : []

  return (
    <main style={{ padding: "0 20px 60px" }}>
      <TabPageHeader bleed={20} gutter={20} title="Business Info" />
      <div style={{ height: 20 }} />

      <section style={{ marginBottom: 24 }}>
        <p style={{ margin: "0 0 8px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
          Your Business
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Row href="/site" label="Logo, name & contact info" sub="Shown on your public website" />
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <p style={{ margin: "0 0 8px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
          Your Account
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ borderRadius: 14, padding: "15px 18px", backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <p style={{ margin: "0 0 2px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Signed in as</p>
            <p style={{ margin: 0, ...TYPE.subhead, color: "white" }}>{user?.email ?? "Found Admin (viewing as)"}</p>
          </div>
          <Row href="/auth/set-password" label="Change password" />
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <p style={{ margin: "0 0 8px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
          More
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <InstallButton />
          <Row href="mailto:hello@foundco.app" label="Get help" />
        </div>
      </section>

      {canDelete && <RecentlyDeleted items={recentlyDeleted} />}

      {canDelete && (
        <section style={{ marginBottom: 24 }}>
          <Link href={`/delete-account?business=${encodeURIComponent(company.id)}`} style={{ textDecoration: "none", display: "block" }}>
            <div style={{
              borderRadius: 14, backgroundColor: "rgba(255,69,58,0.08)",
              border: "1px solid rgba(255,69,58,0.22)", padding: "15px 18px",
            }}>
              <p style={{ margin: 0, ...TYPE.subhead, color: "#FF453A", fontWeight: 600 }}>Delete {company.name}</p>
              <p style={{ margin: "2px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                Only this business. Your other businesses stay.
              </p>
            </div>
          </Link>
          <Link href="/delete-account" style={{ display: "block", textAlign: "center", padding: "16px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, textDecoration: "none" }}>
            Delete my whole account
          </Link>
        </section>
      )}

      <p style={{ textAlign: "center", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})`, padding: "8px 0 0" }}>
        v2026.5
      </p>
    </main>
  )
}
