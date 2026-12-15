"use client"

import React, { useState, useEffect, useLayoutEffect, Suspense } from "react"
import { loadTabJson, readTabCache, writeTabCache } from "@/lib/dashboard/tabDataCache"
import { useSearchParams, useRouter } from "next/navigation"
import { TYPE, TEXT_OPACITY, ICON, GREEN as SIGNAL_GREEN, BLACK as FOUND_BLACK, formIntentLabelFor, FormIntentLabel } from "@/lib/dashboard/typography"
import { getBusinessModel } from "@/lib/getBusinessModel"
import { addContact } from "../contacts/actions"
import LeadContactSheet from "@/components/dashboard/LeadContactSheet"
import DashboardLaunchLoader from "@/components/dashboard/DashboardLaunchLoader"
import { classifyRequest, dashboardInboxIntentFor, isOrderRequest, isReservationRequest } from "@/lib/dashboard/requestKinds"
import { TabPageHeader, BackArrow } from "@/components/dashboard/InnerPageBar"
import { formatPhoneDisplay } from "@/lib/formatPhone"

type LeadRow = {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  message: string | null
  type: string | null
  source: string | null
  temperature: string | null
  status: string | null
  created_at: string | null
  service?: string | null
  partial_answers: Record<string, unknown> | null
}

// What the customer filled in on the form, in the owner's words. Order matters.
const REQUEST_DETAIL_FIELDS: { key: string; label: string }[] = [
  { key: "project_type", label: "Project" },
  { key: "job_address", label: "Job address" },
  { key: "property_address", label: "Property address" },
  { key: "budget", label: "Budget" },
  { key: "timeline", label: "Timeline" },
  { key: "booking_date_display", label: "Date" },
  { key: "date", label: "Date" },
  { key: "time", label: "Time" },
  { key: "booking_time", label: "Time" },
  { key: "party_size", label: "Party size" },
  { key: "description", label: "Details" },
]

function requestDetails(lead: LeadRow) {
  const answers = lead.partial_answers ?? {}
  const rows: { label: string; value: string }[] = []
  const service = (typeof lead.service === "string" && lead.service.trim()) || (typeof answers.service === "string" && answers.service.trim()) || ""
  if (service) rows.push({ label: "Service", value: service })
  const seen = new Set<string>()
  for (const field of REQUEST_DETAIL_FIELDS) {
    const raw = answers[field.key]
    const value = typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw.trim() : ""
    if (!value || seen.has(field.label)) continue
    seen.add(field.label)
    rows.push({ label: field.label, value })
  }
  return rows
}


function isOnlineOrder(lead: LeadRow) {
  return isOrderRequest(lead)
}

function isReservationLead(lead: LeadRow) {
  return isReservationRequest(lead)
}

function hasTextAnswer(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
}

function isEstimateReadyLead(lead: LeadRow, isEstimatePage = false) {
  if (isEstimatePage) return true
  if (isOnlineOrder(lead) || isReservationLead(lead) || lead.status === "spam") return false

  const type = String(lead.type ?? "").toLowerCase()
  const source = String(lead.source ?? "").toLowerCase()
  const answers = lead.partial_answers ?? {}

  return type.includes("estimate")
    || type.includes("quote")
    || source.includes("estimate")
    || hasTextAnswer(answers.project_type)
    || hasTextAnswer(answers.job_address)
    || hasTextAnswer(answers.property_address)
}

function orderItems(lead: LeadRow) {
  const items = lead.partial_answers?.items
  return Array.isArray(items) ? items as { name?: string; quantity?: number; unit_amount?: number }[] : []
}

function formatCents(cents: unknown) {
  const amount = typeof cents === "number" ? cents : Number(cents || 0)
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount / 100)
}

function orderSummary(lead: LeadRow) {
  const items = orderItems(lead)
  if (items.length === 0) return lead.message || "Online order"
  return items.map(item => `${item.quantity || 1}x ${item.name || "Item"}`).join(", ")
}
function sourceLabel(source: string | null | undefined): string | null {
  if (!source) return null
  const map: Record<string, string> = {
    website:        "Website form",
    website_form:   "Website form",
    found_form:     "Website form",
    google:         "Google",
    google_maps:    "Google Maps",
    referral:       "Referral",
    instagram:      "Instagram",
    facebook:       "Facebook",
    yelp:           "Yelp",
    walk_in:        "Walk-in",
    phone:          "Phone call",
    direct:         "Direct",
    manual:         "Added manually",
    online_ordering: "Online ordering",
    shopping_cart:  "Shopping cart",
    estimate_form:  "Estimate form",
    contact_form:   "Contact form",
    reservation_form: "Reservation form",
    job_page:       "Shared job page",
  }
  return map[source.toLowerCase()] ?? source.replace(/_/g, " ")
}

type DateBucket = "today" | "yesterday" | "this_week" | "older"
const DATE_BUCKET_LABELS: Record<DateBucket, string> = {
  today:     "Today",
  yesterday: "Yesterday",
  this_week: "This Week",
  older:     "Older",
}

function getDateBucket(iso: string): DateBucket {
  const now = new Date()
  const date = new Date(iso)
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterdayStart = new Date(todayStart.getTime() - 86400000)
  const weekStart = new Date(todayStart.getTime() - 6 * 86400000)
  if (date >= todayStart) return "today"
  if (date >= yesterdayStart) return "yesterday"
  if (date >= weekStart) return "this_week"
  return "older"
}

function groupByDate(leads: LeadRow[]): Array<{ bucket: DateBucket; items: LeadRow[] }> {
  const buckets: Record<DateBucket, LeadRow[]> = { today: [], yesterday: [], this_week: [], older: [] }
  for (const lead of leads) {
    buckets[lead.created_at ? getDateBucket(lead.created_at) : "older"].push(lead)
  }
  const order: DateBucket[] = ["today", "yesterday", "this_week", "older"]
  return order.filter(b => buckets[b].length > 0).map(b => ({ bucket: b, items: buckets[b] }))
}

function formatTimeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 2) return "Just now"
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days === 1) return "Yesterday"
  return `${days}d ago`
}

const TEMP_COLORS: Record<string, string> = {
  hot: "#FF4B4B",
  warm: "#FF9500",
  cold: "rgba(255,255,255,0.25)",
}


export default function LeadsPage() {
  return <Suspense><LeadsPageInner /></Suspense>
}

