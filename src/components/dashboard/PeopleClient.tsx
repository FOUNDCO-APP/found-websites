"use client"
import { TabPageHeader } from "@/components/dashboard/InnerPageBar"

import { useState, useMemo, useEffect } from "react"
import { createPortal } from "react-dom"
import { GREEN, BLACK, TYPE, TEXT_OPACITY } from "@/lib/dashboard/typography"
import LeadContactSheet from "./LeadContactSheet"
import { formatPhoneDisplay } from "@/lib/formatPhone"
import type { PersonRecord, LeadItem } from "@/app/dashboard/(app)/people/page"

type EmailSend = {
  id: string
  subject: string | null
  created_at: string
  recipient_name: string | null
}

type TimelineEntry =
  | { kind: "lead"; data: LeadItem }
  | { kind: "email"; data: EmailSend }

function formatTimeAgo(iso: string) {
  if (!iso) return ""
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  const weeks = Math.floor(days / 7)
  const months = Math.floor(days / 30)
  if (mins < 2) return "Just now"
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days === 1) return "Yesterday"
  if (days < 7) return `${days}d ago`
  if (weeks < 5) return `${weeks}w ago`
  return `${months}mo ago`
}

function formatDate(iso: string) {
  if (!iso) return ""
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

function formatCents(cents: unknown) {
  const amount = typeof cents === "number" ? cents : Number(cents || 0)
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount / 100)
}

function avatarColor(name: string | null): string {
  const colors = ["#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#EF4444", "#06B6D4", "#F97316"]
  const str = name ?? "?"
  const idx = str.charCodeAt(0) % colors.length
  return colors[idx]
}

function visitSummary(person: PersonRecord): string {
  const parts: string[] = []
  if (person.orderCount > 0) parts.push(`${person.orderCount} order${person.orderCount !== 1 ? "s" : ""}`)
  if (person.reservationCount > 0) parts.push(`${person.reservationCount} reservation${person.reservationCount !== 1 ? "s" : ""}`)
  if (person.inquiryCount > 0) parts.push(`${person.inquiryCount} ${person.inquiryCount === 1 ? "inquiry" : "inquiries"}`)
  return parts.join(" · ") || "1 visit"
}

function isOrder(l: LeadItem) { return l.type === "online_order" || l.source === "online_ordering" || l.type === "shopping_order" || l.source === "shopping_cart" }
function isReservation(l: LeadItem) {
  return l.type === "reservation_request" || l.source === "reservation" || l.source === "reservations"
}

function orderSummary(lead: LeadItem): string {
  const items = lead.partial_answers?.items
  if (Array.isArray(items) && items.length > 0) {
    return (items as { name?: string; quantity?: number }[])
      .map(i => `${i.quantity || 1}× ${i.name || "Item"}`)
      .join(", ")
  }
  return lead.message || "Online order"
}

function reservationSummary(lead: LeadItem): string {
  const pa = lead.partial_answers ?? {}
  const parts: string[] = []
  if (pa.party_size) parts.push(`Party of ${pa.party_size}`)
  if (pa.date) parts.push(String(pa.date))
  if (pa.time) parts.push(String(pa.time))
  return parts.join(" · ") || lead.message || "Reservation"
}

// ─── Client page (full screen, Dec 11 no-slide-ups rule) ───────────────────

function timelineTitle(entry: TimelineEntry): { title: string; sub: string } {
  if (entry.kind === "email") {
    return { title: entry.data.subject || "Email sent", sub: `Email sent · ${formatDate(entry.data.created_at)}` }
  }
  const lead = entry.data
  const date = formatDate(lead.created_at ?? "")
  if (isOrder(lead)) {
    const total = lead.partial_answers?.total_cents
    return { title: `Order${total ? ` · ${formatCents(total)}` : ""}`, sub: `${orderSummary(lead)} · ${date}` }
  }
  if (isReservation(lead)) return { title: "Reservation", sub: `${reservationSummary(lead)} · ${date}` }
  const service = typeof lead.partial_answers?.service === "string" ? lead.partial_answers.service : null
  const isEstimate = lead.type === "estimate_request" || lead.source === "estimate_form"
  return {
    title: isEstimate ? "Estimate request" : "Inquiry",
    sub: `${service || lead.message || "Website form"} · ${date}`,
  }
}

