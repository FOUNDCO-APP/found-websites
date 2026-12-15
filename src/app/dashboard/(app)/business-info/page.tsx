import { TabPageHeader } from "@/components/dashboard/InnerPageBar"
import { requireDashboardAccess } from "@/lib/auth/getAuthUser"
import { getCompany, requireOwnerAccess, isAdminOverrideActive } from "@/lib/dashboard/getCompany"
import { redirect } from "next/navigation"
import Link from "next/link"
import { GREEN } from "@/lib/dashboard/typography"
import { formatPhoneDisplay } from "@/lib/formatPhone"

const EDIT_HREF = "/site?open=contact"
const MUTED = "rgba(255,255,255,0.6)"

const ICONS = {
  name: "M4 21V8l8-5 8 5v13M9 21v-6h6v6",
  phone: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  email: "M4 4h16v16H4zM4 6l8 7 8-7",
  address: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?"
}

export default async function BusinessInfoPage() {
  const user = await requireDashboardAccess()

  const company = await getCompany(user?.id ?? "", user?.email ?? "")
  if (!company) redirect(user ? "/select" : "/admin")
  if (!(await requireOwnerAccess(user?.id ?? "", user?.email ?? "", company))) redirect("/photos")

  // Deleting is for the signed-in owner only, never an admin "View As" session.
  const canDelete = !!user?.email && !(await isAdminOverrideActive())

  const cityLine = [company.city, company.state].filter(Boolean).join(", ")
  const streetLine = [company.address, company.city].filter(Boolean).join(", ")
  const rows = [
    { key: "name", label: "Business name", value: company.name || "Add your business name" , empty: !company.name },
    { key: "phone", label: "Phone", value: company.phone ? formatPhoneDisplay(company.phone) : "Add a phone number", empty: !company.phone },
    { key: "email", label: "Email", value: company.email || "Add an email", empty: !company.email },
    { key: "address", label: "Address", value: streetLine || "Add your address", empty: !streetLine },
  ] as const

  return (
    <main style={{ padding: "0 20px 60px" }}>
      <TabPageHeader bleed={20} gutter={20} title="Business Info" />

      <section style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, marginTop: 18, marginBottom: 26 }}>
        <div style={{ width: 96, height: 96, borderRadius: 24, backgroundColor: "#1A1F1C", border: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          {company.logo_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={company.logo_url} alt={`${company.name} logo`} style={{ width: "100%", height: "100%", objectFit: "contain", padding: 10, boxSizing: "border-box" }} />
            : <span aria-hidden="true" style={{ fontSize: 30, fontWeight: 800, color: GREEN }}>{initials(company.name ?? "")}</span>}
        </div>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: "-0.4px", color: "white" }}>{company.name}</h1>
          {cityLine && <p style={{ margin: "4px 0 0", fontSize: 15, color: MUTED }}>{cityLine}</p>}
        </div>
        <Link href={EDIT_HREF} style={{ height: 36, padding: "0 16px", borderRadius: 18, backgroundColor: "#1A221D", color: GREEN, fontSize: 15, fontWeight: 650, textDecoration: "none", display: "flex", alignItems: "center" }}>
          {company.logo_url ? "Change logo" : "Add your logo"}
        </Link>
      </section>

      <section style={{ marginBottom: 26 }}>
        <h2 style={{ margin: "0 0 10px", fontSize: 20, fontWeight: 700, color: "white" }}>How customers reach you</h2>
        <div style={{ borderRadius: 16, backgroundColor: "#121614" }}>
          {rows.map((r, i) => (
            <Link key={r.key} href={EDIT_HREF} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 16px", textDecoration: "none", borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
              <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: "rgba(50,208,116,0.12)", color: GREEN, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[r.key]} /></svg>
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 13, color: MUTED }}>{r.label}</span>
                <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: r.empty ? GREEN : "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.value}</span>
              </span>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
            </Link>
          ))}
        </div>
        <p style={{ margin: "10px 0 0", fontSize: 14, lineHeight: 1.4, color: MUTED }}>Shown on your website. Your hours live in Schedule.</p>
      </section>

      {canDelete && (
        <section>
          <Link href={`/delete-account?business=${encodeURIComponent(company.id)}`} style={{ display: "block", textAlign: "center", padding: 14, borderRadius: 16, backgroundColor: "rgba(255,69,58,0.08)", color: "#FF6B61", fontSize: 16, fontWeight: 600, textDecoration: "none" }}>
            Delete {company.name}
          </Link>
          <p style={{ margin: "8px 0 0", textAlign: "center", fontSize: 13, color: MUTED }}>Only this business. Your other businesses stay.</p>
        </section>
      )}
    </main>
  )
}