function LeadsPageInner() {
  const [leads, setLeads] = useState<LeadRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newName, setNewName] = useState("")
  const [newPhone, setNewPhone] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newNotes, setNewNotes] = useState("")
  const [newTemp, setNewTemp] = useState<"hot" | "warm" | "cold" | null>(null)
  const [selectedLead, setSelectedLead] = useState<LeadRow | null>(null)
  const [justSavedLead, setJustSavedLead] = useState<LeadRow | null>(null)
  const [industry, setIndustry] = useState<string | null>(null)
  const [subIndustry, setSubIndustry] = useState<string | null>(null)
  const [formIntent, setFormIntent] = useState<string | null>(null)
  const [companyName, setCompanyName] = useState("")
  const [primaryIntent, setPrimaryIntent] = useState<string | null>(null)
  const [hasCalendar, setHasCalendar] = useState(false)
  const [showComparison, setShowComparison] = useState(false)
  const [filterTemp, setFilterTemp] = useState<"all" | "hot" | "warm" | "cold">("all")
  const [showClosedSection, setShowClosedSection] = useState(false)
  const [showSpamSection, setShowSpamSection] = useState(false)
  const [filterKind, setFilterKind] = useState<string>("all")
  const [search, setSearch] = useState("")

  const effectiveIntent = dashboardInboxIntentFor(industry, subIndustry, formIntent)
  const intentLabel = formIntentLabelFor(effectiveIntent)
  const { tabLabel: peopleLabel } = getBusinessModel(industry, null)

  const searchParams = useSearchParams()
  const router = useRouter()
  const view = searchParams.get("view")
  const isOrdersView = view === "orders"
  const isReservationsView = view === "reservations"
  const isSchedulingIntent = primaryIntent === "reserve" || primaryIntent === "book"
  const pageLabel = isOrdersView
    ? { singular: "Order", plural: "Orders", new: "New Order", hasTemperature: false }
    : isReservationsView
      ? { singular: "Reservation", plural: "Reservations", new: "New Reservation", hasTemperature: false }
      : intentLabel
  const titleReady = loading === false || isOrdersView || isReservationsView

  useEffect(() => {
    if (searchParams.get("add") === "1") {
      setShowAdd(true)
      router.replace("/leads")
    }
  }, [searchParams, router])

  // A new-lead alert opens /leads?lead=<id>: show that request right away.
  // The remembered list may not have it yet; wait for the fresh copy.
  const openLeadId = searchParams.get("lead")
  useEffect(() => {
    if (!openLeadId) return
    const match = leads.find(l => l.id === openLeadId)
    if (!match) return
    setSelectedLead(match)
    router.replace("/leads")
  }, [openLeadId, leads, router])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  // The list last filled in from loaded data, and whether a load succeeded.
  // A refresh never replaces a list the owner has changed since.
  const appliedLeads = React.useRef<LeadRow[] | null>(null)
  const loadedOk = React.useRef(false)

  function applyLoaded(ld: any, sd: any) {
    const fresh: LeadRow[] = ld.leads ?? []
    // Decided here, not inside the state function, which React may run late or twice.
    const keep = loadedOk.current
    const expected = appliedLeads.current
    appliedLeads.current = fresh
    setLeads(prev => (keep && prev !== expected ? prev : fresh))
    loadedOk.current = true
    setIndustry(sd.industry ?? null)
    setSubIndustry(sd.subIndustry ?? null)
    setFormIntent(sd.formIntent ?? null)
    setCompanyName(sd.name ?? "")
    setPrimaryIntent(sd.primaryIntent ?? null)
    setHasCalendar(Boolean(sd.hasCalendar))
    setLoading(false)
  }

  // Remembered data shows before the first paint; a fresh copy follows.
  useLayoutEffect(() => {
    const ld = readTabCache("/api/leads")
    const sd = readTabCache("/api/company-slug")
    if (ld && sd) applyLoaded(ld, sd)
  }, [])

  useEffect(() => {
    Promise.all([
      loadTabJson("/api/leads"),
      loadTabJson("/api/company-slug").catch(() => ({ industry: null, subIndustry: null, formIntent: null })),
    ]).then(([ld, sd]) => applyLoaded(ld, sd)).catch(() => setLoading(false))
  }, [])

  // Keep the remembered list in step with changes made on this page.
  useEffect(() => {
    if (!loading && loadedOk.current) writeTabCache("/api/leads", { leads })
  }, [leads, loading])

  const canSaveLead = newName.trim().length > 0 && (!pageLabel.hasTemperature || !!newTemp)

  async function handleSaveLead() {
    if (!canSaveLead) return
    setSaving(true)
    const body: Record<string, unknown> = { name: newName, phone: newPhone, email: newEmail, notes: newNotes }
    if (pageLabel.hasTemperature) body.temperature = newTemp
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (data.lead) {
      setLeads(prev => [data.lead, ...prev])
      setShowAdd(false)
      setNewName(""); setNewPhone(""); setNewEmail(""); setNewNotes(""); setNewTemp(null)
      // Manual entry is the moment intent is highest — ask the obvious next
      // question instead of dropping the owner back into a flat list.
      if (pageLabel.plural === "Estimate Requests") setJustSavedLead(data.lead)
    }
    setSaving(false)
  }

  async function updateTemp(id: string, temp: "hot" | "warm" | "cold") {
    setLeads(prev => prev.map(l => l.id === id ? { ...l, temperature: temp } : l))
    fetch("/api/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, temperature: temp }),
    }).catch(console.error)
  }

  function updateStatusLocal(id: string, status: "open" | "closed" | "spam") {
    setLeads(prev => prev.map(l => l.id === id ? { ...l, status } : l))
    fetch("/api/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    }).catch(console.error)
  }


  const viewLeads = leads.filter(l => {
    if (isOrdersView) return isOnlineOrder(l)
    if (isReservationsView) return isReservationLead(l)
    // Default view: exclude orders (Orders tab) and reservations (Reservations tab)
    return !isOnlineOrder(l) && !isReservationLead(l)
  })
  // Every request keeps its saved type forever (approved Dec 13); the page
  // title is only the industry's word. When one inbox holds more than one kind,
  // show a filter instead of forcing one name onto everything.
  const kindOf = (l: LeadRow) => {
    const k = classifyRequest(l)
    return k === "manual" || k === "lead" ? effectiveIntent : k
  }
  const kindOptions = isOrdersView || isReservationsView ? [] : Array.from(new Set(
    viewLeads.filter(l => l.status !== "spam").map(kindOf)
  ))
  const showKindFilter = kindOptions.length > 1
  const activeKind = showKindFilter && kindOptions.includes(filterKind) ? filterKind : "all"
  const visibleLeads = activeKind === "all" ? viewLeads : viewLeads.filter(l => kindOf(l) === activeKind)
  const spamLeads = visibleLeads.filter(l => l.status === "spam")
  const workingLeads = visibleLeads.filter(l => l.status !== "spam")
  const openLeads = visibleLeads.filter(l => !l.status || l.status === "open")
  const closedLeads = visibleLeads.filter(l => l.status === "closed")

  const searchQuery = search.toLowerCase().trim()
  const searchActive = searchQuery.length > 0
  const searchResults = searchActive
    ? workingLeads.filter(l =>
        l.name?.toLowerCase().includes(searchQuery) ||
        l.phone?.toLowerCase().includes(searchQuery) ||
        l.email?.toLowerCase().includes(searchQuery)
      )
    : []

  const filteredOpen = filterTemp === "all"
    ? openLeads
    : openLeads.filter(l => (l.temperature ?? "warm") === filterTemp)

  const usesTemperature = pageLabel.hasTemperature
  const hotLeads   = usesTemperature && filterTemp === "all" ? openLeads.filter(l => l.temperature === "hot") : []
  const otherLeads = usesTemperature && filterTemp === "all" ? openLeads.filter(l => l.temperature !== "hot") : filteredOpen

  const FILTER_PILLS: { key: "all" | "hot" | "warm" | "cold"; label: string; color?: string }[] = [
    { key: "all",  label: "All" },
    { key: "hot",  label: "Hot",  color: TEMP_COLORS.hot },
    { key: "warm", label: "Warm", color: TEMP_COLORS.warm },
    { key: "cold", label: "Cold", color: "rgba(255,255,255,0.4)" },
  ]

  return (
    <main style={{ padding: "0 24px 32px" }}>

      {/* One glass bar (approved Dec 12): title, settings and add. */}
      <TabPageHeader
        bleed={24}
        title={titleReady ? pageLabel.plural : "Leads"}
        actions={<>
          <button onClick={() => setShowAdd(true)} aria-label="Add" style={{
            width: 38, height: 38, borderRadius: "50%",
            backgroundColor: SIGNAL_GREEN, border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={FOUND_BLACK} strokeWidth="3" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        </>}
      />
      <div style={{ height: 16 }} />

      {/* Upgrade prompt — celebrate the real leads first, then name the
          friction they're about to feel. Only for businesses taking
          reservation requests manually (no calendar add-on active). */}
      {isReservationsView && isSchedulingIntent && !hasCalendar && workingLeads.length > 0 && (
        <div style={{
          marginBottom: 20, padding: "18px 20px", borderRadius: 18,
          background: `linear-gradient(135deg, ${SIGNAL_GREEN}18, rgba(255,255,255,0.03))`,
          border: `1px solid ${SIGNAL_GREEN}30`,
        }}>
          <p style={{ margin: "0 0 6px", ...TYPE.subhead, fontWeight: 700, color: "white" }}>
            You've got real booking requests coming in.
          </p>
          <p style={{ margin: "0 0 14px", ...TYPE.footnote, lineHeight: 1.5, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
            Right now you'll confirm each one yourself. A live calendar can do that automatically — customers pick an open time and it's confirmed on the spot, no back-and-forth.
          </p>
          <button onClick={() => setShowComparison(true)} style={{
            padding: "10px 16px", borderRadius: 999, border: `1px solid ${SIGNAL_GREEN}55`,
            background: `${SIGNAL_GREEN}14`, color: SIGNAL_GREEN, fontSize: 13, fontWeight: 800, cursor: "pointer",
          }}>
            Show me a comparison
          </button>
        </div>
      )}

      {/* Search bar */}
      {(openLeads.length > 0 || closedLeads.length > 0 || spamLeads.length > 0) && (
        <div style={{ position: "relative", marginBottom: 16 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={`Search ${peopleLabel.toLowerCase()}…`}
            style={{
              width: "100%", boxSizing: "border-box",
              padding: "13px 40px 13px 40px",
              borderRadius: 14,
              backgroundColor: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "white", fontSize: 15, outline: "none",
            }}
          />
          {searchActive && (
            <button onClick={() => setSearch("")}
              style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 4, color: "rgba(255,255,255,0.35)", display: "flex", alignItems: "center" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          )}
        </div>
      )}

      {/* Kind filter — only when this inbox holds more than one kind of request */}
      {!searchActive && showKindFilter && (
        <div className="scrollbar-hide" style={{ display: "flex", gap: 8, marginBottom: 14, overflowX: "auto", paddingBottom: 2 }}>
          {["all", ...kindOptions].map(kind => {
            const active = activeKind === kind
            return (
              <button key={kind} onClick={() => setFilterKind(kind)} style={{
                flexShrink: 0, padding: "7px 16px", borderRadius: 100,
                border: `1px solid ${active ? SIGNAL_GREEN : "rgba(255,255,255,0.1)"}`,
                backgroundColor: active ? `${SIGNAL_GREEN}1A` : "transparent",
                color: active ? SIGNAL_GREEN : "rgba(255,255,255,0.5)",
                fontSize: "0.8125rem", fontWeight: 700, cursor: "pointer",
              }}>
                {kind === "all" ? "All" : formIntentLabelFor(kind).plural}
              </button>
            )
          })}
        </div>
      )}

      {/* Temperature filter pills — only for temp-based intents */}
      {!searchActive && pageLabel.hasTemperature && openLeads.length > 0 && (
        <div style={{ display: "flex", gap: 8, marginBottom: 24, overflowX: "auto", paddingBottom: 2 }}>
          {FILTER_PILLS.map(pill => {
            const active = filterTemp === pill.key
            const dotColor = pill.color ?? SIGNAL_GREEN
            return (
              <button key={pill.key} onClick={() => setFilterTemp(pill.key)} style={{
                flexShrink: 0,
                display: "flex", alignItems: "center", gap: 6,
                padding: "7px 16px", borderRadius: 100,
                border: `1px solid ${active ? dotColor : "rgba(255,255,255,0.1)"}`,
                backgroundColor: active ? `${dotColor}1A` : "transparent",
                color: active ? dotColor : "rgba(255,255,255,0.35)",
                fontSize: "0.8125rem", fontWeight: 700, cursor: "pointer",
              }}>
                {pill.key !== "all" && (
                  <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: active ? dotColor : "rgba(255,255,255,0.2)", flexShrink: 0 }}/>
                )}
                {pill.label}
                {pill.key !== "all" && (
                  <span style={{ fontSize: "0.6875rem", fontWeight: 700, opacity: 0.7 }}>
                    {openLeads.filter(l => (l.temperature ?? "warm") === pill.key).length}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Add form — slide-up sheet, matches IntentPickerSheet below */}
      {showAdd && (
        <>
          <div
            onClick={() => { setShowAdd(false); setNewName(""); setNewPhone(""); setNewEmail(""); setNewNotes(""); setNewTemp(null) }}
            style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.65)", zIndex: 60, backdropFilter: "blur(4px)" }}
          />
          <div style={{
            position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 70,
            backgroundColor: "#101411",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "28px 28px 0 0",
            maxHeight: "85dvh",
            display: "flex", flexDirection: "column",
          }}>
            <div style={{ padding: "14px 22px 0", flexShrink: 0 }}>
              <div style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.15)", margin: "0 auto 20px" }}/>
              <div style={{ fontSize: 16, fontWeight: 600, color: "white", marginBottom: 20 }}>{pageLabel.new}</div>
            </div>

            <div style={{ overflowY: "auto", padding: "0 22px", flex: 1 }}>
              {[
                { label: "Name", val: newName, set: setNewName, placeholder: "Their name", type: "text" },
                { label: "Phone", val: newPhone, set: setNewPhone, placeholder: "Phone number", type: "tel" },
                { label: "Email", val: newEmail, set: setNewEmail, placeholder: "Email address", type: "email" },
                { label: "Notes", val: newNotes, set: setNewNotes, placeholder: "What are they looking for?", type: "text" },
              ].map(({ label, val, set, placeholder, type }) => (
                <div key={label} style={{ marginBottom: 14 }}>
                  <div style={{ color: "white", opacity: TEXT_OPACITY.secondary, marginBottom: 6, ...TYPE.caption }}>{label}</div>
                  <input
                    type={type}
                    value={val}
                    onChange={e => set(e.target.value)}
                    placeholder={placeholder}
                    style={{
                      width: "100%", padding: "13px 16px", borderRadius: 14,
                      backgroundColor: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "white", fontSize: 15, outline: "none", boxSizing: "border-box",
                    }}
                  />
                </div>
              ))}

              {/* Temperature — last question before Save, asked as a question not a form field */}
              {pageLabel.hasTemperature && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ color: "white", opacity: TEXT_OPACITY.secondary, marginBottom: 10, ...TYPE.caption }}>How hot is this lead?</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {(["hot", "warm", "cold"] as const).map(t => {
                      const active = newTemp === t
                      const color = TEMP_COLORS[t]
                      return (
                        <button key={t} onClick={() => setNewTemp(t)} style={{
                          flex: 1, padding: "10px 0", borderRadius: 14, border: "1px solid",
                          borderColor: active ? color : "rgba(255,255,255,0.08)",
                          backgroundColor: active ? `${color}18` : "transparent",
                          cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        }}>
                          <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: active ? color : "rgba(255,255,255,0.25)", flexShrink: 0 }}/>
                          <span style={{ ...TYPE.subhead, fontWeight: 700, color: active ? color : "rgba(255,255,255,0.3)" }}>
                            {t === "hot" ? "Hot" : t === "warm" ? "Warm" : "Cold"}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {!newTemp && (
                    <p style={{ margin: "8px 0 0", ...TYPE.footnote, color: "rgba(255,255,255,0.3)" }}>
                      Pick one to save.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 10, padding: "16px 22px calc(env(safe-area-inset-bottom, 0px) + 16px)", flexShrink: 0, borderTop: "1px solid rgba(255,255,255,0.05)" }}>
              <button onClick={() => { setShowAdd(false); setNewName(""); setNewPhone(""); setNewEmail(""); setNewNotes(""); setNewTemp(null) }} style={{
                flex: 1, padding: "14px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)",
                backgroundColor: "transparent", color: "rgba(255,255,255,0.35)", fontSize: 14, fontWeight: 600, cursor: "pointer",
              }}>Cancel</button>
              <button onClick={handleSaveLead} disabled={!canSaveLead || saving} style={{
                flex: 2, padding: "14px 0", borderRadius: 14, border: "none",
                backgroundColor: canSaveLead ? SIGNAL_GREEN : "rgba(255,255,255,0.08)",
                color: canSaveLead ? FOUND_BLACK : "rgba(255,255,255,0.2)",
                fontSize: 14, fontWeight: 700, cursor: canSaveLead ? "pointer" : "default",
              }}>{saving ? "Saving…" : `Save ${pageLabel.singular}`}</button>
            </div>
          </div>
        </>
      )}

      {/* Post-save prompt — manual entry is the moment intent is highest */}
      {justSavedLead && (
        <>
          <div
            onClick={() => setJustSavedLead(null)}
            style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.65)", zIndex: 60, backdropFilter: "blur(4px)" }}
          />
          <div style={{
            position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 70,
            backgroundColor: "#101411",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "28px 28px 0 0",
            padding: "22px 22px calc(env(safe-area-inset-bottom, 0px) + 22px)",
          }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.15)", margin: "0 auto 20px" }}/>
            <div style={{ fontSize: 17, fontWeight: 700, color: "white", marginBottom: 6 }}>
              {justSavedLead.name || "Lead"} added.
            </div>
            <p style={{ margin: "0 0 20px", ...TYPE.subhead, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>
              Create an estimate for them now?
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setJustSavedLead(null)} style={{
                flex: 1, padding: "14px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)",
                backgroundColor: "transparent", color: "rgba(255,255,255,0.35)", fontSize: 14, fontWeight: 600, cursor: "pointer",
              }}>Not yet</button>
              <button onClick={() => router.push(`/estimates?fromLead=${justSavedLead.id}`)} style={{
                flex: 2, padding: "14px 0", borderRadius: 14, border: "none",
                backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 14, fontWeight: 800, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
              }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15h6"/></svg>
                Create Estimate
              </button>
            </div>
          </div>
        </>
      )}

      {/* Search results — replaces normal list when searching */}
      {searchActive && !loading && (
        searchResults.length === 0 ? (
          <div style={{ paddingTop: 60, textAlign: "center" }}>
            <p style={{ margin: "0 0 6px", fontSize: "1.25rem", fontWeight: 300, color: "white", letterSpacing: "-0.02em" }}>No results</p>
            <p style={{ margin: 0, ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})` }}>Nothing matched "{search}"</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {searchResults.map(lead => (
              <LeadCard key={lead.id} lead={lead} hasTemperature={false} industry={industry} companyName={companyName} onSelect={setSelectedLead} onTempChange={updateTemp} isEstimateRequest={isEstimateReadyLead(lead, pageLabel.plural === "Estimate Requests")} onCreateEstimate={(id) => router.push(`/estimates?fromLead=${id}`)} onMarkDone={(id) => updateStatusLocal(id, "closed")} />
            ))}
            <p style={{ margin: "12px 0 0", textAlign: "center", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})` }}>
              {searchResults.length} result{searchResults.length !== 1 ? "s" : ""}
            </p>
          </div>
        )
      )}

      {/* Main content */}
      {!searchActive && loading ? (
        <DashboardLaunchLoader compact />
      ) : !searchActive && filteredOpen.length === 0 && filterTemp !== "all" ? (
        <div style={{ paddingTop: 60, textAlign: "center" }}>
          <p style={{ margin: "0 0 8px", fontSize: "1.375rem", fontWeight: 300, color: "white", letterSpacing: "-0.02em" }}>
            No {filterTemp} {pageLabel.plural.toLowerCase()}.
          </p>
          <p style={{ margin: 0, ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})`, lineHeight: 1.7 }}>
            Tap the temperature pill on any {pageLabel.singular.toLowerCase()} to tag it.
          </p>
        </div>
      ) : !searchActive && openLeads.length === 0 && closedLeads.length === 0 ? (
        <div style={{ paddingTop: 80, textAlign: "center" }}>
          <div style={{
            width: 64, height: 64, borderRadius: 20,
            border: "1px solid rgba(255,255,255,0.06)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 20px",
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
              stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 00-3-3.87"/>
              <path d="M16 3.13a4 4 0 010 7.75"/>
            </svg>
          </div>
          <p style={{ margin: "0 0 8px", fontSize: "1.375rem", fontWeight: 300, color: "white", letterSpacing: "-0.02em" }}>
            Your first {pageLabel.singular.toLowerCase()} is coming.
          </p>
          <p style={{ margin: "0 0 28px", ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})`, lineHeight: 1.7 }}>
            Add one manually or wait for your site to bring one in.
          </p>
        </div>
      ) : !searchActive ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

          {pageLabel.hasTemperature && hotLeads.length > 0 && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: TEMP_COLORS.hot, marginBottom: 12, ...TYPE.caption }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: TEMP_COLORS.hot, flexShrink: 0 }}/>
                Hot
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {hotLeads.map(lead => (
                  <LeadCard key={lead.id} lead={lead} hasTemperature={pageLabel.hasTemperature} industry={industry} companyName={companyName} onSelect={setSelectedLead} onTempChange={updateTemp} isEstimateRequest={isEstimateReadyLead(lead, pageLabel.plural === "Estimate Requests")} onCreateEstimate={(id) => router.push(`/estimates?fromLead=${id}`)} onMarkDone={(id) => updateStatusLocal(id, "closed")} />
                ))}
              </div>
            </div>
          )}

          {otherLeads.length > 0 && groupByDate(otherLeads).map(({ bucket, items }) => (
            <div key={bucket}>
              <div style={{ color: "white", opacity: TEXT_OPACITY.disabled, marginBottom: 10, ...TYPE.caption }}>
                {DATE_BUCKET_LABELS[bucket]}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {items.map(lead => (
                  <LeadCard key={lead.id} lead={lead} hasTemperature={pageLabel.hasTemperature} industry={industry} companyName={companyName} onSelect={setSelectedLead} onTempChange={updateTemp} isEstimateRequest={isEstimateReadyLead(lead, pageLabel.plural === "Estimate Requests")} onCreateEstimate={(id) => router.push(`/estimates?fromLead=${id}`)} onMarkDone={(id) => updateStatusLocal(id, "closed")} />
                ))}
              </div>
            </div>
          ))}

        </div>
      ) : null}

      {/* Closed / Done section */}
      {!searchActive && !loading && closedLeads.length > 0 && (
        <div style={{ marginTop: openLeads.length === 0 && closedLeads.length > 0 ? 0 : 36 }}>
          <button onClick={() => setShowClosedSection(v => !v)} style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "13px 18px", borderRadius: 16,
            backgroundColor: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.06)",
            cursor: "pointer",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              <span style={{ color: "rgba(255,255,255,0.4)", ...TYPE.subhead, fontWeight: 600 }}>
                Done ({closedLeads.length})
              </span>
            </div>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: showClosedSection ? "rotate(90deg)" : "none", transition: "transform 0.2s ease" }}>
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>

          {showClosedSection && (
            <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 8 }}>
              {closedLeads.map(lead => (
                <LeadCard key={lead.id} lead={lead} hasTemperature={false} industry={industry} companyName={companyName} onSelect={setSelectedLead} onTempChange={updateTemp} isEstimateRequest={isEstimateReadyLead(lead, pageLabel.plural === "Estimate Requests")} onCreateEstimate={(id) => router.push(`/estimates?fromLead=${id}`)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Spam is hidden from normal work but recoverable if Found guessed wrong. */}
      {!searchActive && !loading && spamLeads.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <button onClick={() => setShowSpamSection(v => !v)} style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "13px 18px", borderRadius: 16,
            backgroundColor: "rgba(255,255,255,0.025)",
            border: "1px solid rgba(255,255,255,0.06)",
            cursor: "pointer",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              </svg>
              <span style={{ color: "rgba(255,255,255,0.4)", ...TYPE.subhead, fontWeight: 600 }}>
                Held as spam ({spamLeads.length})
              </span>
            </div>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: showSpamSection ? "rotate(90deg)" : "none", transition: "transform 0.2s ease" }}>
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>

          {showSpamSection && (
            <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 8 }}>
              {spamLeads.map(lead => (
                <LeadCard key={lead.id} lead={lead} hasTemperature={false} industry={industry} companyName={companyName} onSelect={setSelectedLead} onTempChange={updateTemp} isEstimateRequest={false} onCreateEstimate={(id) => router.push(`/estimates?fromLead=${id}`)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Detail sheet */}
      {selectedLead && (
        <LeadDetailSheet
          lead={selectedLead}
          intentLabel={pageLabel as FormIntentLabel}
          industry={industry}
          companyName={companyName}
          onClose={() => setSelectedLead(null)}
          onSaved={(updated) => {
            setLeads(prev => prev.map(l => l.id === updated.id ? updated : l))
            setSelectedLead(updated)
          }}
          onMarkDone={(id) => {
            updateStatusLocal(id, "closed")
          }}
          onReopen={(id) => {
            updateStatusLocal(id, "open")
            setSelectedLead(prev => prev ? { ...prev, status: "open" } : null)
          }}
          onMarkSpam={(id) => {
            updateStatusLocal(id, "spam")
            setSelectedLead(prev => prev ? { ...prev, status: "spam" } : null)
          }}
          onNotSpam={(id) => {
            updateStatusLocal(id, "open")
            setSelectedLead(prev => prev ? { ...prev, status: "open" } : null)
          }}
          onCreateEstimate={(leadId) => router.push(`/estimates?fromLead=${leadId}`)}
        />
      )}


      {/* Basic vs automated calendar comparison */}
      {showComparison && (
        <BookingComparisonSheet onClose={() => setShowComparison(false)} />
      )}
    </main>
  )
}

function BookingComparisonSheet({ onClose }: { onClose: () => void }) {
  const rows: { label: string; basic: string; full: string }[] = [
    { label: "Customer picks a time", basic: "Submits a request, no confirmed slot yet", full: "Picks an open slot on a live calendar" },
    { label: "Confirmation", basic: "You call or text to confirm", full: "Confirmed instantly, no back-and-forth" },
    { label: "Your work", basic: "You track requests and reply one by one", full: "You just show up — it's already on your schedule" },
    { label: "Reminders", basic: "None — up to you", full: "Automatic, sent to the customer" },
  ]
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.72)", zIndex: 90, backdropFilter: "blur(6px)" }} />
      <div style={{
        position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 95,
        maxHeight: "82vh", overflowY: "auto",
        borderRadius: "26px 26px 0 0", background: "#111613", border: "1px solid rgba(255,255,255,0.1)",
        padding: "18px 20px calc(env(safe-area-inset-bottom, 0px) + 26px)",
      }}>
        <div style={{ width: 38, height: 4, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.16)", margin: "0 auto 18px" }} />
        <p style={{ margin: "0 0 4px", ...TYPE.caption, color: `${SIGNAL_GREEN}cc` }}>WHAT CHANGES</p>
        <h3 style={{ margin: "0 0 18px", ...TYPE.title, color: "white" }}>Manual requests vs. a live calendar</h3>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
          {rows.map(row => (
            <div key={row.label} style={{ borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)", overflow: "hidden" }}>
              <div style={{ padding: "8px 14px", background: "rgba(255,255,255,0.04)", ...TYPE.footnote, fontWeight: 800, color: "rgba(255,255,255,0.6)" }}>{row.label}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
                <div style={{ padding: "12px 14px", borderRight: "1px solid rgba(255,255,255,0.06)" }}>
                  <p style={{ margin: "0 0 4px", ...TYPE.footnote, fontWeight: 800, color: "rgba(255,255,255,0.4)" }}>Now</p>
                  <p style={{ margin: 0, ...TYPE.footnote, color: "rgba(255,255,255,0.75)", lineHeight: 1.4 }}>{row.basic}</p>
                </div>
                <div style={{ padding: "12px 14px" }}>
                  <p style={{ margin: "0 0 4px", ...TYPE.footnote, fontWeight: 800, color: SIGNAL_GREEN }}>Automated</p>
                  <p style={{ margin: 0, ...TYPE.footnote, color: "rgba(255,255,255,0.9)", lineHeight: 1.4 }}>{row.full}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <a href="/billing" style={{
          display: "block", textAlign: "center", padding: "15px 0", borderRadius: 14, border: "none",
          backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, textDecoration: "none",
          ...TYPE.subhead, fontWeight: 800,
        }}>
          See upgrade options →
        </a>
        <button onClick={onClose} style={{ display: "block", width: "100%", textAlign: "center", marginTop: 10, padding: "13px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", background: "transparent", color: "rgba(255,255,255,0.6)", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
          Not right now
        </button>
      </div>
    </>
  )
}

function LeadCard({
  lead, hasTemperature, industry, companyName, onSelect, onTempChange, onMarkDone, isEstimateRequest, onCreateEstimate,
}: {
  lead: LeadRow
  hasTemperature: boolean
  industry: string | null
  companyName: string
  onSelect: (lead: LeadRow) => void
  onTempChange: (id: string, temp: "hot" | "warm" | "cold") => void
  onMarkDone?: (id: string) => void
  isEstimateRequest?: boolean
  onCreateEstimate?: (id: string) => void
}) {
  const [pickingTemp, setPickingTemp] = useState(false)
  const [showContactSheet, setShowContactSheet] = useState(false)
  const [contactChannel, setContactChannel] = useState<"email" | "sms">("email")
  const pa = lead.partial_answers
  const textAnswer = (value: unknown) => typeof value === "string" ? value : ""
  const preview = isOnlineOrder(lead)
    ? orderSummary(lead)
    : lead.message || textAnswer(pa?.message) || textAnswer(pa?.services) || textAnswer(pa?.description) || ""
  const phoneHref = lead.phone ? `tel:${lead.phone.replace(/\D/g, "")}` : null
  const smsHref = lead.phone ? `sms:${lead.phone.replace(/\D/g, "")}` : null
  const emailHref = lead.email
    ? `mailto:${lead.email}?subject=Re%3A%20Your%20inquiry&body=Hi%20${encodeURIComponent(lead.name || "there")}%2C%0A%0AThanks%20for%20reaching%20out.%20`
    : null
  const currentTemp = (lead.temperature ?? null) as "hot" | "warm" | "cold" | null
  const tempColor = currentTemp ? TEMP_COLORS[currentTemp] : "rgba(255,255,255,0.18)"
  const tempLabel = currentTemp ? (currentTemp.charAt(0).toUpperCase() + currentTemp.slice(1)) : "—"
  const isDone = lead.status === "closed"

  return (
    <div style={{
      borderRadius: 20,
      backgroundColor: isDone ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.04)",
      border: "1px solid rgba(255,255,255,0.07)",
      overflow: "hidden",
      opacity: isDone ? 0.6 : 1,
    }}>
      <div
        onClick={() => { if (!pickingTemp) onSelect(lead) }}
        style={{ padding: "16px 16px 12px", cursor: "pointer" }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
          <span style={{ color: "white", ...TYPE.headline, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {lead.name || "Unknown"}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {/* Temperature pill — only for temp-based intents */}
            {hasTemperature && (
              pickingTemp ? (
                <div style={{ display: "flex", gap: 5, alignItems: "center" }} onClick={e => e.stopPropagation()}>
                  {(["hot", "warm", "cold"] as const).map(t => (
                    <button key={t} onClick={() => { onTempChange(lead.id, t); setPickingTemp(false) }} style={{
                      padding: "3px 9px", borderRadius: 100, border: "none", cursor: "pointer",
                      backgroundColor: TEMP_COLORS[t],
                      color: t === "cold" ? "rgba(0,0,0,0.7)" : "white", fontSize: "0.75rem", fontWeight: 700,
                    }}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                  <button onClick={e => { e.stopPropagation(); setPickingTemp(false) }} style={{
                    border: "none", background: "none", color: "rgba(255,255,255,0.3)", fontSize: "0.75rem", cursor: "pointer", padding: "3px 4px",
                  }}>✕</button>
                </div>
              ) : (
                <button onClick={e => { e.stopPropagation(); setPickingTemp(true) }} style={{
                  padding: "3px 10px", borderRadius: 100, border: `1px solid ${currentTemp ? `${tempColor}55` : "rgba(255,255,255,0.12)"}`,
                  backgroundColor: currentTemp ? `${tempColor}18` : "transparent",
                  color: currentTemp ? tempColor : "rgba(255,255,255,0.3)",
                  fontSize: "0.75rem", fontWeight: 700, cursor: "pointer",
                }}>
                  {tempLabel}
                </button>
              )
            )}
            {lead.created_at && (
              <span style={{ color: "white", opacity: TEXT_OPACITY.tertiary, ...TYPE.footnote }}>
                {formatTimeAgo(lead.created_at)}
              </span>
            )}
            <svg width={ICON.chevron} height={ICON.chevron} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </div>
        </div>

        {/* Source badge */}
        {sourceLabel(lead.source) && (
          <div style={{ marginBottom: preview ? 5 : 0 }}>
            <span style={{ fontSize: "0.6875rem", fontWeight: 700, color: "rgba(255,255,255,0.28)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              via {sourceLabel(lead.source)}
            </span>
          </div>
        )}

        {preview && (
          <p style={{ margin: 0, color: "white", opacity: TEXT_OPACITY.secondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", ...TYPE.subhead }}>
            {preview}
          </p>
        )}
      </div>

      {/* Order cards: Call / Text + Mark Done */}
      {isOnlineOrder(lead) && !isDone && (
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", padding: "8px 12px", display: "flex", gap: 8 }}>
          {phoneHref && (
            <a href={phoneHref} onClick={e => e.stopPropagation()} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px 0", borderRadius: 10, backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", textDecoration: "none" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81 19.79 19.79 0 01.1 1.22 2 2 0 012.11 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.09a16 16 0 006 6l.45-.45a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.92z"/>
              </svg>
              <span style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.55)" }}>Call</span>
            </a>
          )}
          {smsHref && (
            <button onClick={e => { e.stopPropagation(); setContactChannel("sms"); setShowContactSheet(true) }} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px 0", borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.04)", cursor: "pointer" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
              </svg>
              <span style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.55)" }}>Text</span>
            </button>
          )}
          {onMarkDone && (
            <button onClick={e => { e.stopPropagation(); onMarkDone(lead.id) }} style={{ flex: 2, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px 0", borderRadius: 10, border: "none", backgroundColor: `${SIGNAL_GREEN}14`, color: SIGNAL_GREEN, fontSize: 13, fontWeight: 800, cursor: "pointer" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Mark Done
            </button>
          )}
        </div>
      )}

      {/* Estimate Request: the one obvious next action, right on the row */}
      {isEstimateRequest && !isOnlineOrder(lead) && !isDone && (
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", padding: "10px 12px" }}>
          <button onClick={e => { e.stopPropagation(); onCreateEstimate?.(lead.id) }} style={{
            width: "100%", padding: "12px 0", borderRadius: 14, border: "none",
            backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 14, fontWeight: 800, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
          }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15h6"/></svg>
            Create Estimate
          </button>
        </div>
      )}

      {/* Regular leads: Call / Text / Email inline actions */}
      {!isEstimateRequest && !isOnlineOrder(lead) && !isDone && (phoneHref || emailHref) && (
        <div style={{ display: "flex", borderTop: "1px solid rgba(255,255,255,0.05)", padding: "0 4px 4px" }}>
          {phoneHref && (
            <a href={phoneHref} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "11px 8px", textDecoration: "none", borderRadius: 14 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81 19.79 19.79 0 01.1 1.22 2 2 0 012.11 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.09a16 16 0 006 6l.45-.45a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.92z"/>
              </svg>
              <span style={{ fontSize: 14, fontWeight: 700, color: SIGNAL_GREEN, letterSpacing: "0.04em" }}>Call</span>
            </a>
          )}
          {smsHref && (
            <button onClick={e => { e.stopPropagation(); setContactChannel("sms"); setShowContactSheet(true) }} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "11px 8px", background: "none", border: "none", borderRadius: 14, cursor: "pointer" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
              </svg>
              <span style={{ fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.5)", letterSpacing: "0.04em" }}>Text</span>
            </button>
          )}
          {emailHref && (
            <button onClick={e => { e.stopPropagation(); setContactChannel("email"); setShowContactSheet(true) }} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "11px 8px", background: "none", border: "none", borderRadius: 14, cursor: "pointer" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              <span style={{ fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.5)", letterSpacing: "0.04em" }}>Email</span>
            </button>
          )}
        </div>
      )}
      {showContactSheet && (
        <LeadContactSheet
          lead={lead}
          industry={industry}
          companyName={companyName}
          defaultChannel={contactChannel}
          onClose={() => setShowContactSheet(false)}
        />
      )}
    </div>
  )
}

type SheetMode = "view" | "edit" | "done"

function LeadDetailSheet({ lead, intentLabel, industry, companyName, onClose, onSaved, onMarkDone, onReopen, onMarkSpam, onNotSpam, onCreateEstimate }: {
  lead: LeadRow
  intentLabel: FormIntentLabel
  industry: string | null
  companyName: string
  onClose: () => void
  onSaved: (lead: LeadRow) => void
  onMarkDone: (id: string) => void
  onReopen: (id: string) => void
  onMarkSpam: (id: string) => void
  onNotSpam: (id: string) => void
  onCreateEstimate: (id: string) => void
}) {
  const [mode, setMode] = useState<SheetMode>("view")
  const [showContactSheet, setShowContactSheet] = useState(false)
  const [contactChannel, setContactChannel] = useState<"email" | "sms">("email")
  const [name, setName] = useState(lead.name ?? "")
  const [phone, setPhone] = useState(lead.phone ?? "")
  const [email, setEmail] = useState(lead.email ?? "")
  const [message, setMessage] = useState(lead.message ?? "")
  const [temp, setTemp] = useState<"hot" | "warm" | "cold">((lead.temperature as "hot"|"warm"|"cold") ?? "warm")
  const [saving, setSaving] = useState(false)
  const [savingContact, setSavingContact] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const isDone = lead.status === "closed"
  const isSpam = lead.status === "spam"
  const phoneHref = lead.phone ? `tel:${lead.phone.replace(/\D/g, "")}` : null
  const smsHref = lead.phone ? `sms:${lead.phone.replace(/\D/g, "")}` : null
  const emailHref = lead.email ? `mailto:${lead.email}` : null
  const tempColor = TEMP_COLORS[lead.temperature ?? "warm"] ?? TEMP_COLORS.warm
  const onlineOrder = isOnlineOrder(lead)
  const shopOrder = lead.type === "shopping_order" || lead.source === "shopping_cart"
  const items = orderItems(lead)
  const pickupTime = typeof lead.partial_answers?.pickup_time === "string" ? lead.partial_answers.pickup_time : ""
  const fulfillment = typeof lead.partial_answers?.fulfillment === "string" ? lead.partial_answers.fulfillment : ""
  const shippingAddress = typeof lead.partial_answers?.shipping_address === "string" ? lead.partial_answers.shipping_address : ""
  const orderNotes = typeof lead.partial_answers?.notes === "string" ? lead.partial_answers.notes : ""
  const orderTotal = formatCents(lead.partial_answers?.subtotal_cents)
  const isEstimateRequest = isEstimateReadyLead(lead, intentLabel.plural === "Estimate Requests")

  function printKitchenTicket() {
    const htmlEscape = (value: unknown) => String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;")
    const itemRows = items.map(item => `<tr><td>${Number(item.quantity || 1)}x</td><td>${htmlEscape(item.name || "Item")}</td><td>${formatCents(Number(item.unit_amount || 0) * Number(item.quantity || 1))}</td></tr>`).join("")
    const ticketHtml = `<!doctype html><html><head><title>Order Ticket</title><style>body{font-family:Arial,sans-serif;margin:0;padding:20px;color:#111}.ticket{max-width:360px;margin:0 auto}.eyebrow{font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase}.name{font-size:26px;font-weight:900;margin:8px 0 4px}.meta{font-size:14px;margin:0 0 18px}.pickup{border:2px solid #111;padding:14px;margin:16px 0;font-size:22px;font-weight:900;text-align:center}table{width:100%;border-collapse:collapse;margin:16px 0}td{padding:10px 0;border-bottom:1px solid #ddd;font-size:16px}td:first-child{width:48px;font-weight:900}td:last-child{text-align:right}.total{display:flex;justify-content:space-between;font-size:18px;font-weight:900;margin-top:14px}.notes{margin-top:18px;padding:12px;border:1px solid #111;font-size:15px;white-space:pre-wrap}.small{font-size:12px;margin-top:18px;color:#555}@media print{body{padding:0}.ticket{max-width:none}}</style></head><body><div class="ticket"><div class="eyebrow">${shopOrder ? "Shop Order" : "Online Order"}</div><div class="name">${htmlEscape(lead.name || "Customer")}</div><p class="meta">${htmlEscape(lead.phone || "")}${lead.email ? ` | ${htmlEscape(lead.email)}` : ""}</p>${pickupTime ? `<div class="pickup">Pickup ${htmlEscape(pickupTime)}</div>` : shopOrder && fulfillment ? `<div class="pickup">${htmlEscape(fulfillment === "shipping" ? "Shipping" : "Pickup")}${shippingAddress ? `: ${htmlEscape(shippingAddress)}` : ""}</div>` : ""}<table>${itemRows}</table><div class="total"><span>Total paid</span><span>${orderTotal}</span></div>${orderNotes ? `<div class="notes"><strong>Notes</strong><br>${htmlEscape(orderNotes)}</div>` : ""}<p class="small">Order ${htmlEscape(lead.id.slice(0, 8))}${lead.created_at ? ` | ${htmlEscape(new Date(lead.created_at).toLocaleString())}` : ""}</p></div></body></html>`
    const iframe = document.createElement("iframe")
    iframe.style.cssText = "position:fixed;top:-9999px;left:-9999px;width:420px;height:680px;border:none;visibility:hidden;"
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) { document.body.removeChild(iframe); return }
    doc.open()
    doc.write(ticketHtml)
    doc.close()
    setTimeout(() => {
      try { iframe.contentWindow?.print() } catch {}
      setTimeout(() => { try { document.body.removeChild(iframe) } catch {} }, 1000)
    }, 300)
  }

  async function handleSave() {
    setSaving(true)
    const res = await fetch("/api/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: lead.id, name, phone, email, message, temperature: temp }),
    })
    const data = await res.json()
    setSaving(false)
    if (data.lead) {
      onSaved(data.lead)
      setMode("view")
    }
  }

  function handleMarkDone() {
    onMarkDone(lead.id)
    setMode("done")
  }

  async function handleSaveToContacts() {
    setSavingContact(true)
    try {
      await addContact({
        name: lead.name || "Unknown",
        phone: lead.phone || undefined,
        email: lead.email || undefined,
        notes: lead.message || undefined,
        tags: [],
      })
    } catch {}
    setSavingContact(false)
    onClose()
  }

  async function saveTemperature(next: "hot" | "warm" | "cold") {
    setMenuOpen(false)
    setTemp(next)
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lead.id, temperature: next }),
      })
      const data = await res.json()
      if (data.lead) onSaved(data.lead)
    } catch {}
  }

  const details = onlineOrder ? [] : requestDetails(lead)
  const heroDetail = details.find(row => row.label === "Service") ?? null
  const otherDetails = details.filter(row => row !== heroDetail)
  const receivedLabel = lead.created_at ? formatReceived(lead.created_at) : ""
  const sourceText = lead.source ? (sourceLabel(lead.source) ?? lead.source) : ""
  const metaLine = [receivedLabel, sourceText].filter(Boolean).join(" · ")
  const showEstimateCta = isEstimateRequest && !onlineOrder && !isDone && !isSpam
  const canEdit = !isDone && !isSpam
  const pageTitle = mode === "edit" ? "Edit details" : intentLabel.singular

  // Bottom actions: one clear next step, pinned.
  let primary: { label: string; onClick: () => void; icon?: React.ReactNode } | null = null
  let secondary: { label: string; onClick: () => void } | null = null
  if (mode === "view") {
    if (isSpam) {
      primary = { label: "Not spam, move to my list", onClick: () => onNotSpam(lead.id) }
    } else if (isDone) {
      secondary = { label: "Reopen", onClick: () => onReopen(lead.id) }
    } else if (showEstimateCta) {
      primary = { label: "Create Estimate", onClick: () => onCreateEstimate(lead.id), icon: <EstimateGlyph /> }
      secondary = { label: "Mark as done", onClick: handleMarkDone }
    } else {
      primary = { label: "Mark as done", onClick: handleMarkDone, icon: <CheckGlyph /> }
    }
  }
  const hasFooter = Boolean(primary || secondary)

  return (
    <>
      <div style={{
        position: "fixed", inset: 0, zIndex: 70,
        backgroundColor: FOUND_BLACK, color: "white",
        display: "flex", flexDirection: "column",
      }}>
        {/* Top bar: back, title, more */}
        <div style={{
          display: "grid", gridTemplateColumns: "48px minmax(0, 1fr) 48px", alignItems: "center",
          padding: "calc(env(safe-area-inset-top, 0px) + 4px) 6px 6px",
          borderBottom: "1px solid rgba(255,255,255,0.06)", flexShrink: 0,
        }}>
          <button type="button" aria-label="Back" onClick={() => (mode === "edit" ? setMode("view") : onClose())} style={iconButtonStyle(SIGNAL_GREEN)}>
            <BackArrow />
          </button>
          <h2 style={{ margin: 0, textAlign: "center", color: "white", ...TYPE.headline, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {pageTitle}
          </h2>
          {mode === "view" ? (
            <button type="button" aria-label="More" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)} style={iconButtonStyle("white")}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
            </button>
          ) : <span />}
        </div>

        {menuOpen && mode === "view" && (
          <>
            <div onClick={() => setMenuOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 1 }} />
            <div role="menu" style={{
              position: "absolute", zIndex: 2, right: 14, top: "calc(env(safe-area-inset-top, 0px) + 58px)",
              width: 232, borderRadius: 16, overflow: "hidden",
              backgroundColor: "rgba(34,38,36,0.97)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
              boxShadow: "0 20px 40px rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.08)",
            }}>
              {canEdit && (
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setMode("edit") }} style={menuItemStyle()}>
                  Edit details
                </button>
              )}
              {canEdit && intentLabel.hasTemperature && (
                <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <div style={{ color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, marginBottom: 8, ...TYPE.footnote }}>Temperature</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {(["hot", "warm", "cold"] as const).map(t => (
                      <button key={t} type="button" onClick={() => saveTemperature(t)} style={{
                        flex: 1, height: 34, borderRadius: 10, cursor: "pointer",
                        border: `1.5px solid ${temp === t ? TEMP_COLORS[t] : "rgba(255,255,255,0.12)"}`,
                        backgroundColor: temp === t ? `${TEMP_COLORS[t]}22` : "transparent",
                        color: temp === t ? TEMP_COLORS[t] : "rgba(255,255,255,0.6)", fontSize: 13, fontWeight: 700,
                      }}>{t === "hot" ? "Hot" : t === "warm" ? "Warm" : "Cold"}</button>
                    ))}
                  </div>
                </div>
              )}
              {isSpam ? (
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onNotSpam(lead.id) }} style={menuItemStyle()}>
                  Not spam
                </button>
              ) : (
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onMarkSpam(lead.id) }} style={menuItemStyle("#FF6B6B")}>
                  Mark as spam
                </button>
              )}
            </div>
          </>
        )}

        <div style={{
          flex: 1, overflowY: "auto", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch",
          padding: `22px 20px ${hasFooter ? 150 : 40}px`,
        } as React.CSSProperties}>
          <div style={{ maxWidth: 640, margin: "0 auto" }}>

            {/* Done state — offer to save to contacts */}
            {mode === "done" && (
              <div style={{ textAlign: "center", paddingTop: 40, paddingBottom: 8 }}>
                <div style={{
                  width: 60, height: 60, borderRadius: "50%",
                  backgroundColor: `${SIGNAL_GREEN}18`, border: `1px solid ${SIGNAL_GREEN}33`,
                  display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px",
                }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={SIGNAL_GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h2 style={{ margin: "0 0 8px", color: "white", ...TYPE.title }}>Marked as done</h2>
                {(lead.phone || lead.email) ? (
                  <>
                    <p style={{ margin: "0 0 24px", color: "white", opacity: TEXT_OPACITY.secondary, ...TYPE.subhead, lineHeight: 1.6 }}>
                      Want to save {lead.name || "this person"} to your contacts?
                    </p>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={onClose} style={{
                        flex: 1, padding: "14px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.1)",
                        backgroundColor: "transparent", color: "rgba(255,255,255,0.5)", fontSize: 15, fontWeight: 600, cursor: "pointer",
                      }}>Skip</button>
                      <button onClick={handleSaveToContacts} disabled={savingContact} style={{
                        flex: 2, padding: "14px 0", borderRadius: 14, border: "none",
                        backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 15, fontWeight: 700,
                        cursor: savingContact ? "default" : "pointer", opacity: savingContact ? 0.6 : 1,
                      }}>{savingContact ? "Saving…" : "Save to Contacts"}</button>
                    </div>
                  </>
                ) : (
                  <button onClick={onClose} style={{
                    marginTop: 16, padding: "14px 32px", borderRadius: 14, border: "none",
                    backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 15, fontWeight: 700, cursor: "pointer",
                  }}>Done</button>
                )}
              </div>
            )}

            {/* View mode */}
            {mode === "view" && (
              <>
                <h1 style={{ margin: 0, color: "white", fontSize: 30, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}>
                  {lead.name || "Unknown"}
                </h1>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 10 }}>
                  {intentLabel.hasTemperature && !isDone && !isSpam && (
                    <span style={statusPillStyle(TEMP_COLORS[temp] ?? tempColor)}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "currentColor" }} />
                      {temp === "hot" ? "Hot" : temp === "cold" ? "Cold" : "Warm"}
                    </span>
                  )}
                  {isDone && <span style={statusPillStyle(SIGNAL_GREEN)}>Done</span>}
                  {isSpam && <span style={statusPillStyle("rgba(255,255,255,0.6)")}>Held as spam</span>}
                  {metaLine && <span style={{ color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, ...TYPE.subhead }}>{metaLine}</span>}
                </div>

                {/* Call / Text / Email — round, like iPhone Contacts */}
                {!isSpam && (phoneHref || smsHref || (!onlineOrder && emailHref)) && (
                  <div style={{ display: "flex", justifyContent: "space-around", gap: 10, margin: "24px 0 28px" }}>
                    {phoneHref && (
                      <a href={phoneHref} style={roundActionStyle}>
                        <span style={roundIconStyle}>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81 19.79 19.79 0 01.1 1.22 2 2 0 012.11 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.09a16 16 0 006 6l.45-.45a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.92z"/></svg>
                        </span>
                        Call
                      </a>
                    )}
                    {smsHref && (
                      <button type="button" onClick={() => { setContactChannel("sms"); setShowContactSheet(true) }} style={roundActionStyle}>
                        <span style={roundIconStyle}>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
                        </span>
                        Text
                      </button>
                    )}
                    {!onlineOrder && emailHref && (
                      <button type="button" onClick={() => { setContactChannel("email"); setShowContactSheet(true) }} style={roundActionStyle}>
                        <span style={roundIconStyle}>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 6L2 7"/></svg>
                        </span>
                        Email
                      </button>
                    )}
                  </div>
                )}
                {isSpam && <div style={{ height: 24 }} />}

                {/* Orders keep their ticket */}
                {onlineOrder && (
                  <>
                    <SectionLabel>{shopOrder ? "Order" : "Kitchen ticket"}</SectionLabel>
                    <div style={{ ...cardStyle, padding: 18 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
                        <div style={{ color: "white", ...TYPE.title }}>{orderTotal}</div>
                        <button onClick={printKitchenTicket} style={{ padding: "10px 14px", borderRadius: 12, border: "none", backgroundColor: "white", color: FOUND_BLACK, fontSize: 14, fontWeight: 800, cursor: "pointer" }}>
                          Print
                        </button>
                      </div>
                      {(pickupTime || (shopOrder && fulfillment)) && (
                        <div style={{ marginBottom: 12, padding: "10px 14px", borderRadius: 10, border: "2px solid rgba(255,255,255,0.18)", textAlign: "center", color: "white", ...TYPE.headline }}>
                          {pickupTime ? `Pickup ${pickupTime}` : `${fulfillment === "shipping" ? "Shipping" : "Pickup"}${shippingAddress ? `: ${shippingAddress}` : ""}`}
                        </div>
                      )}
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {items.map((item, index) => (
                          <div key={`${item.name}-${index}`} style={{ display: "flex", justifyContent: "space-between", gap: 12, color: "white", opacity: TEXT_OPACITY.secondary, ...TYPE.body }}>
                            <span>{item.quantity || 1}x {item.name || "Item"}</span>
                            <span>{formatCents(Number(item.unit_amount || 0) * Number(item.quantity || 1))}</span>
                          </div>
                        ))}
                      </div>
                      {orderNotes && (
                        <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.1)", color: "white", opacity: TEXT_OPACITY.secondary, whiteSpace: "pre-wrap", ...TYPE.body }}>
                          {orderNotes}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* What they need */}
                {details.length > 0 && (
                  <>
                    <SectionLabel>What they need</SectionLabel>
                    <div style={cardStyle}>
                      {heroDetail && (
                        <div style={{ padding: "16px 18px 15px", borderBottom: otherDetails.length ? rowBorder : "none" }}>
                          <div style={{ color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, marginBottom: 3, ...TYPE.footnote }}>{heroDetail.label}</div>
                          <div style={{ color: "white", fontSize: 22, lineHeight: 1.25, fontWeight: 700, letterSpacing: "-0.01em", overflowWrap: "anywhere" }}>{heroDetail.value}</div>
                        </div>
                      )}
                      {otherDetails.map((row, index) => (
                        <InfoRow
                          key={row.label}
                          label={row.label}
                          value={row.value}
                          href={/address/i.test(row.label) ? `https://maps.apple.com/?q=${encodeURIComponent(row.value)}` : undefined}
                          last={index === otherDetails.length - 1}
                          stacked={row.label === "Details"}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* In their words */}
                {lead.message && !onlineOrder && (
                  <>
                    <SectionLabel>In their words</SectionLabel>
                    <div style={{ ...cardStyle, padding: "16px 18px", color: "rgba(255,255,255,0.88)", whiteSpace: "pre-wrap", overflowWrap: "anywhere", ...TYPE.body }}>
                      “{lead.message.trim()}”
                    </div>
                  </>
                )}

                {/* Contact */}
                {(lead.phone || lead.email) && (
                  <>
                    <SectionLabel>Contact</SectionLabel>
                    <div style={cardStyle}>
                      {lead.phone && (
                        <InfoRow label="Phone" value={formatPhoneDisplay(lead.phone)} href={isSpam ? undefined : phoneHref ?? undefined} last={!lead.email} />
                      )}
                      {lead.email && (
                        <InfoRow label="Email" value={lead.email} href={isSpam ? undefined : emailHref ?? undefined} last />
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* Edit mode */}
            {mode === "edit" && (
              <>
                {intentLabel.hasTemperature && (
                  <div style={{ marginBottom: 18 }}>
                    <div style={editLabelStyle}>Temperature</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      {(["hot", "warm", "cold"] as const).map(t => (
                        <button key={t} onClick={() => setTemp(t)} style={{
                          flex: 1, padding: "11px 0", borderRadius: 12,
                          border: `1.5px solid ${temp === t ? TEMP_COLORS[t] : "rgba(255,255,255,0.1)"}`,
                          backgroundColor: temp === t ? `${TEMP_COLORS[t]}18` : "transparent",
                          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        }}>
                          <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: temp === t ? TEMP_COLORS[t] : "rgba(255,255,255,0.25)", flexShrink: 0 }}/>
                          <span style={{ ...TYPE.subhead, fontWeight: 700, color: temp === t ? TEMP_COLORS[t] : "rgba(255,255,255,0.45)" }}>
                            {t === "hot" ? "Hot" : t === "warm" ? "Warm" : "Cold"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {[
                  { label: "Name", val: name, set: setName, placeholder: "Full name", type: "text", auto: "name" },
                  { label: "Phone", val: phone, set: setPhone, placeholder: "Phone number", type: "tel", auto: "tel" },
                  { label: "Email", val: email, set: setEmail, placeholder: "Email address", type: "email", auto: "email" },
                ].map(f => (
                  <div key={f.label} style={{ marginBottom: 14 }}>
                    <div style={editLabelStyle}>{f.label}</div>
                    <input value={f.val} onChange={e => f.set(e.target.value)} placeholder={f.placeholder} type={f.type} autoComplete={f.auto}
                      style={editInputStyle}
                    />
                  </div>
                ))}

                <div style={{ marginBottom: 22 }}>
                  <div style={editLabelStyle}>Their message</div>
                  <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Add notes…" rows={4}
                    style={{ ...editInputStyle, resize: "none", lineHeight: 1.6, fontFamily: "inherit" }}
                  />
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => setMode("view")} style={{
                    flex: 1, padding: "15px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.1)",
                    backgroundColor: "transparent", color: "rgba(255,255,255,0.55)", fontSize: 15, fontWeight: 600, cursor: "pointer",
                  }}>Cancel</button>
                  <button onClick={handleSave} disabled={saving || !name.trim()} style={{
                    flex: 2, padding: "15px 0", borderRadius: 14, border: "none",
                    backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 15, fontWeight: 700,
                    cursor: saving ? "default" : "pointer", opacity: saving || !name.trim() ? 0.6 : 1,
                  }}>{saving ? "Saving…" : "Save changes"}</button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Pinned next step */}
        {hasFooter && (
          <div style={{
            position: "absolute", left: 0, right: 0, bottom: 0,
            padding: "18px 20px calc(env(safe-area-inset-bottom, 0px) + 14px)",
            background: `linear-gradient(to top, ${FOUND_BLACK} 72%, rgba(8,10,9,0))`,
          }}>
            <div style={{ maxWidth: 640, margin: "0 auto", display: "grid", gap: 4 }}>
              {primary && (
                <button type="button" onClick={primary.onClick} style={{
                  height: 54, borderRadius: 16, border: "none", backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK,
                  fontSize: 17, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}>
                  {primary.icon}{primary.label}
                </button>
              )}
              {secondary && (
                <button type="button" onClick={secondary.onClick} style={{
                  height: 46, borderRadius: 14, border: "none", backgroundColor: "transparent",
                  color: "rgba(255,255,255,0.72)", fontSize: 16, fontWeight: 600, cursor: "pointer",
                }}>
                  {secondary.label}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      {showContactSheet && (
        <LeadContactSheet
          lead={lead}
          industry={industry}
          companyName={companyName}
          defaultChannel={contactChannel}
          onClose={() => setShowContactSheet(false)}
        />
      )}
    </>
  )
}

function formatReceived(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return `Today, ${time}`
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`
  const sameYear = date.getFullYear() === today.getFullYear()
  return `${date.toLocaleDateString(undefined, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" })}, ${time}`
}

const rowBorder = "1px solid rgba(255,255,255,0.06)"

const cardStyle: React.CSSProperties = {
  backgroundColor: "#111513",
  borderRadius: 18,
  overflow: "hidden",
  marginBottom: 24,
}

const roundActionStyle: React.CSSProperties = {
  flex: 1, maxWidth: 96,
  display: "flex", flexDirection: "column", alignItems: "center", gap: 7,
  background: "none", border: "none", padding: 0, cursor: "pointer", textDecoration: "none",
  color: "rgba(255,255,255,0.82)", fontSize: 13, fontWeight: 600, fontFamily: "inherit",
}

const roundIconStyle: React.CSSProperties = {
  width: 56, height: 56, borderRadius: 28,
  backgroundColor: "#161A18",
  display: "flex", alignItems: "center", justifyContent: "center",
  color: SIGNAL_GREEN,
}

const editLabelStyle: React.CSSProperties = {
  ...TYPE.footnote,
  color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`,
  marginBottom: 6,
}

const editInputStyle: React.CSSProperties = {
  width: "100%", padding: "13px 16px", borderRadius: 14,
  backgroundColor: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
  color: "white", fontSize: 16, outline: "none", boxSizing: "border-box",
}

function iconButtonStyle(color: string): React.CSSProperties {
  return { width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color, cursor: "pointer", padding: 0 }
}

function menuItemStyle(color = "white"): React.CSSProperties {
  return {
    display: "block", width: "100%", textAlign: "left", padding: "14px 16px",
    background: "none", border: "none", borderBottom: "1px solid rgba(255,255,255,0.08)",
    color, fontSize: 16, fontWeight: 500, cursor: "pointer", fontFamily: "inherit",
  }
}

function statusPillStyle(color: string): React.CSSProperties {
  return {
    display: "inline-flex", alignItems: "center", gap: 6,
    padding: "4px 10px", borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.07)", color,
    fontSize: 13, fontWeight: 600,
  }
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ ...TYPE.footnote, fontWeight: 600, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, margin: "0 0 8px 4px" }}>
      {children}
    </div>
  )
}

function InfoRow({ label, value, href, last, stacked }: { label: string; value: string; href?: string; last?: boolean; stacked?: boolean }) {
  const valueStyle: React.CSSProperties = {
    ...TYPE.body,
    color: href ? SIGNAL_GREEN : "white",
    fontWeight: 500,
    textAlign: stacked ? "left" : "right",
    overflowWrap: "anywhere",
    textDecoration: "none",
    whiteSpace: stacked ? "pre-wrap" : undefined,
  }
  return (
    <div style={{
      display: "flex", flexDirection: stacked ? "column" : "row",
      justifyContent: "space-between", alignItems: stacked ? "stretch" : "baseline",
      gap: stacked ? 4 : 16, padding: "14px 18px", borderBottom: last ? "none" : rowBorder,
    }}>
      <span style={{ ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, flexShrink: 0 }}>{label}</span>
      {href ? (
        <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" style={valueStyle}>{value}</a>
      ) : (
        <span style={valueStyle}>{value}</span>
      )}
    </div>
  )
}

function EstimateGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15h6"/></svg>
  )
}

function CheckGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
  )
}
