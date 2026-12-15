"use client"
import { TabPageHeader } from "@/components/dashboard/InnerPageBar"

import { useState } from "react"
import { useFoundConfirm } from "@/components/dashboard/FoundConfirm"
import { GREEN, BLACK, TYPE, TEXT_OPACITY } from "@/lib/dashboard/typography"
import { inviteWorker, revokeWorker, getTeamMembers, type TeamMember } from "@/app/dashboard/(app)/team/actions"

export default function TeamClient({ initialMembers }: { initialMembers: TeamMember[] }) {
  const [members, setMembers] = useState<TeamMember[]>(initialMembers)
  const [email, setEmail] = useState("")
  const [inviting, setInviting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const { confirm: foundConfirm, confirmElement } = useFoundConfirm()

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  async function handleInvite() {
    setError(null)
    setInviting(true)
    try {
      const result = await inviteWorker(email)
      if ("error" in result) {
        setError(result.error)
        return
      }
      setEmail("")
      setShowInvite(false)
      showToast("Invite sent")
      const fresh = await getTeamMembers()
      setMembers(fresh)
    } finally {
      setInviting(false)
    }
  }

  async function handleRevoke(id: string) {
    if (!(await foundConfirm({ title: "Remove this person's access?", message: "They lose access to your business right away.", confirmLabel: "Remove access", cancelLabel: "Keep access", destructive: true }))) return
    const result = await revokeWorker(id)
    if ("error" in result) {
      setError(result.error)
      return
    }
    setMembers(prev => prev.map(m => m.id === id ? { ...m, status: "revoked" } : m))
    showToast("Access removed")
  }

  const [showInvite, setShowInvite] = useState(false)
  const activeMembers = members.filter(m => m.status === "active")
  const muted = `rgba(255,255,255,${TEXT_OPACITY.tertiary})`
  const addedLabel = (iso: string) => {
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? "Active" : `Active · added ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
  }
  const initials = (e: string) => e.split("@")[0].replace(/[^a-zA-Z]/g, " ").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?"

  return (
    <main style={{ padding: "0 20px 60px" }}>
      {confirmElement}
      <TabPageHeader bleed={20} gutter={20} title="Team" />

      <section style={{ marginTop: 18, marginBottom: 24 }}>
        <h1 style={{ margin: "0 0 10px", fontSize: 28, fontWeight: 800, letterSpacing: "-0.5px", color: "white" }}>Your crew</h1>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: `rgba(255,255,255,0.7)` }}>
          Team members can take photos for jobs. They can't see your requests, estimates, customers or billing, and can't change your website.
        </p>
      </section>

      {!showInvite ? (
        <button
          onClick={() => { setShowInvite(true); setError(null) }}
          style={{ width: "100%", height: 54, border: "none", borderRadius: 16, backgroundColor: GREEN, color: BLACK, fontSize: 17, fontWeight: 700, fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer", marginBottom: 26 }}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          Invite someone
        </button>
      ) : (
        <div style={{ borderRadius: 16, backgroundColor: "#121614", padding: 16, marginBottom: 26, display: "flex", flexDirection: "column", gap: 12 }}>
          <label htmlFor="team-invite-email" style={{ fontSize: 16, fontWeight: 700, color: "white" }}>Their email</label>
          <input
            id="team-invite-email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="name@email.com"
            type="email"
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            style={{ width: "100%", boxSizing: "border-box", height: 50, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, padding: "0 14px", color: "white", fontSize: 17, outline: "none", fontFamily: "inherit" }}
            onKeyDown={e => { if (e.key === "Enter" && email.trim() && !inviting) handleInvite() }}
          />
          {error && <p style={{ margin: 0, fontSize: 14, color: "#FF6B61" }}>{error}</p>}
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.4, color: muted }}>They get an email with a one-tap link straight to the camera. No password needed.</p>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => { setShowInvite(false); setEmail(""); setError(null) }}
              style={{ flex: 1, height: 48, borderRadius: 14, border: "none", backgroundColor: "rgba(255,255,255,0.08)", color: "white", fontSize: 16, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}
            >Cancel</button>
            <button
              onClick={handleInvite}
              disabled={!email.trim() || inviting}
              style={{ flex: 1, height: 48, borderRadius: 14, border: "none", backgroundColor: email.trim() ? GREEN : "rgba(255,255,255,0.07)", color: email.trim() ? BLACK : "rgba(255,255,255,0.3)", fontSize: 16, fontWeight: 700, fontFamily: "inherit", cursor: email.trim() ? "pointer" : "default" }}
            >{inviting ? "Sending…" : "Send invite"}</button>
          </div>
        </div>
      )}

      <section style={{ marginBottom: 26 }}>
        <h2 style={{ margin: "0 0 10px", fontSize: 20, fontWeight: 700, color: "white" }}>
          {activeMembers.length === 1 ? "1 person" : `${activeMembers.length} people`}
        </h2>
        {activeMembers.length === 0 ? (
          <div style={{ borderRadius: 16, backgroundColor: "#121614", padding: "22px 16px", textAlign: "center" }}>
            <p style={{ margin: 0, fontSize: 15, color: muted }}>Nobody on your crew yet.</p>
          </div>
        ) : (
          <div style={{ borderRadius: 16, backgroundColor: "#121614" }}>
            {activeMembers.map((m, i) => (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
                <div aria-hidden="true" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#1E2622", color: GREEN, fontWeight: 700, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{initials(m.email)}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.email}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 14, color: muted }}>{addedLabel(m.created_at)}</p>
                </div>
                <button
                  onClick={() => handleRevoke(m.id)}
                  aria-label={`Remove ${m.email}`}
                  style={{ width: 40, height: 40, borderRadius: 20, border: "none", backgroundColor: "rgba(255,69,58,0.12)", color: "#FF6B61", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ borderRadius: 16, border: "1px solid rgba(255,255,255,0.08)", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "white" }}>How it works</h2>
        {["You invite them by email.", "They tap the link and land on the camera.", "Their photos show up in your jobs."].map((t, i) => (
          <div key={t} style={{ display: "flex", gap: 12, fontSize: 15, lineHeight: 1.4, color: "rgba(255,255,255,0.75)" }}>
            <span style={{ color: GREEN, fontWeight: 700 }}>{i + 1}</span>{t}
          </div>
        ))}
      </section>

      {toast && (
        <div style={{
          position: "fixed", bottom: 90, left: "50%", transform: "translateX(-50%)",
          zIndex: 200, backgroundColor: "rgba(8,10,9,0.92)",
          border: "1px solid rgba(255,255,255,0.1)", borderRadius: 100,
          padding: "10px 20px", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
          display: "flex", alignItems: "center", gap: 8, whiteSpace: "nowrap", pointerEvents: "none",
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
          <span style={{ ...TYPE.footnote, fontWeight: 600, color: "white" }}>{toast}</span>
        </div>
      )}
    </main>
  )
}