function PersonDetailPage({
  person,
  industry,
  companyName,
  canEstimate,
  onClose,
}: {
  person: PersonRecord
  industry: string | null
  companyName: string
  canEstimate: boolean
  onClose: () => void
}) {
  const [showContact, setShowContact] = useState(false)
  const [contactChannel, setContactChannel] = useState<"email" | "sms">("email")
  const [emailSends, setEmailSends] = useState<EmailSend[]>([])
  const displayName = person.name || "Unknown Guest"
  const mostRecentLead = person.leads[0]
  const address = person.leads
    .map(l => l.partial_answers?.job_address)
    .find((v): v is string => typeof v === "string" && v.trim().length > 0) ?? null
  const initials = displayName.split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?"
  const sinceLabel = person.firstSeen
    ? `Since ${new Date(person.firstSeen).toLocaleDateString("en-US", { month: "short", year: "numeric" })} · ${visitSummary(person)}`
    : visitSummary(person)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [])

  useEffect(() => {
    if (!person.email) return
    fetch(`/api/people/history?email=${encodeURIComponent(person.email)}`)
      .then(r => r.json())
      .then(d => setEmailSends(d.emailSends ?? []))
      .catch(() => {})
  }, [person.email])

  const timeline: TimelineEntry[] = useMemo(() => {
    const entries: TimelineEntry[] = [
      ...person.leads.map(l => ({ kind: "lead" as const, data: l })),
      ...emailSends.map(e => ({ kind: "email" as const, data: e })),
    ]
    return entries.sort(
      (a, b) => new Date(b.data.created_at ?? 0).getTime() - new Date(a.data.created_at ?? 0).getTime()
    )
  }, [person.leads, emailSends])

  const chip = { flex: 1, height: 40, borderRadius: 20, border: "none", backgroundColor: "#1A221D", color: GREEN, fontSize: 15, fontWeight: 650, fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", cursor: "pointer" } as const
  const muted = "rgba(255,255,255,0.6)"
  const showEstimate = canEstimate && !!mostRecentLead

  return createPortal(
    <>
      <div role="dialog" aria-modal="true" aria-label={displayName} style={{ position: "fixed", inset: 0, zIndex: 9990, backgroundColor: "#080A09", color: "white", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "calc(env(safe-area-inset-top) + 8px) 12px 6px" }}>
          <button onClick={onClose} aria-label="Back" style={{ width: 44, height: 44, background: "none", border: "none", color: GREEN, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <span style={{ fontSize: 17, fontWeight: 700 }}>{industry === "food" ? "Guest" : "Client"}</span>
          <span style={{ width: 44 }} />
        </div>

        <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: `10px 20px ${showEstimate ? 120 : 40}px` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 22 }}>
            <div aria-hidden="true" style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#1E2622", color: GREEN, fontWeight: 700, fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{initials}</div>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: "-0.4px", lineHeight: 1.15 }}>{displayName}</h1>
              <p style={{ margin: "3px 0 0", fontSize: 14, color: muted }}>{sinceLabel}</p>
            </div>
          </div>

          {(person.phone || person.email) && (
            <div style={{ display: "flex", gap: 8, marginBottom: 22 }}>
              {person.phone && <a href={`tel:${person.phone}`} style={chip}>Call</a>}
              {person.phone && <button onClick={() => { setContactChannel("sms"); setShowContact(true) }} style={chip}>Text</button>}
              {person.email && <button onClick={() => { setContactChannel("email"); setShowContact(true) }} style={chip}>Email</button>}
            </div>
          )}

          {(person.phone || person.email || address) ? (
            <div style={{ borderRadius: 16, backgroundColor: "#121614", marginBottom: 22 }}>
              {[
                person.phone ? { label: "Phone", value: formatPhoneDisplay(person.phone), href: `tel:${person.phone}` } : null,
                person.email ? { label: "Email", value: person.email, href: `mailto:${person.email}` } : null,
                address ? { label: "Address", value: address, href: `https://maps.apple.com/?q=${encodeURIComponent(address)}` } : null,
              ].filter((r): r is { label: string; value: string; href: string } => !!r).map((r, i) => (
                <a key={r.label} href={r.href} target={r.label === "Address" ? "_blank" : undefined} rel={r.label === "Address" ? "noreferrer" : undefined} style={{ display: "block", padding: "13px 16px", textDecoration: "none", borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
                  <span style={{ display: "block", fontSize: 13, color: muted }}>{r.label}</span>
                  <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: GREEN, overflowWrap: "anywhere" }}>{r.value}</span>
                </a>
              ))}
            </div>
          ) : (
            <p style={{ margin: "0 0 22px", fontSize: 15, color: muted }}>No contact info on file.</p>
          )}

          <h2 style={{ margin: "0 0 10px", fontSize: 20, fontWeight: 700 }}>History</h2>
          <div style={{ borderRadius: 16, backgroundColor: "#121614" }}>
            {timeline.map((entry, i) => {
              const { title, sub } = timelineTitle(entry)
              return (
                <div key={`${entry.kind}-${entry.data.id}`} style={{ padding: "13px 16px", borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 14, color: muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</p>
                </div>
              )
            })}
          </div>
        </div>

        {showEstimate && (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "14px 20px calc(env(safe-area-inset-bottom) + 14px)", background: "linear-gradient(180deg, rgba(8,10,9,0) 0%, #080A09 30%)" }}>
            <a href={`/estimates?fromLead=${mostRecentLead.id}`} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: 54, borderRadius: 16, backgroundColor: GREEN, color: BLACK, fontSize: 17, fontWeight: 700, textDecoration: "none" }}>New estimate</a>
          </div>
        )}
      </div>

      {showContact && mostRecentLead && (
        <LeadContactSheet
          lead={mostRecentLead}
          industry={industry}
          companyName={companyName}
          defaultChannel={contactChannel}
          onClose={() => setShowContact(false)}
        />
      )}
    </>,
    document.body
  )
}

