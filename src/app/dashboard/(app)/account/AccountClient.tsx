"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { performSignOut } from "@/lib/auth/clientSignOut"
import InstallButton from "@/components/dashboard/InstallButton"
import { TYPE, TEXT_OPACITY, ICON, GREEN } from "@/lib/dashboard/typography"
import RecentlyDeleted from "./RecentlyDeleted"
import AppSettings from "./AppSettings"

type Other = { id: string; name: string; color: string | null; teamMember: boolean }

const SHOW_FIRST = 4
const groupStyle: React.CSSProperties = {
  borderRadius: 16, backgroundColor: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.06)", overflow: "hidden",
}
const rowStyle: React.CSSProperties = {
  minHeight: 52, padding: "0 16px", display: "flex", alignItems: "center", gap: 12,
  borderTop: "1px solid rgba(255,255,255,0.06)", textDecoration: "none", color: "white",
  width: "100%", boxSizing: "border-box", background: "none", borderLeft: "none", borderRight: "none",
  borderBottom: "none", fontFamily: "inherit", textAlign: "left", cursor: "pointer",
}

function Chevron() {
  return (
    <svg width={ICON.action} height={ICON.action} viewBox="0 0 24 24" fill="none"
      stroke={`rgba(255,255,255,${TEXT_OPACITY.disabled})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 style={{ margin: "0 0 10px 4px", fontSize: 22, fontWeight: 800, color: "white", letterSpacing: "-0.01em" }}>{children}</h2>
}

function Avatar({ name, color, size = 34, logoUrl }: { name: string; color: string | null; size?: number; logoUrl?: string | null }) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt="" style={{ width: size, height: size, borderRadius: size * 0.26, objectFit: "contain", backgroundColor: "white", flexShrink: 0 }} />
    )
  }
  return (
    <span aria-hidden="true" style={{
      width: size, height: size, borderRadius: size * 0.26, flexShrink: 0,
      backgroundColor: color || GREEN, color: "white", opacity: 0.92,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.42, fontWeight: 800,
    }}>{name.trim()[0]?.toUpperCase() ?? "?"}</span>
  )
}

function LinkRow({ href, label, first, external }: { href: string; label: string; first?: boolean; external?: boolean }) {
  const style = { ...rowStyle, borderTop: first ? "none" : rowStyle.borderTop }
  const inner = (<><span style={{ flex: 1, ...TYPE.subhead }}>{label}</span><Chevron /></>)
  return external
    ? <a href={href} style={style}>{inner}</a>
    : <Link href={href} style={style}>{inner}</Link>
}

export default function AccountClient({
  current, others, recentlyDeleted, email, isAdminView, addBusinessUrl,
}: {
  current: { id: string; name: string; logoUrl: string | null; color: string | null; live: boolean }
  others: Other[]
  recentlyDeleted: { id: string; name: string; until: string }[]
  email: string | null
  isAdminView: boolean
  addBusinessUrl: string
}) {
  const router = useRouter()
  const [showAll, setShowAll] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const visible = showAll ? others : others.slice(0, SHOW_FIRST)

  function switchTo(id: string) {
    if (pendingId) return
    setPendingId(id)
    window.location.assign(`/api/select-company?id=${encodeURIComponent(id)}`)
  }

  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    await performSignOut()
    router.push("/login")
    router.refresh()
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* 1. The business you're in */}
      <section>
        <SectionTitle>This business</SectionTitle>
        <div style={groupStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: 16 }}>
            <Avatar name={current.name} color={current.color} logoUrl={current.logoUrl} size={52} />
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 19, fontWeight: 700, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{current.name}</p>
              <p style={{ margin: "4px 0 0", fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: current.live ? GREEN : `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                {current.live ? "● YOU'RE LIVE" : "NOT LIVE YET"}
              </p>
            </div>
          </div>
          <LinkRow href="/business-info" label="Business Info" />
          <LinkRow href="/team" label="Team" />
          <LinkRow href="/billing" label="Billing & Plan" />
        </div>
      </section>

      {/* 2. Everything else you own or work on */}
      {!isAdminView && (
        <section>
          <SectionTitle>Your businesses</SectionTitle>
          {others.length > 0 && (
            <div style={groupStyle}>
              {visible.map((b, i) => (
                <button key={b.id} type="button" onClick={() => switchTo(b.id)} disabled={!!pendingId}
                  style={{ ...rowStyle, borderTop: i === 0 ? "none" : rowStyle.borderTop, opacity: pendingId && pendingId !== b.id ? 0.45 : 1 }}>
                  <Avatar name={b.name} color={b.color} />
                  <span style={{ flex: 1, minWidth: 0, ...TYPE.subhead, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.name}</span>
                  {b.teamMember && (
                    <span style={{ flexShrink: 0, fontSize: 10, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: "#FF9500", backgroundColor: "rgba(255,149,0,0.12)", borderRadius: 6, padding: "2px 7px" }}>Team</span>
                  )}
                  <span style={{ flexShrink: 0, fontSize: 14, color: pendingId === b.id ? GREEN : `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                    {pendingId === b.id ? "Opening…" : "Switch"}
                  </span>
                </button>
              ))}
              {others.length > SHOW_FIRST && (
                <button type="button" onClick={() => setShowAll(v => !v)} style={{ ...rowStyle, justifyContent: "center", color: GREEN, fontWeight: 600, fontSize: 15 }}>
                  {showAll ? "Show fewer" : `Show all ${others.length + 1} businesses`}
                </button>
              )}
            </div>
          )}
          <a href={addBusinessUrl} target="_blank" rel="noreferrer" style={{
            marginTop: others.length ? 10 : 0, minHeight: 52, borderRadius: 16, border: "1px dashed rgba(50,208,116,0.5)",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            color: GREEN, fontSize: 16, fontWeight: 600, textDecoration: "none",
          }}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>+</span> Add a business
          </a>
        </section>
      )}

      {/* 3. Deleted businesses, restorable for 30 days */}
      {!isAdminView && recentlyDeleted.length > 0 && (
        <RecentlyDeleted items={recentlyDeleted} />
      )}

      {/* App settings: FoundCo iPhone app only (renders nothing elsewhere) */}
      {!isAdminView && email && <AppSettings email={email.toLowerCase()} />}

      {/* 4. You */}
      <section>
        <SectionTitle>Your account</SectionTitle>
        <div style={groupStyle}>
          <div style={{ padding: "12px 16px" }}>
            <p style={{ margin: 0, ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Signed in as</p>
            <p style={{ margin: "2px 0 0", ...TYPE.subhead, color: "white", overflow: "hidden", textOverflow: "ellipsis" }}>{email ?? "Found Admin (viewing as)"}</p>
          </div>
          {!isAdminView && <LinkRow href="/auth/set-password" label="Change password" />}
          <LinkRow href="mailto:hello@foundco.app" label="Get help" external />
          <button type="button" onClick={signOut} style={{ ...rowStyle, color: "#FF453A", ...TYPE.subhead }}>
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
        <div style={{ marginTop: 10 }}><InstallButton /></div>
      </section>

      {!isAdminView && (
        <a href="/delete-account" style={{ alignSelf: "center", padding: "6px 12px", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, textDecoration: "none" }}>
          Delete my whole account
        </a>
      )}
      <p style={{ margin: 0, textAlign: "center", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})` }}>v2026.5</p>
    </div>
  )
}