// ─── Person card ─────────────────────────────────────────────────────────────

function PersonCard({
  person,
  industry,
  companyName,
  canEstimate,
  compact = false,
}: {
  person: PersonRecord
  industry: string | null
  companyName: string
  canEstimate: boolean
  compact?: boolean
}) {
  const [showDetail, setShowDetail] = useState(false)
  const displayName = person.name || "Unknown Guest"
  const initials = displayName.split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?"
  const latest = person.leads[0]
  const latestService = typeof latest?.partial_answers?.service === "string" ? latest.partial_answers.service : null
  const line = compact
    ? null
    : [visitSummary(person), latestService].filter(Boolean).join(" · ")

  return (
    <>
      <button
        onClick={() => setShowDetail(true)}
        style={{ width: "100%", textAlign: "left", background: "none", border: "none", padding: "0 0 0 20px", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, fontFamily: "inherit", color: "white" }}
      >
        <span aria-hidden="true" style={{ width: compact ? 36 : 42, height: compact ? 36 : 42, borderRadius: 21, backgroundColor: "#1E2622", color: GREEN, fontWeight: 700, fontSize: compact ? 13 : 15, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{initials}</span>
        <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 10, padding: compact ? "11px 20px 11px 0" : "13px 20px 13px 0", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</span>
            {line && <span style={{ display: "block", marginTop: 2, fontSize: 14, color: "rgba(255,255,255,0.6)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{line}</span>}
          </span>
          {!compact && <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", flexShrink: 0 }}>{formatTimeAgo(person.lastSeen)}</span>}
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M9 18l6-6-6-6" /></svg>
        </span>
      </button>

      {showDetail && (
        <PersonDetailPage
          person={person}
          industry={industry}
          companyName={companyName}
          canEstimate={canEstimate}
          onClose={() => setShowDetail(false)}
        />
      )}
    </>
  )
}

// ─── Main client component ────────────────────────────────────────────────────

export default function PeopleClient({
  people,
  tabLabel,
  tabLabelSingular,
  industry,
  companyName,
  canEstimate = false,
}: {
  people: PersonRecord[]
  tabLabel: string
  tabLabelSingular: string
  industry: string | null
  companyName: string
  canEstimate?: boolean
}) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<"recent" | "az">("recent")

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    const list = !q ? people : people.filter(p =>
      p.name?.toLowerCase().includes(q) ||
      p.phone?.includes(q) ||
      p.email?.toLowerCase().includes(q)
    )
    if (sort === "recent") return list
    return [...list].sort((a, b) => (a.name || "~").localeCompare(b.name || "~", undefined, { sensitivity: "base" }))
  }, [people, search, sort])

  const groups = useMemo(() => {
    if (sort !== "az") return []
    const out: { letter: string; people: PersonRecord[] }[] = []
    for (const p of filtered) {
      const first = (p.name || "#").trim().charAt(0).toUpperCase()
      const letter = /[A-Z]/.test(first) ? first : "#"
      const last = out[out.length - 1]
      if (last && last.letter === letter) last.people.push(p)
      else out.push({ letter, people: [p] })
    }
    return out
  }, [filtered, sort])

  return (
    <main style={{ padding: "0 20px 32px" }}>
      <TabPageHeader bleed={20} gutter={20} title={tabLabel} />
      <div style={{ margin: "0 -20px" }}>

      {people.length > 0 && (
        <div style={{ padding: "16px 20px 0", display: "flex", flexDirection: "column", gap: 12, marginBottom: 8 }}>
          <div style={{ position: "relative" }}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2.4" strokeLinecap="round"
              style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>
            </svg>
            <input
              type="search"
              aria-label={`Search ${tabLabel.toLowerCase()}`}
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={`Search ${people.length} ${people.length === 1 ? tabLabelSingular.toLowerCase() : tabLabel.toLowerCase()}`}
              style={{ width: "100%", boxSizing: "border-box", height: 44, padding: "0 40px 0 42px", borderRadius: 12, backgroundColor: "#161A18", border: "none", color: "white", fontSize: 16, outline: "none", fontFamily: "inherit" }}
            />
            {search && (
              <button onClick={() => setSearch("")} aria-label="Clear search"
                style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 6, color: "rgba(255,255,255,0.45)", display: "flex", alignItems: "center" }}>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            )}
          </div>
          <div role="tablist" aria-label="Sort" style={{ display: "flex", backgroundColor: "#161A18", borderRadius: 10, padding: 3 }}>
            {(["recent", "az"] as const).map(k => (
              <button key={k} role="tab" aria-selected={sort === k} onClick={() => setSort(k)}
                style={{ flex: 1, height: 32, border: "none", borderRadius: 8, backgroundColor: sort === k ? "#2A302D" : "transparent", color: sort === k ? "white" : "rgba(255,255,255,0.6)", fontSize: 14, fontWeight: sort === k ? 650 : 600, fontFamily: "inherit", cursor: "pointer" }}>
                {k === "recent" ? "Recent" : "A–Z"}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* List */}
      {people.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px 0" }}>
          <div style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 00-3-3.87"/>
              <path d="M16 3.13a4 4 0 010 7.75"/>
            </svg>
          </div>
          <p style={{ margin: 0, color: "white", ...TYPE.headline, fontWeight: 600 }}>No {tabLabel.toLowerCase()} yet</p>
          <p style={{ margin: "8px 0 0", color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, ...TYPE.subhead }}>
            {industry === "food"
              ? "Guests who order or reserve online will show up here."
              : `${tabLabel} who reach out through your website will show up here.`}
          </p>
          {industry === "food" && (
            <p style={{ margin: "6px 0 0", color: `rgba(255,255,255,${TEXT_OPACITY.disabled})`, ...TYPE.footnote }}>
              Walk-in guests aren&apos;t tracked here — only online orders and reservations.
            </p>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px 0" }}>
          <p style={{ margin: 0, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, ...TYPE.subhead }}>
            No {tabLabel.toLowerCase()} match &ldquo;{search}&rdquo;
          </p>
        </div>
      ) : (
        sort === "az" ? (
          <div>
            {groups.map(g => (
              <div key={g.letter}>
                <p style={{ margin: 0, padding: "10px 20px 4px", fontSize: 13, fontWeight: 700, color: GREEN }}>{g.letter}</p>
                {g.people.map(person => (
                  <PersonCard key={person.key} person={person} industry={industry} companyName={companyName} canEstimate={canEstimate} compact />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div>
            {filtered.map(person => (
              <PersonCard key={person.key} person={person} industry={industry} companyName={companyName} canEstimate={canEstimate} />
            ))}
          </div>
        )
      )}

      </div>

      <style>{`
        @keyframes sheetUp    { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes pickerFade { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </main>
  )
}

