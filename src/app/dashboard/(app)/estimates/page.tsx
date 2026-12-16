"use client"

import { formatPhoneDisplay } from "@/lib/formatPhone"
import React, { Suspense, useState, useEffect, useLayoutEffect, useRef } from "react"
import { forgetTabCache, loadTabJson, readTabCache, writeTabCache } from "@/lib/dashboard/tabDataCache"
import { useRouter, useSearchParams } from "next/navigation"
import { TYPE, TEXT_OPACITY, GREEN as SIGNAL_GREEN, BLACK as FOUND_BLACK } from "@/lib/dashboard/typography"
import PaymentSetupButton from "@/components/dashboard/PaymentSetupButton"
import PlacesInput from "@/components/dashboard/PlacesInput"
import DashboardLaunchLoader from "@/components/dashboard/DashboardLaunchLoader"
import { getPublicSiteOrigin } from "@/lib/siteUrl"
import { normalizeAddressText } from "@/lib/addressNormalization"
import { TabPageHeader } from "@/components/dashboard/InnerPageBar"
import { useFoundConfirm } from "@/components/dashboard/FoundConfirm"

// ── Types ────────────────────────────────────────────────────────────────────

type LineItem = {
  id?: string
  description: string
  detail?: string | null
  quantity: number
  unit: string
  unit_price: number
  category: string
  ai_generated?: boolean
}

type RateSheetItem = {
  description: string
  detail?: string
  unit: string
  unit_price: number
  category: string
}

type Estimate = {
  id: string
  client_name: string
  client_first_name: string | null
  client_last_name: string | null
  client_company: string | null
  client_phone: string | null
  client_email: string | null
  title: string | null
  property_address: string | null
  status: "draft" | "sent" | "viewed" | "accepted" | "declined" | "expired"
  subtotal: number
  tax_rate: number
  tax_amount: number
  total: number
  deposit_pct: number
  deposit_amount: number | null
  deposit_paid_at: string | null
  payment_status: "unpaid" | "deposit_paid" | "paid" | null
  accepted_payment_choice: "pay_now" | "pay_later" | null
  accepted_pay_later_at: string | null
  payment_link_sent_at: string | null
  paid_at: string | null
  receipt_sent_at: string | null
  stripe_payment_intent_id: string | null
  estimate_number?: number | null
  valid_until?: string | null
  sent_at: string | null
  email_sent_at: string | null
  viewed_at: string | null
  accepted_at: string | null
  created_at: string
  updated_at?: string | null
  estimate_line_items?: LineItem[]
  job_id?: string | null
  scope?: string | null
  measurements?: string | null
  show_photos?: boolean | null
}

type JobAlbum = {
  id: string
  name: string
  slug: string
  album_type?: string | null
  customer_name?: string | null
}

type EstimateFilter = "open" | "needs_payment" | "paid" | "all"

// ── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  draft:    "rgba(255,255,255,0.48)",
  sent:     "#0A84FF",
  viewed:   "#FFD60A",
  accepted: "#30D158",
  declined: "#FF453A",
  expired:  "rgba(255,255,255,0.2)",
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft", sent: "Sent", viewed: "Viewed",
  accepted: "Accepted", declined: "Declined", expired: "Expired",
}


function BackBar({ title, subtitle, onBack }: { title: string; subtitle?: string | null; onBack: () => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "44px minmax(0, 1fr) 44px", alignItems: "center", gap: 4 }}>
      <button type="button" onClick={onBack} aria-label="Back" style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: SIGNAL_GREEN, cursor: "pointer", padding: 0, marginLeft: -10 }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
      </button>
      <div style={{ textAlign: "center", minWidth: 0 }}>
        <h2 style={{ margin: 0, color: "white", fontSize: 17, lineHeight: 1.2, fontWeight: 750, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</h2>
        {subtitle && <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{subtitle}</div>}
      </div>
      <span aria-hidden="true" />
    </div>
  )
}

const PAYMENT_PENDING = "#FFB340"
const PAYMENT_SENT = "#64A8FF"

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n)
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const d = Math.floor(diff / 86400000)
  if (d === 0) return "Today"
  if (d === 1) return "Yesterday"
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

function isIncompleteDraft(est: Estimate) {
  return est.status === "draft" && (est.total <= 0 || !(est.estimate_line_items?.length))
}

function paidAmount(est: Estimate) {
  if (est.payment_status === "paid" || est.paid_at) return est.total
  if (est.payment_status === "deposit_paid" || est.deposit_paid_at) return Math.min(est.deposit_amount ?? 0, est.total)
  return 0
}

function balanceDue(est: Estimate) {
  return Math.max(est.total - paidAmount(est), 0)
}

function isPaidEstimate(est: Estimate) {
  return est.payment_status === "paid" || Boolean(est.paid_at) || (est.status === "accepted" && est.total > 0 && balanceDue(est) <= 0)
}

function needsPayment(est: Estimate) {
  return est.status === "accepted" && !isPaidEstimate(est) && balanceDue(est) > 0
}

function isOpenEstimate(est: Estimate) {
  return est.status === "draft" || est.status === "sent" || est.status === "viewed"
}

function estimateListPriority(est: Estimate) {
  if (needsPayment(est)) return 0
  if (isOpenEstimate(est)) return 1
  if (isPaidEstimate(est)) return 2
  if (est.status === "declined" || est.status === "expired") return 3
  return 4
}
const inputStyle: React.CSSProperties = {
  width: "100%", padding: "13px 16px", borderRadius: 14,
  backgroundColor: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.1)",
  color: "white", fontSize: 15, outline: "none", boxSizing: "border-box",
}

const labelStyle: React.CSSProperties = {
  fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.6)",
  marginBottom: 6, display: "block",
}

const UNIT_OPTIONS = [
  { value: "", label: "No unit" },
  { value: "each", label: "Each" },
  { value: "hr", label: "Hour" },
  { value: "day", label: "Day" },
  { value: "sq ft", label: "Sq ft" },
  { value: "linear ft", label: "Linear ft" },
  { value: "ft", label: "Foot" },
  { value: "yd", label: "Yard" },
  { value: "room", label: "Room" },
  { value: "item", label: "Item" },
  { value: "trip", label: "Trip" },
]

function taxInputFromRate(rate: number) {
  if (!rate) return ""
  return String(Number((rate * 100).toFixed(3))).replace(/\.0+$/, "")
}

function taxRateFromInput(value: string) {
  const cleaned = value.replace(/%/g, "").trim()
  if (!cleaned) return 0
  const numeric = Number(cleaned)
  if (!Number.isFinite(numeric) || numeric < 0) return 0
  return numeric / 100
}

function estimateDisplayStatus(est: Estimate) {
  if (isPaidEstimate(est)) {
    return { label: "Paid", color: SIGNAL_GREEN, detail: "Paid in full" }
  }
  if (needsPayment(est)) {
    if (paidAmount(est) > 0) {
      return { label: "Balance due", color: PAYMENT_PENDING, detail: `Paid ${fmt(paidAmount(est))} - Balance ${fmt(balanceDue(est))}` }
    }
    if (est.payment_link_sent_at) {
      return { label: "Request sent", color: PAYMENT_SENT, detail: `Payment request sent - ${fmt(balanceDue(est))} due` }
    }
    return { label: "Ready to collect", color: PAYMENT_PENDING, detail: `Ready to collect ${fmt(balanceDue(est))}` }
  }
  return {
    label: STATUS_LABELS[est.status] ?? est.status,
    color: STATUS_COLORS[est.status] ?? STATUS_COLORS.draft,
    detail: null,
  }
}
// ── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status, label, color }: { status: string; label?: string; color?: string }) {
  const badgeColor = color ?? STATUS_COLORS[status] ?? STATUS_COLORS.draft
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 10px", borderRadius: 100,
      backgroundColor: `${badgeColor}18`,
      border: `1px solid ${badgeColor}44`,
    }}>
      <div style={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: badgeColor, flexShrink: 0 }} />
      <span style={{ fontSize: 12, fontWeight: 700, color: badgeColor }}>{label ?? STATUS_LABELS[status] ?? status}</span>
    </div>
  )
}

// ── Shareable Link ────────────────────────────────────────────────────────────

function shareUrl(estimateId: string, slug: string, customDomain: string | null) {
  return `${getPublicSiteOrigin(slug, customDomain)}/q/${estimateId}`
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function EstimatesPage() {
  return (
    <Suspense fallback={null}>
      <EstimatesPageInner />
    </Suspense>
  )
}

function EstimatesPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [estimates, setEstimates] = useState<Estimate[]>([])
  const [rateSheet, setRateSheet] = useState<RateSheetItem[]>([])
  const [companySlug, setCompanySlug] = useState("")
  const [companyCustomDomain, setCompanyCustomDomain] = useState<string | null>(null)
  const [companyName, setCompanyName] = useState("")
  const [companyStripeReady, setCompanyStripeReady] = useState(false)
  const [defaultTaxRate, setDefaultTaxRate] = useState(0)
  const [leads, setLeads] = useState<LeadSuggestion[]>([])
  const [locationBias, setLocationBias] = useState("")
  const [jobs, setJobs] = useState<JobAlbum[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<EstimateFilter>("all")
  const [showBuilder, setShowBuilder] = useState(false)
  const [builderLead, setBuilderLead] = useState<LeadSuggestion | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // A brand-new estimate saved with Review & send opens straight on the review page.
  const [openInReview, setOpenInReview] = useState(false)
  const [showRateSheet, setShowRateSheet] = useState(false)

  function refreshEstimates() {
    fetch("/api/estimates", { cache: "no-store" }).then(r => r.json()).then(ed => {
      if (ed.estimates) setEstimates(ed.estimates)
    }).catch(() => {})
  }

  function closeSelectedEstimate() {
    const returnJobId = searchParams.get("fromJob")
    setSelectedId(null)
    setOpenInReview(false)
    refreshEstimates()
    if (returnJobId) {
      router.replace(`/photos?album=${encodeURIComponent(returnJobId)}`)
    } else {
      router.replace("/estimates")
    }
  }

  const deepLinksHandled = useRef(false)
  // Lists last filled in from loaded data, and whether a load succeeded.
  // A refresh never replaces a list the owner has changed since.
  const applied = useRef<{ estimates: Estimate[] | null; jobs: JobAlbum[] | null; rateSheet: RateSheetItem[] | null }>({ estimates: null, jobs: null, rateSheet: null })
  const loadedOk = useRef(false)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function applyLoaded(ed: any, rd: any, sd: any, ld: any, jd: any, fresh: boolean) {
    const nextEstimates: Estimate[] = ed.estimates ?? []
    // Decided here, not inside the state functions, which React may run late or twice.
    const keep = loadedOk.current
    const expectedEstimates = applied.current.estimates
    applied.current.estimates = nextEstimates
    setEstimates(prev => (keep && prev !== expectedEstimates ? prev : nextEstimates))
    if (jd) {
      const nextJobs = ((jd.albums ?? []) as JobAlbum[]).filter(a => a.album_type === "job")
      const expectedJobs = applied.current.jobs
      applied.current.jobs = nextJobs
      setJobs(prev => (keep && prev !== expectedJobs ? prev : nextJobs))
    }
    if (rd) {
      const nextRates: RateSheetItem[] = rd.items ?? []
      const expectedRates = applied.current.rateSheet
      applied.current.rateSheet = nextRates
      setRateSheet(prev => (keep && prev !== expectedRates ? prev : nextRates))
    }
    loadedOk.current = true
    setCompanySlug(sd.slug ?? sd.name?.toLowerCase().replace(/\s+/g, "-") ?? "")
    setCompanyCustomDomain(sd.customDomain ?? null)
    setCompanyName(sd.name ?? "")
    setCompanyStripeReady(Boolean(sd.stripe_connect_ready))
    setDefaultTaxRate(Number(sd.default_tax_rate ?? 0))
    setLocationBias([sd.city, sd.state].filter(Boolean).join(", "))
    const mappedLeads: LeadSuggestion[] = (ld.leads ?? []).map((l: LeadSuggestion) => ({ id: l.id, name: l.name || "Unknown", phone: l.phone, email: l.email, message: l.message ?? null, partial_answers: l.partial_answers ?? null, service: l.service ?? null, status: l.status ?? null, created_at: l.created_at ?? null }))
    setLeads(mappedLeads)
    if (!deepLinksHandled.current) {
      // A link to one estimate or lead is resolved once its target is found,
      // or once fresh data shows it really isn't there.
      const params = new URLSearchParams(window.location.search)
      const deepLinkedEstimate = params.get("estimate")
      const fromLead = params.get("fromLead")
      const estimateFound = Boolean(deepLinkedEstimate && nextEstimates.some(e => e.id === deepLinkedEstimate))
      const leadMatch = fromLead ? mappedLeads.find(l => l.id === fromLead) : undefined
      const resolved = fresh || ((!deepLinkedEstimate || estimateFound) && (!fromLead || Boolean(leadMatch)))
      if (resolved) {
        deepLinksHandled.current = true
        if (estimateFound && deepLinkedEstimate) setSelectedId(deepLinkedEstimate)
        if (leadMatch) {
          setBuilderLead(leadMatch)
          setShowBuilder(true)
          window.history.replaceState(null, "", "/estimates")
        }
      }
    }
    setLoading(false)
  }

  // Remembered data shows before the first paint; a fresh copy follows.
  useLayoutEffect(() => {
    const cached = ["/api/estimates", "/api/rate-sheet", "/api/company-slug", "/api/leads", "/api/albums"].map(url => readTabCache(url))
    if (cached.every(Boolean)) {
      const [ed, rd, sd, ld, jd] = cached
      applyLoaded(ed, rd, sd, ld, jd, false)
    }
  }, [])

  useEffect(() => {
    Promise.all([
      loadTabJson("/api/estimates"),
      loadTabJson("/api/rate-sheet").catch(() => null),
      loadTabJson("/api/company-slug").catch(() => ({})),
      loadTabJson("/api/leads").catch(() => ({ leads: [] })),
      loadTabJson("/api/albums").catch(() => null),
    ]).then(([ed, rd, sd, ld, jd]) => applyLoaded(ed, rd, sd, ld, jd, true)).catch(() => setLoading(false))
  }, [])

  // Keep remembered data in step with changes made on this page.
  useEffect(() => {
    if (!loading && loadedOk.current) writeTabCache("/api/estimates", { estimates })
  }, [estimates, loading])
  useEffect(() => {
    if (!loading && loadedOk.current && applied.current.rateSheet) writeTabCache("/api/rate-sheet", { items: rateSheet })
  }, [rateSheet, loading])

  // Re-fetch when tab becomes visible (e.g. user accepted in another tab)
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") refreshEstimates()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const selected = estimates.find(e => e.id === selectedId) ?? null
  const [taxInput, setTaxInput] = useState(taxInputFromRate(defaultTaxRate))

  const filtered = filter === "all"
    ? estimates
    : filter === "open"
      ? estimates.filter(isOpenEstimate)
      : filter === "needs_payment"
        ? estimates.filter(needsPayment)
        : estimates.filter(isPaidEstimate)

  const displayEstimates = [...filtered].sort((a, b) => {
    const priority = estimateListPriority(a) - estimateListPriority(b)
    if (priority !== 0) return priority
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  const counts = {
    open: estimates.filter(isOpenEstimate).length,
    needsPayment: estimates.filter(needsPayment).length,
    paid: estimates.filter(isPaidEstimate).length,
    won: estimates.filter((e) => e.status === "accepted").length,
  }
  async function handleCreate(data: Partial<Estimate> & { line_items: LineItem[]; tax_rate: number }, next: "view" | "review") {
    const res = await fetch("/api/estimates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok || !json.estimate) throw new Error(json.error || "Could not save")
    // A job that already has an estimate returns that one unchanged; open it as it is.
    const created: Estimate = json.reused ? json.estimate : { ...json.estimate, estimate_line_items: data.line_items }
    setEstimates(prev => [created, ...prev.filter(e => e.id !== created.id)])
    setShowBuilder(false)
    setBuilderLead(null)
    setOpenInReview(next === "review" && !json.reused && data.line_items.length > 0)
    setSelectedId(created.id)
  }

  async function handleUpdate(id: string, patch: Record<string, unknown>) {
    const res = await fetch(`/api/estimates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json.error || "Could not save")
    if (json.estimate) {
      setEstimates(prev => prev.map(e => e.id === id ? { ...e, ...json.estimate } : e))
      if (selectedId === id) setSelectedId(id)
    }
    return (json.estimate ?? null) as Estimate | null
  }

  async function handleDelete(id: string) {
    await fetch(`/api/estimates/${id}`, { method: "DELETE" })
    setEstimates(prev => prev.filter(e => e.id !== id))
    setSelectedId(null)
  }

  async function handleSend(estimate: Estimate, method: "email" | "sms" | "link" | "payment_link"): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch(`/api/estimates/${estimate.id}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method }),
    })
    if (res.ok) {
      const now = new Date().toISOString()
      setEstimates(prev => prev.map(e =>
        e.id === estimate.id ? method === "payment_link" ? {
          ...e,
          payment_link_sent_at: now,
          updated_at: now,
        } : {
          ...e,
          status: "sent" as const,
          sent_at: now,
          email_sent_at: method === "email" ? now : e.email_sent_at,
        } : e
      ))
      return { ok: true }
    }
    const body = await res.json().catch(() => ({}))
    return { ok: false, error: body.error ?? "Something went wrong" }
  }

  return (
    <main style={{ padding: "0 24px 120px" }}>

      {/* One glass bar (approved Dec 12): title, Services, add; filters lock under it. */}
      <TabPageHeader
        bleed={24}
        title="Estimates"
        actions={<>
          <button onClick={() => setShowRateSheet(true)} title="My Services" style={{
            height: 34, padding: "0 12px", borderRadius: 100,
            backgroundColor: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.12)",
            cursor: "pointer", display: "flex", alignItems: "center",
            color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: 700,
          }}>
            Services
          </button>
          <button onClick={() => { setBuilderLead(null); setShowBuilder(true) }} aria-label="New estimate" style={{
            width: 38, height: 38, borderRadius: "50%",
            backgroundColor: SIGNAL_GREEN, border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={FOUND_BLACK} strokeWidth="3" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        </>}
      >
        {estimates.length > 0 ? (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 2 }}>
          {([
            { key: "open" as const, label: "Open", count: counts.open, color: "rgba(255,255,255,0.62)" },
            { key: "needs_payment" as const, label: "Needs payment", count: counts.needsPayment, color: PAYMENT_PENDING },
            { key: "paid" as const, label: "Paid", count: counts.paid, color: SIGNAL_GREEN },
            { key: "all" as const, label: "All", count: estimates.length, color: "rgba(255,255,255,0.62)" },
          ]).map(f => {
            if (f.key !== "all" && f.count === 0) return null
            const active = filter === f.key
            return (
              <button key={f.key} onClick={() => setFilter(f.key)} style={{
                flexShrink: 0, display: "flex", alignItems: "center", gap: 6,
                padding: "7px 14px", borderRadius: 100,
                border: `1px solid ${active ? f.color : "rgba(255,255,255,0.1)"}`,
                backgroundColor: active ? `${f.color}1A` : "transparent",
                color: active ? f.color : "rgba(255,255,255,0.35)",
                fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}>
                {f.label}
                <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.7 }}>{f.count}</span>
              </button>
            )
          })}
        </div>
        ) : null}
      </TabPageHeader>
      <div style={{ height: 20 }} />

      {/* List */}
      {loading ? (
        <DashboardLaunchLoader compact />
      ) : filtered.length === 0 ? (
        <div style={{ paddingTop: 80, textAlign: "center" }}>
          <div style={{
            width: 64, height: 64, borderRadius: 20,
            border: "1px solid rgba(255,255,255,0.06)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 20px",
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
          </div>
          <p style={{ margin: "0 0 8px", fontSize: "1.375rem", fontWeight: 300, color: "white", letterSpacing: "-0.02em" }}>
            {filter === "all" ? "Your first estimate is ready to build." : filter === "needs_payment" ? "Nobody needs payment right now." : `No ${filter.replace("_", " ")} estimates.`}
          </p>
          <p style={{ margin: "0 0 28px", ...TYPE.subhead, fontWeight: 400, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})`, lineHeight: 1.7 }}>
            {filter === "all" ? "Tap + to create your first professional quote." : ""}
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {displayEstimates.map(est => (
            <EstimateCard
              key={est.id}
              estimate={est}
              companyStripeReady={companyStripeReady}
              activeFilter={filter}
              onClick={() => { setOpenInReview(false); setSelectedId(est.id) }}
            />
          ))}
        </div>
      )}

      {/* Builder sheet */}
      {showBuilder && (
        <BuilderSheet
          rateSheet={rateSheet}
          leads={leads}
          pastEstimates={estimates}
          initialLead={builderLead}
          defaultTaxRate={defaultTaxRate}
          locationBias={locationBias}
          jobs={jobs}
          onJobCreated={(job) => { setJobs(prev => [job, ...prev]); forgetTabCache("/api/albums") }}
          onSave={handleCreate}
          onSaveToServices={(item) => {
            const next = [...rateSheet, item]
            setRateSheet(next)
            fetch("/api/rate-sheet", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: next }) }).catch(() => {})
          }}
          onSaveDefaultTax={(rate) => {
            setDefaultTaxRate(rate)
            const remembered = readTabCache<Record<string, unknown>>("/api/company-slug")
            if (remembered) writeTabCache("/api/company-slug", { ...remembered, default_tax_rate: rate })
            fetch("/api/company-slug", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ default_tax_rate: rate }) }).catch(() => {})
          }}
          onClose={() => { setShowBuilder(false); setBuilderLead(null) }}
        />
      )}

      {/* Detail sheet */}
      {selected && (
        <DetailSheet
          estimate={selected}
          companySlug={companySlug}
          companyCustomDomain={companyCustomDomain}
          companyName={companyName}
          companyStripeReady={companyStripeReady}
          locationBias={locationBias}
          rateSheet={rateSheet}
          jobs={jobs}
          returnToJob={Boolean(searchParams.get("fromJob"))}
          initialMode={openInReview ? "send_options" : "view"}
          onJobCreated={(job) => { setJobs(prev => [job, ...prev]); forgetTabCache("/api/albums") }}
          onClose={closeSelectedEstimate}
          onUpdate={(patch) => handleUpdate(selected.id, patch)}
          onSend={(method) => handleSend(selected, method)}
          onDelete={() => handleDelete(selected.id)}
          onSync={(fresh) => setEstimates(prev => prev.map(e => e.id === fresh.id ? { ...e, ...fresh } : e))}
        />
      )}

      {/* Rate sheet manager */}
      {showRateSheet && (
        <RateSheetManager
          items={rateSheet}
          onChange={setRateSheet}
          onClose={() => setShowRateSheet(false)}
        />
      )}

    </main>
  )
}

// ── Estimate Card ─────────────────────────────────────────────────────────────

function EstimateCard({ estimate, companyStripeReady, activeFilter, onClick }: { estimate: Estimate; companyStripeReady: boolean; activeFilter: EstimateFilter; onClick: () => void }) {
  const incompleteDraft = isIncompleteDraft(estimate)
  const normalizedAddress = normalizeAddressText(estimate.property_address)
  const hasAddress = Boolean(normalizedAddress)
  const showMissingAddress = !hasAddress && estimate.status !== "accepted"
  const sublineText = hasAddress ? normalizedAddress : estimate.status === "draft" ? "Job address missing" : "Address not added"
  const paid = paidAmount(estimate)
  const balance = balanceDue(estimate)
  // Job-linked estimates lead with the job's own title (matching how the
  // Jobs list itself reads) - client name moves into the subline alongside
  // the address instead of doubling up as the headline.
  const hasTitle = Boolean(estimate.title?.trim())
  const primaryText = hasTitle ? estimate.title! : estimate.client_name
  const contextLine = hasTitle ? [estimate.client_name, hasAddress ? normalizedAddress : null].filter(Boolean).join(" - ") : sublineText

  return (
    <button
      onClick={onClick}
      style={{
        width: "100%",
        padding: "16px 0",
        border: "none",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        backgroundColor: "transparent",
        cursor: "pointer",
        display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto 12px", alignItems: "center", gap: 12,
        textAlign: "left",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, marginBottom: 5 }}>
          <span style={{ color: "white", ...TYPE.headline, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {primaryText}
          </span>
        </div>
        <div style={{ display: "flex", gap: 7, alignItems: "center", minWidth: 0 }}>
          {(hasTitle || hasAddress || showMissingAddress) && (
            <>
              <span style={{ color: hasAddress || hasTitle ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.28)", ...TYPE.footnote, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 210, textTransform: "none" }}>
                {contextLine}
              </span>
              <span style={{ color: "rgba(255,255,255,0.14)", fontSize: 10 }}>-</span>
            </>
          )}
          <span style={{ color: "rgba(255,255,255,0.30)", ...TYPE.footnote, textTransform: "none", whiteSpace: "nowrap" }}>
            {timeAgo(estimate.created_at)}
          </span>
        </div>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div style={{ color: incompleteDraft ? SIGNAL_GREEN : "white", fontSize: incompleteDraft ? 15 : 17, fontWeight: 760, letterSpacing: 0 }}>
          {incompleteDraft ? "Finish" : fmt(estimate.total)}
        </div>
        {isPaidEstimate(estimate) && (
          <div style={{ color: SIGNAL_GREEN, fontSize: 11, fontWeight: 720, marginTop: 4, whiteSpace: "nowrap" }}>Paid in full</div>
        )}
        {needsPayment(estimate) && paid > 0 && (
          <div style={{ marginTop: 4, whiteSpace: "nowrap", fontSize: 11, fontWeight: 720 }}>
            <span style={{ color: SIGNAL_GREEN }}>Paid {fmt(paid)}</span>
            <span style={{ color: "rgba(255,255,255,0.28)" }}> - </span>
            <span style={{ color: PAYMENT_PENDING }}>Balance {fmt(balance)}</span>
          </div>
        )}
        {needsPayment(estimate) && paid <= 0 && (
          <div style={{ color: estimate.payment_link_sent_at ? PAYMENT_SENT : PAYMENT_PENDING, fontSize: 11, fontWeight: 720, marginTop: 4, whiteSpace: "nowrap" }}>
            {estimate.payment_link_sent_at ? `Payment request sent - ${fmt(balance)} due` : companyStripeReady ? `Ready to collect ${fmt(balance)}` : `${fmt(balance)} due`}
          </div>
        )}
      </div>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </button>
  )
}

type LeadSuggestion = { id: string; name: string; phone: string | null; email: string | null; message?: string | null; partial_answers?: Record<string, unknown> | null; service?: string | null; status?: string | null; created_at?: string | null }

type CustomerDraft = { first: string; last: string; company: string; phone: string; email: string; address: string }

const EMPTY_CUSTOMER: CustomerDraft = { first: "", last: "", company: "", phone: "", email: "", address: "" }

function customerName(c: CustomerDraft | null) {
  return c ? [c.first.trim(), c.last.trim()].filter(Boolean).join(" ") : ""
}

function splitName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") }
}

function leadAnswer(lead: LeadSuggestion, keys: string[]) {
  const answers = lead.partial_answers ?? {}
  const found = keys.map(key => answers[key]).find(value => typeof value === "string" && value.trim())
  return typeof found === "string" ? found.trim() : ""
}

function leadAddress(lead: LeadSuggestion) {
  return normalizeAddressText(leadAnswer(lead, ["job_address", "property_address", "address", "service_address", "event_address", "location"]))
}

function leadProject(lead: LeadSuggestion) {
  return leadAnswer(lead, ["project_type", "job_name", "job_title", "project_name", "service"]) || (lead.service ?? "").trim()
}

function whenLabel(iso?: string | null) {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const today = new Date()
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((startOf(today) - startOf(d)) / 86400000)
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function PageTop({ left, title, right }: { left: React.ReactNode; title: string; right?: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "72px minmax(0, 1fr) 72px", alignItems: "center", marginBottom: 6 }}>
      <div style={{ justifySelf: "start" }}>{left}</div>
      <h2 style={{ margin: 0, color: "white", fontSize: 17, fontWeight: 750, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</h2>
      <div style={{ justifySelf: "end" }}>{right}</div>
    </div>
  )
}

const topTextButton = (enabled = true): React.CSSProperties => ({ height: 44, background: "none", border: "none", color: SIGNAL_GREEN, opacity: enabled ? 1 : 0.35, fontSize: 17, fontWeight: 600, cursor: enabled ? "pointer" : "default", padding: 0 })

function BackArrowButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Back" style={{ width: 44, height: 44, display: "flex", alignItems: "center", background: "none", border: "none", color: SIGNAL_GREEN, cursor: "pointer", padding: 0, marginLeft: -10 }}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
    </button>
  )
}

const fullPageStyle = (zIndex: number): React.CSSProperties => ({
  position: "fixed", inset: 0, zIndex, backgroundColor: FOUND_BLACK, color: "white",
  overflowY: "auto", overscrollBehavior: "contain",
  padding: "calc(env(safe-area-inset-top, 0px) + 6px) 22px calc(env(safe-area-inset-bottom, 0px) + 130px)",
  boxSizing: "border-box",
} as React.CSSProperties)

const sectionLabelStyle: React.CSSProperties = { color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600, padding: "22px 4px 8px" }

function Avatar({ name, quiet }: { name: string; quiet?: boolean }) {
  return (
    <span style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: quiet ? "rgba(255,255,255,0.07)" : "#22302A", color: quiet ? "rgba(255,255,255,0.45)" : SIGNAL_GREEN, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, flexShrink: 0 }}>
      {name ? initialsOf(name) : "?"}
    </span>
  )
}

function RowText({ title, sub, titleColor }: { title: string; sub?: string; titleColor?: string }) {
  return (
    <span style={{ flex: 1, minWidth: 0 }}>
      <span style={{ display: "block", color: titleColor ?? "white", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
      {sub && <span style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>}
    </span>
  )
}

// A new estimate opens as the estimate itself (same layout as a saved one).
// Customer, job and each line of work have their own full pages (no slide-ups).
function lineKey(description: string, unitPrice: number) {
  return `${description.trim().toLowerCase()}|${Number(unitPrice) || 0}`
}

function titleCaseWord(value: string) {
  const v = value.trim()
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : ""
}

function stepTopBar(left: React.ReactNode, right: React.ReactNode) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 44, marginBottom: 10 }}>
      <span>{left}</span>
      <span>{right}</span>
    </div>
  )
}

const circleButtonStyle: React.CSSProperties = { width: 40, height: 40, borderRadius: 20, border: "none", backgroundColor: "rgba(255,255,255,0.09)", color: "white", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0 }

function CircleBack({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="Back" onClick={onClick} style={circleButtonStyle}>
      <svg width="11" height="18" viewBox="0 0 11 18" fill="none" aria-hidden="true"><path d="M9 2L2 9L9 16" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  )
}

function CircleClose({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="Close" onClick={onClick} style={circleButtonStyle}>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 2L12 12M12 2L2 12" stroke="white" strokeWidth="2.2" strokeLinecap="round" /></svg>
    </button>
  )
}

const stepPageStyle = (zIndex: number): React.CSSProperties => ({
  position: "fixed", inset: 0, zIndex, backgroundColor: FOUND_BLACK, overflowY: "auto", overscrollBehavior: "contain",
  padding: "calc(env(safe-area-inset-top, 0px) + 6px) 22px calc(env(safe-area-inset-bottom, 0px) + 150px)",
})

function StepFooter({ left, amount, children }: { left: string; amount: string; children: React.ReactNode }) {
  return (
    <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, padding: "30px 22px calc(env(safe-area-inset-bottom, 0px) + 18px)", background: `linear-gradient(180deg, rgba(8,10,9,0), ${FOUND_BLACK} 26px)` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
        <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 14 }}>{left}</span>
        <span style={{ color: "white", fontSize: 19, fontWeight: 800 }}>{amount}</span>
      </div>
      {children}
    </div>
  )
}

const bigButtonStyle = (enabled: boolean): React.CSSProperties => ({ width: "100%", minHeight: 56, borderRadius: 999, border: "none", backgroundColor: enabled ? SIGNAL_GREEN : "rgba(255,255,255,0.1)", color: enabled ? FOUND_BLACK : "rgba(255,255,255,0.35)", fontSize: 17, fontWeight: 800, cursor: enabled ? "pointer" : "default" })

function SwipeRow({ onTap, onDelete, children, first }: { onTap: () => void; onDelete: () => void; children: React.ReactNode; first: boolean }) {
  const OPEN = -84
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ x: number; y: number; base: number; moved: boolean; horizontal: boolean | null } | null>(null)

  function down(e: React.PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY, base: offset, moved: false, horizontal: null }
  }
  function move(e: React.PointerEvent) {
    const s = start.current
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (s.horizontal === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      s.horizontal = Math.abs(dx) > Math.abs(dy)
      if (s.horizontal) { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); setDragging(true) }
    }
    if (!s.horizontal) return
    s.moved = true
    setOffset(Math.max(OPEN - 30, Math.min(0, s.base + dx)))
  }
  function up() {
    const s = start.current
    start.current = null
    setDragging(false)
    if (!s) return
    if (s.moved) { setOffset(prev => (prev < OPEN / 2 ? OPEN : 0)); return }
    if (s.horizontal) return
    if (offset !== 0) { setOffset(0); return }
    onTap()
  }

  return (
    <div style={{ position: "relative", overflow: "hidden", borderTop: first ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
      <button type="button" onClick={onDelete} aria-label="Delete" tabIndex={offset === 0 ? -1 : 0} style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: -OPEN, border: "none", backgroundColor: "#FF453A", color: "white", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>Delete</button>
      <div
        role="button"
        tabIndex={0}
        onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap() } }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => { start.current = null; setDragging(false); setOffset(prev => (prev < OPEN / 2 ? OPEN : 0)) }}
        style={{ ...rowButtonStyle, backgroundColor: "#141816", transform: `translateX(${offset}px)`, transition: dragging ? "none" : "transform 0.22s ease", touchAction: "pan-y", userSelect: "none" }}
      >
        {children}
      </div>
    </div>
  )
}

function BuilderSheet({ rateSheet, leads, pastEstimates, initialLead, defaultTaxRate, locationBias, jobs, onJobCreated, onSave, onSaveDefaultTax, onSaveToServices, onClose }: {
  rateSheet: RateSheetItem[]
  leads: LeadSuggestion[]
  pastEstimates: Estimate[]
  initialLead?: LeadSuggestion | null
  defaultTaxRate: number
  locationBias?: string
  jobs: JobAlbum[]
  onJobCreated: (job: JobAlbum) => void
  onSave: (data: Partial<Estimate> & { line_items: LineItem[]; tax_rate: number }, next: "view" | "review") => Promise<void>
  onSaveDefaultTax: (rate: number) => void
  onSaveToServices: (item: RateSheetItem) => void
  onClose: () => void
}) {
  const [step, setStep] = useState<"who" | "work" | "summary">(initialLead ? "work" : "who")
  const [workReturnsToSummary, setWorkReturnsToSummary] = useState(false)
  const [customer, setCustomer] = useState<CustomerDraft | null>(null)
  const [title, setTitle] = useState("")
  const [lineItems, setLineItems] = useState<LineItem[]>([])
  const [taxRate, setTaxRate] = useState(defaultTaxRate)
  const [taxInput, setTaxInput] = useState(taxInputFromRate(defaultTaxRate))
  const [taxSaved, setTaxSaved] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [creatingJob, setCreatingJob] = useState(false)
  const [scope, setScope] = useState("")
  const [measurements, setMeasurements] = useState("")
  const [showPhotos, setShowPhotos] = useState(true)
  const [storyFromJob, setStoryFromJob] = useState(false)
  const [storyOpen, setStoryOpen] = useState(false)
  const jobStory = useJobStory(jobId)
  const storyFilledFor = useRef<string | null>(null)
  const [page, setPage] = useState<null | "customer" | "job" | "more">(null)
  const [workPage, setWorkPage] = useState<null | { index: number | null }>(null)
  const [query, setQuery] = useState("")
  const [saving, setSaving] = useState<null | "view" | "review">(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const initialLeadApplied = useRef<string | null>(null)
  const { confirm, confirmElement } = useFoundConfirm()

  const name = customerName(customer)
  const firstName = customer?.first.trim() || name
  const subtotal = lineItems.reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const taxAmt = subtotal * taxRate
  const total = subtotal + taxAmt
  const canSave = name.length > 0 && !saving
  const canReview = canSave && lineItems.length > 0
  const job = jobId ? jobs.find(j => j.id === jobId) : undefined

  function applyLead(lead: LeadSuggestion) {
    const n = splitName(lead.name === "Unknown" ? "" : lead.name)
    setCustomer({ ...EMPTY_CUSTOMER, first: n.first, last: n.last, phone: lead.phone ?? "", email: lead.email ?? "", address: leadAddress(lead) })
    const project = leadProject(lead)
    if (project) setTitle(project)
  }

  useEffect(() => {
    if (!initialLead || initialLeadApplied.current === initialLead.id) return
    initialLeadApplied.current = initialLead.id
    applyLead(initialLead)
    setStep(prev => (prev === "who" ? "work" : prev))
  }, [initialLead]) // eslint-disable-line react-hooks/exhaustive-deps

  // Linking a job fills "About this job" from the job's notes, unless it's already written.
  useEffect(() => {
    if (!jobId || !jobStory || storyFilledFor.current === jobId) return
    storyFilledFor.current = jobId
    let filled = false
    if (!scope.trim() && jobStory.overview) { setScope(jobStory.overview); filled = true }
    if (!measurements.trim() && jobStory.measurements) { setMeasurements(jobStory.measurements); filled = true }
    if (filled) setStoryFromJob(true)
  }, [jobId, jobStory]) // eslint-disable-line react-hooks/exhaustive-deps

  function openAddWork() {
    setWorkReturnsToSummary(true)
    setStep("work")
  }

  function afterCustomerPicked() {
    setPage(null)
    setStep(lineItems.length > 0 ? "summary" : "work")
  }

  async function handleCancel() {
    if (saving) return
    if (customer || lineItems.length > 0) {
      const ok = await confirm({ title: "Discard this estimate?", message: "What you've added won't be saved.", confirmLabel: "Discard", cancelLabel: "Keep editing", destructive: true })
      if (!ok) return
    }
    onClose()
  }

  async function handleCreateJob() {
    if (creatingJob) return
    setCreatingJob(true)
    try {
      const jobName = title.trim() || name || "New Job"
      const res = await fetch("/api/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: jobName,
          album_type: "job",
          customer_name: name || null,
          customer_phone: customer?.phone.trim() || null,
          customer_email: customer?.email.trim() || null,
          service_address: normalizeAddressText(customer?.address) || null,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (data.album) {
        onJobCreated(data.album)
        setJobId(data.album.id)
        setPage("more")
      }
    } finally {
      setCreatingJob(false)
    }
  }

  function handleTaxInput(value: string) {
    setTaxInput(value)
    setTaxRate(taxRateFromInput(value))
  }

  function saveDefaultTax() {
    onSaveDefaultTax(taxRate)
    setTaxSaved(true)
    setTimeout(() => setTaxSaved(false), 2000)
  }

  async function handleSave(next: "view" | "review") {
    if (next === "review" ? !canReview : !canSave) return
    const c = customer ?? EMPTY_CUSTOMER
    setSaving(next)
    setSaveError(null)
    try {
      await onSave({
        client_name: name,
        client_first_name: c.first.trim(),
        client_last_name: c.last.trim() || null,
        client_company: c.company.trim() || null,
        client_phone: c.phone.trim(),
        client_email: c.email.trim(),
        property_address: normalizeAddressText(c.address),
        title: title.trim() || null,
        line_items: lineItems,
        tax_rate: taxRate,
        job_id: jobId,
        scope: scope.trim() || null,
        measurements: measurements.trim() || null,
        show_photos: showPhotos,
      }, next)
    } catch {
      setSaveError("Couldn't save the estimate. Check your connection and try again.")
      setSaving(null)
    }
  }

  // ── Services step helpers ──
  const lineIndexByKey = new Map<string, number>()
  lineItems.forEach((item, i) => { const k = lineKey(item.description, item.unit_price); if (!lineIndexByKey.has(k)) lineIndexByKey.set(k, i) })
  const rateKeys = new Set(rateSheet.map(r => lineKey(r.description, r.unit_price)))
  const q = query.trim().toLowerCase()
  const shownRates = rateSheet.filter(r => !q || r.description.toLowerCase().includes(q) || (r.category ?? "").toLowerCase().includes(q))
  const groups: { label: string; items: RateSheetItem[] }[] = []
  for (const r of shownRates) {
    const label = titleCaseWord(r.category || "") || "Services"
    const g = groups.find(x => x.label === label)
    if (g) g.items.push(r); else groups.push({ label, items: [r] })
  }
  const customLines = lineItems.map((item, index) => ({ item, index })).filter(({ item }) => !rateKeys.has(lineKey(item.description, item.unit_price)))

  function toggleRate(r: RateSheetItem) {
    const idx = lineIndexByKey.get(lineKey(r.description, r.unit_price))
    if (idx !== undefined) setLineItems(prev => prev.filter((_, i) => i !== idx))
    else setLineItems(prev => [...prev, { description: r.description, detail: r.detail?.trim() || null, quantity: 1, unit: r.unit ?? "", unit_price: Number(r.unit_price) || 0, category: r.category || "labor" }])
  }

  function changeQty(index: number, delta: number) {
    setLineItems(prev => prev.map((it, i) => i === index ? { ...it, quantity: Math.max(1, Math.round((Number(it.quantity) + delta) * 100) / 100) } : it))
  }

  const checkStyle = (on: boolean): React.CSSProperties => ({ width: 24, height: 24, borderRadius: 12, flexShrink: 0, border: on ? "none" : "1.7px solid rgba(255,255,255,0.3)", backgroundColor: on ? SIGNAL_GREEN : "transparent", color: FOUND_BLACK, fontSize: 13, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" })
  const stepperStyle: React.CSSProperties = { width: 28, height: 28, borderRadius: 14, border: "none", backgroundColor: "rgba(255,255,255,0.1)", color: "white", fontSize: 17, lineHeight: 1, cursor: "pointer", padding: 0 }

  function serviceRow(opts: { key: string; title: string; sub: string; price: number; checked: boolean; lineIndex?: number; first: boolean; onToggle: () => void }) {
    const line = opts.lineIndex !== undefined ? lineItems[opts.lineIndex] : undefined
    return (
      <div key={opts.key} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderTop: opts.first ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
        <button type="button" onClick={opts.onToggle} aria-pressed={opts.checked} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", color: "white" }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{opts.title}</span>
            {opts.sub && <span style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 2 }}>{opts.sub}</span>}
          </span>
          <span style={{ fontSize: 16, fontWeight: 700, flexShrink: 0 }}>{fmt(line ? line.quantity * line.unit_price : opts.price)}</span>
          <span style={checkStyle(opts.checked)} aria-hidden="true">{opts.checked ? "✓" : ""}</span>
        </button>
        {line && opts.lineIndex !== undefined && (
          <span style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: -4 }}>
            <button type="button" aria-label="Less" onClick={() => changeQty(opts.lineIndex!, -1)} style={stepperStyle}>−</button>
            <span style={{ minWidth: 22, textAlign: "center", fontSize: 14, fontWeight: 700 }}>{line.quantity}</span>
            <button type="button" aria-label="More" onClick={() => changeQty(opts.lineIndex!, 1)} style={stepperStyle}>+</button>
          </span>
        )}
      </div>
    )
  }

  const heroSub = [title.trim() || job?.name || "", taxRate > 0 ? `includes ${taxInputFromRate(taxRate)}% tax` : ""].filter(Boolean).join(" · ")
  const phone = customer?.phone.trim() ?? ""
  const actionStyle = (enabled: boolean): React.CSSProperties => ({ flex: 1, padding: "9px 0", borderRadius: 12, backgroundColor: enabled ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.03)", color: enabled ? "white" : "rgba(255,255,255,0.3)", fontSize: 14, fontWeight: 600, textAlign: "center", textDecoration: "none", border: "none", cursor: enabled ? "pointer" : "default" })

  return (
    <>
      {/* Step 1: Who's it for? */}
      {step === "who" && (
        <CustomerPickerPage
          leads={leads}
          pastEstimates={pastEstimates}
          hasCustomer={Boolean(customer)}
          onBack={() => (customer ? setStep(lineItems.length > 0 ? "summary" : "work") : handleCancel())}
          onPickLead={lead => { applyLead(lead); afterCustomerPicked() }}
          onPickPast={est => {
            setCustomer({
              first: est.client_first_name ?? splitName(est.client_name).first,
              last: est.client_last_name ?? splitName(est.client_name).last,
              company: est.client_company ?? "",
              phone: est.client_phone ?? "",
              email: est.client_email ?? "",
              address: normalizeAddressText(est.property_address),
            })
            afterCustomerPicked()
          }}
          onNew={() => { setCustomer(null); setPage("customer") }}
        />
      )}

      {/* Step 2: What's the work? */}
      {step === "work" && (
        <div role="dialog" aria-modal="true" aria-label="What's the work?" style={stepPageStyle(70)}>
          {stepTopBar(
            <CircleBack onClick={() => { if (workReturnsToSummary) { setWorkReturnsToSummary(false); setStep("summary") } else setStep("who") }} />,
            <CircleClose onClick={handleCancel} />
          )}
          {name && (
            <button type="button" onClick={() => setStep("who")} style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.08)", border: "none", borderRadius: 999, padding: "4px 14px 4px 4px", color: "white", fontSize: 14, fontWeight: 600, cursor: "pointer", marginBottom: 10 }}>
              <span style={{ transform: "scale(0.72)", margin: -6, display: "inline-flex" }}><Avatar name={name} /></span>{name}
            </button>
          )}
          <h1 style={{ margin: 0, color: "white", fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.1 }}>
            {workReturnsToSummary ? "Add work" : firstName ? `What's the work for ${firstName}?` : "What's the work?"}
          </h1>
          <button type="button" onClick={() => setWorkPage({ index: null })} style={{ width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", gap: 12, marginTop: 16, padding: "14px 16px", borderRadius: 16, border: "1.5px dashed rgba(50,208,116,0.55)", backgroundColor: "rgba(50,208,116,0.06)", color: "white", textAlign: "left", cursor: "pointer" }}>
            <span style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 22, fontWeight: 700, lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }} aria-hidden="true">+</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", color: SIGNAL_GREEN, fontSize: 16, fontWeight: 700 }}>Something new</span>
              <span style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 2 }}>Type it once, it&apos;s saved for next time</span>
            </span>
          </button>
          {rateSheet.length > 0 && (
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search your services"
              aria-label="Search your services"
              style={{ width: "100%", boxSizing: "border-box", marginTop: 12, padding: "12px 14px", borderRadius: 12, border: "none", backgroundColor: "#141816", color: "white", fontSize: 16, outline: "none" }}
            />
          )}

          {groups.map(g => (
            <div key={g.label}>
              <div style={sectionLabelStyle}>{g.label}</div>
              <div style={cardStyle}>
                {g.items.map((r, i) => {
                  const idx = lineIndexByKey.get(lineKey(r.description, r.unit_price))
                  return serviceRow({
                    key: `${g.label}-${i}`,
                    title: r.description,
                    sub: r.unit ? `${fmt(Number(r.unit_price) || 0)} per ${r.unit}` : "",
                    price: Number(r.unit_price) || 0,
                    checked: idx !== undefined,
                    lineIndex: idx,
                    first: i === 0,
                    onToggle: () => toggleRate(r),
                  })
                })}
              </div>
            </div>
          ))}

          {q && shownRates.length === 0 && (
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, padding: "22px 4px 0", textAlign: "center" }}>Nothing in your services matches “{query.trim()}”.</div>
          )}

          {customLines.length > 0 && (
            <>
              <div style={sectionLabelStyle}>Added for this estimate</div>
              <div style={cardStyle}>
                {customLines.map(({ item, index }, i) => serviceRow({
                  key: `custom-${index}`,
                  title: item.description,
                  sub: item.unit ? `${fmt(item.unit_price)} per ${item.unit}` : "",
                  price: item.unit_price,
                  checked: true,
                  lineIndex: index,
                  first: i === 0,
                  onToggle: () => setLineItems(prev => prev.filter((_, j) => j !== index)),
                }))}
              </div>
            </>
          )}

          {rateSheet.length === 0 && (
            <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 15, lineHeight: 1.5, padding: "18px 4px 0" }}>
              Tap Something new to add your first work. It&apos;s saved to your services, so next time it&apos;s one tap.
            </div>
          )}

          <StepFooter left={lineItems.length ? "Total" : "Pick one or more"} amount={lineItems.length ? fmt(subtotal) : ""}>
            <button
              type="button"
              disabled={lineItems.length === 0}
              onClick={() => { setWorkReturnsToSummary(false); setQuery(""); setStep("summary") }}
              style={bigButtonStyle(lineItems.length > 0)}
            >
              {workReturnsToSummary ? "Done" : "Next"}
            </button>
          </StepFooter>
        </div>
      )}

      {/* Step 3: The finished estimate */}
      {step === "summary" && (
        <div role="dialog" aria-modal="true" aria-label="Estimate" style={stepPageStyle(70)}>
          {stepTopBar(<CircleBack onClick={() => setStep("work")} />, <CircleClose onClick={handleCancel} />)}
          <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 15 }}>{firstName ? `Estimate for ${firstName}` : "Estimate"}</div>
          <div style={{ color: "white", fontSize: 42, fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.12 }}>{fmt(total)}</div>
          {heroSub && <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 14, marginTop: 2 }}>{heroSub}</div>}

          <div style={{ ...cardStyle, marginTop: 18, padding: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Avatar name={name} />
              <RowText title={name || "Who's it for?"} sub={customer?.address.trim() || undefined} />
              <button type="button" onClick={() => setStep("who")} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.7)", fontSize: 15, fontWeight: 600, cursor: "pointer", padding: "6px 0" }}>Change</button>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              {phone ? <a href={`tel:${phone}`} style={actionStyle(true)}>Call</a> : <span style={actionStyle(false)}>Call</span>}
              {phone ? <a href={`sms:${phone}`} style={actionStyle(true)}>Text</a> : <span style={actionStyle(false)}>Text</span>}
              <button type="button" onClick={() => setPage("customer")} style={actionStyle(true)}>Profile</button>
            </div>
          </div>

          <JobStoryCard
            scope={scope}
            measurements={measurements}
            photos={jobStory?.photos ?? []}
            showPhotos={showPhotos}
            fromJob={storyFromJob}
            canEdit
            onEdit={() => setStoryOpen(true)}
          />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "22px 4px 8px" }}>
            <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600 }}>Work</span>
          </div>
          <div style={cardStyle}>
            {lineItems.map((item, i) => (
              <SwipeRow key={`${i}-${item.description}`} first={i === 0} onTap={() => setWorkPage({ index: i })} onDelete={() => setLineItems(prev => prev.filter((_, j) => j !== i))}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", color: "white", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.description}</span>
                  <LineDetail item={item} />
                </span>
                <span style={{ color: "white", fontSize: 16, fontWeight: 600, flexShrink: 0 }}>{fmt(item.quantity * item.unit_price)}</span>
              </SwipeRow>
            ))}
            <button type="button" onClick={openAddWork} style={{ ...rowButtonStyle, borderTop: lineItems.length ? "1px solid rgba(255,255,255,0.07)" : "none", color: SIGNAL_GREEN, fontSize: 16, fontWeight: 650 }}>+ Add work</button>
          </div>
          {lineItems.length > 0 && (
            <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, padding: "8px 4px 0" }}>Swipe a line left to remove it. Tap it to change the price or add details.</div>
          )}

          {lineItems.length > 0 && (
            <div style={{ ...cardStyle, marginTop: 14 }}>
              <div style={totalRowStyle}><span style={{ color: "rgba(255,255,255,0.6)" }}>Subtotal</span><span>{fmt(subtotal)}</span></div>
              {taxRate > 0 && (
                <div style={{ ...totalRowStyle, borderTop: "1px solid rgba(255,255,255,0.07)" }}><span style={{ color: "rgba(255,255,255,0.6)" }}>Tax {taxInputFromRate(taxRate)}%</span><span>{fmt(taxAmt)}</span></div>
              )}
            </div>
          )}

          {saveError && (
            <div style={{ marginTop: 14, padding: "11px 14px", borderRadius: 12, backgroundColor: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.18)", color: "#FF453A", fontSize: 13, lineHeight: 1.45 }}>{saveError}</div>
          )}

          <StepFooter left="Total" amount={fmt(total)}>
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" aria-label="More options" onClick={() => setPage("more")} style={{ width: 56, height: 56, borderRadius: 28, border: "1px solid rgba(255,255,255,0.2)", background: "none", color: "white", fontSize: 20, fontWeight: 800, cursor: "pointer", flexShrink: 0, letterSpacing: 1 }}>•••</button>
              <button type="button" onClick={() => handleSave("review")} disabled={!canReview} style={{ ...bigButtonStyle(canReview), flex: 1 }}>
                {saving === "review" ? "Saving…" : "Review & send"}
              </button>
            </div>
          </StepFooter>
        </div>
      )}

      {page === "customer" && (
        <CustomerFormPage
          initial={customer ?? EMPTY_CUSTOMER}
          isNew={!customer}
          locationBias={locationBias}
          onBack={() => setPage(null)}
          onDone={c => {
            const wasNew = !customer
            setCustomer(c)
            if (wasNew) afterCustomerPicked(); else setPage(null)
          }}
          onChooseOther={() => { setPage(null); setStep("who") }}
        />
      )}

      {page === "more" && (
        <div role="dialog" aria-modal="true" aria-label="Estimate details" style={fullPageStyle(80)}>
          <PageTop left={<BackArrowButton onClick={() => setPage(null)} />} title="Details" />
          <div style={sectionLabelStyle}>Estimate name</div>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Kitchen remodel"
            aria-label="Estimate name"
            style={{ width: "100%", boxSizing: "border-box", padding: "14px 16px", borderRadius: 16, border: "none", backgroundColor: "#141816", color: "white", fontSize: 16, outline: "none" }}
          />
          <div style={sectionLabelStyle}>Job and photos</div>
          <div style={cardStyle}>
            <button type="button" onClick={() => setPage("job")} style={{ ...rowButtonStyle }}>
              {job
                ? <RowText title={job.name} sub="Its photos stay with this estimate" />
                : <RowText title="Add to a job" sub="Keep this estimate with the job's photos" titleColor="rgba(255,255,255,0.85)" />}
              <Chevron />
            </button>
          </div>
          <div style={sectionLabelStyle}>Tax</div>
          <div style={cardStyle}>
            <div style={{ ...totalRowStyle, alignItems: "center" }}>
              <span style={{ color: "rgba(255,255,255,0.6)" }}>Tax rate</span>
              <span style={{ display: "flex", alignItems: "center", gap: 2, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "4px 10px" }}>
                <input type="text" inputMode="decimal" value={taxInput} onChange={e => handleTaxInput(e.target.value)} placeholder="0" aria-label="Tax rate" style={{ width: 52, background: "none", border: "none", color: "white", fontSize: 16, fontWeight: 600, textAlign: "right", outline: "none" }} />
                <span style={{ color: "rgba(255,255,255,0.5)" }}>%</span>
              </span>
            </div>
          </div>
          {taxRate !== defaultTaxRate && (
            <button type="button" onClick={saveDefaultTax} style={{ display: "block", margin: "8px 4px 0 auto", background: "none", border: "none", color: SIGNAL_GREEN, fontSize: 14, fontWeight: 600, cursor: "pointer", padding: "6px 0" }}>
              {taxSaved ? "Saved as your usual rate" : `Make ${taxInputFromRate(taxRate) || "0"}% my usual rate`}
            </button>
          )}
          <div style={{ ...cardStyle, marginTop: 26 }}>
            <button type="button" onClick={() => handleSave("view")} disabled={!canSave} style={{ ...rowButtonStyle, justifyContent: "center", color: canSave ? SIGNAL_GREEN : "rgba(255,255,255,0.3)", fontSize: 16, fontWeight: 650 }}>
              {saving === "view" ? "Saving…" : "Save as draft"}
            </button>
          </div>
          <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, padding: "8px 4px 0", textAlign: "center" }}>Saves it to your estimates without sending.</div>
        </div>
      )}

      {page === "job" && (
        <div role="dialog" aria-modal="true" aria-label="Job" style={fullPageStyle(85)}>
          <PageTop left={<BackArrowButton onClick={() => setPage("more")} />} title="Job" />
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, lineHeight: 1.45, padding: "8px 4px 4px" }}>
            Link a job to keep its photos with this estimate.
          </div>
          <div style={{ ...cardStyle, marginTop: 14 }}>
            <button type="button" onClick={handleCreateJob} disabled={creatingJob} style={{ ...rowButtonStyle, color: SIGNAL_GREEN, fontSize: 16, fontWeight: 650 }}>
              {creatingJob ? "Creating…" : `+ New job${name ? ` for ${name}` : ""}`}
            </button>
            {jobId && (
              <button type="button" onClick={() => { setJobId(null); setPage("more") }} style={{ ...rowButtonStyle, borderTop: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.75)", fontSize: 16 }}>No job</button>
            )}
          </div>
          {jobs.length > 0 && (
            <>
              <div style={sectionLabelStyle}>Your jobs</div>
              <div style={cardStyle}>
                {jobs.map((j, i) => (
                  <button key={j.id} type="button" onClick={() => { setJobId(j.id); setPage("more") }} style={{ ...rowButtonStyle, borderTop: i ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
                    <RowText title={j.name} sub={j.customer_name && j.customer_name !== j.name ? j.customer_name : undefined} />
                    {j.id === jobId && <span style={{ color: SIGNAL_GREEN, fontSize: 18, fontWeight: 700 }} aria-label="Selected">✓</span>}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {storyOpen && (
        <StoryEditorPage
          initialScope={scope}
          initialMeasurements={measurements}
          initialShowPhotos={showPhotos}
          jobStory={jobStory}
          onSave={v => {
            if (v.scope !== scope || v.measurements !== measurements) setStoryFromJob(false)
            setScope(v.scope)
            setMeasurements(v.measurements)
            setShowPhotos(v.showPhotos)
          }}
          onClose={() => setStoryOpen(false)}
        />
      )}

      {workPage && (
        <AddWorkPage
          rateSheet={workPage.index === null ? [] : rateSheet}
          initial={workPage.index !== null ? lineItems[workPage.index] : undefined}
          baseSubtotal={subtotal}
          taxRate={taxRate}
          offerSaveToServices={workPage.index === null}
          onAdd={item => {
            const index = workPage.index
            setLineItems(prev => index === null ? [...prev, item] : prev.map((it, i) => i === index ? { ...it, ...item } : it))
          }}
          onSaveToServices={item => {
            if (!rateKeys.has(lineKey(item.description, item.unit_price))) onSaveToServices(item)
          }}
          onRemove={workPage.index !== null ? () => {
            const index = workPage.index
            setLineItems(prev => prev.filter((_, i) => i !== index))
            setWorkPage(null)
          } : undefined}
          onClose={() => setWorkPage(null)}
        />
      )}

      {confirmElement}
    </>
  )
}

function CustomerPickerPage({ leads, pastEstimates, hasCustomer, onBack, onPickLead, onPickPast, onNew }: {
  leads: LeadSuggestion[]
  pastEstimates: Estimate[]
  hasCustomer: boolean
  onBack: () => void
  onPickLead: (lead: LeadSuggestion) => void
  onPickPast: (est: Estimate) => void
  onNew: () => void
}) {
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()
  const matches = (...values: (string | null | undefined)[]) => !q || values.some(v => (v ?? "").toLowerCase().includes(q))

  const waiting = leads.filter(l => l.status !== "spam" && l.status !== "done" && l.name && l.name !== "Unknown")
  const leadNames = new Set(waiting.map(l => l.name.trim().toLowerCase()))
  const seen = new Set<string>()
  const clients: Estimate[] = []
  for (const est of pastEstimates) {
    const key = (est.client_name ?? "").trim().toLowerCase()
    if (!key || seen.has(key) || leadNames.has(key)) continue
    seen.add(key)
    clients.push(est)
  }
  const shownLeads = waiting.filter(l => matches(l.name, l.phone, l.email, leadProject(l))).slice(0, q ? 20 : 8)
  const shownClients = clients.filter(c => matches(c.client_name, c.client_phone, c.client_email, c.property_address)).slice(0, q ? 20 : 8)

  return (
    <div role="dialog" aria-modal="true" aria-label="Who's it for?" style={fullPageStyle(80)}>
      <PageTop left={hasCustomer ? <BackArrowButton onClick={onBack} /> : <button type="button" onClick={onBack} style={topTextButton()}>Cancel</button>} title="Who's it for?" />
      <input
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="Search requests and clients"
        aria-label="Search requests and clients"
        style={{ width: "100%", boxSizing: "border-box", marginTop: 8, padding: "12px 14px", borderRadius: 12, border: "none", backgroundColor: "#141816", color: "white", fontSize: 16, outline: "none" }}
      />

      {shownLeads.length > 0 && (
        <>
          <div style={sectionLabelStyle}>Waiting for an estimate</div>
          <div style={cardStyle}>
            {shownLeads.map((lead, i) => {
              const sub = [leadProject(lead), whenLabel(lead.created_at)].filter(Boolean).join(" · ")
              return (
                <button key={lead.id} type="button" onClick={() => onPickLead(lead)} style={{ ...rowButtonStyle, borderTop: i ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
                  <Avatar name={lead.name} />
                  <RowText title={lead.name} sub={sub || (lead.phone ? formatPhoneDisplay(lead.phone) : lead.email ?? undefined)} />
                </button>
              )
            })}
          </div>
        </>
      )}

      {shownClients.length > 0 && (
        <>
          <div style={sectionLabelStyle}>Your clients</div>
          <div style={cardStyle}>
            {shownClients.map((est, i) => (
              <button key={est.id} type="button" onClick={() => onPickPast(est)} style={{ ...rowButtonStyle, borderTop: i ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
                <Avatar name={est.client_name} />
                <RowText title={est.client_name} sub={normalizeAddressText(est.property_address) || (est.client_phone ? formatPhoneDisplay(est.client_phone) : est.client_email ?? undefined)} />
              </button>
            ))}
          </div>
        </>
      )}

      {q && shownLeads.length === 0 && shownClients.length === 0 && (
        <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, padding: "22px 4px 0", textAlign: "center" }}>No one matches “{query.trim()}”.</div>
      )}

      <div style={{ ...cardStyle, marginTop: 18 }}>
        <button type="button" onClick={onNew} style={{ ...rowButtonStyle }}>
          <span style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#22302A", color: SIGNAL_GREEN, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 500, flexShrink: 0 }}>+</span>
          <RowText title="Someone new" sub="Name, phone, email and address" titleColor={SIGNAL_GREEN} />
        </button>
      </div>
    </div>
  )
}

function CustomerFormPage({ initial, isNew, locationBias, onBack, onDone, onChooseOther }: {
  initial: CustomerDraft
  isNew: boolean
  locationBias?: string
  onBack: () => void
  onDone: (c: CustomerDraft) => void
  onChooseOther: () => void
}) {
  const [c, setC] = useState<CustomerDraft>(initial)
  const ready = c.first.trim().length > 0
  const set = (key: keyof CustomerDraft) => (e: React.ChangeEvent<HTMLInputElement>) => setC(prev => ({ ...prev, [key]: e.target.value }))
  const field: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "14px 16px", border: "none", background: "none", color: "white", fontSize: 16, outline: "none" }
  const divider = { borderTop: "1px solid rgba(255,255,255,0.07)" }

  return (
    <div role="dialog" aria-modal="true" aria-label="Customer" style={fullPageStyle(85)}>
      <PageTop
        left={<BackArrowButton onClick={onBack} />}
        title={isNew ? "New customer" : "Customer"}
        right={<button type="button" onClick={() => ready && onDone({ ...c, address: normalizeAddressText(c.address) })} disabled={!ready} style={topTextButton(ready)}>Done</button>}
      />
      <div style={{ ...cardStyle, marginTop: 14 }}>
        <input autoFocus={isNew} value={c.first} onChange={set("first")} placeholder="First name" aria-label="First name" autoComplete="off" style={field} />
        <div style={divider}><input value={c.last} onChange={set("last")} placeholder="Last name" aria-label="Last name" autoComplete="off" style={field} /></div>
        <div style={divider}><input value={c.company} onChange={set("company")} placeholder="Company (optional)" aria-label="Company" autoComplete="off" style={field} /></div>
      </div>
      <div style={{ ...cardStyle, marginTop: 12 }}>
        <input value={c.phone} onChange={set("phone")} type="tel" inputMode="tel" placeholder="Phone" aria-label="Phone" style={field} />
        <div style={divider}><input value={c.email} onChange={set("email")} type="email" inputMode="email" autoCapitalize="none" placeholder="Email" aria-label="Email" style={field} /></div>
      </div>
      <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600, padding: "18px 4px 8px" }}>Job address</div>
      <PlacesInput value={c.address} onChange={value => setC(prev => ({ ...prev, address: value }))} locationBias={locationBias} placeholder="Where's the work?" style={{ ...inputStyle, padding: "14px 16px", borderRadius: 16, border: "none", backgroundColor: "#141816", fontSize: 16 }} />
      {!isNew && (
        <button type="button" onClick={onChooseOther} style={{ display: "block", margin: "22px auto 0", background: "none", border: "none", color: SIGNAL_GREEN, fontSize: 15, fontWeight: 600, cursor: "pointer", padding: "8px 0" }}>Choose someone else</button>
      )}
    </div>
  )
}

// ── Detail Sheet ──────────────────────────────────────────────────────────────

function DetailSheet({ estimate, companySlug, companyCustomDomain, companyName, companyStripeReady, locationBias, rateSheet, jobs, returnToJob = false, initialMode = "view", onJobCreated, onClose, onUpdate, onSend, onDelete, onSync }: {
  estimate: Estimate
  companySlug: string
  companyCustomDomain: string | null
  companyName: string
  companyStripeReady: boolean
  locationBias?: string
  rateSheet: RateSheetItem[]
  jobs: JobAlbum[]
  returnToJob?: boolean
  initialMode?: "view" | "send_options"
  onJobCreated: (job: JobAlbum) => void
  onClose: () => void
  onUpdate: (patch: Record<string, unknown>) => Promise<Estimate | null>
  onSend: (method: "email" | "sms" | "link" | "payment_link") => Promise<{ ok: boolean; error?: string }>
  onDelete: () => void
  onSync: (fresh: Estimate) => void
}) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm_delete" | "send_options">(initialMode)
  const initialItems = estimate.estimate_line_items ?? []
  const [editItems, setEditItems] = useState<LineItem[]>(() => initialItems.map(i => ({ ...i })))
  const [editTax, setEditTax] = useState(() => Number(estimate.tax_rate) || 0)
  const [editTaxInput, setEditTaxInput] = useState(() => taxInputFromRate(Number(estimate.tax_rate) || 0))
  const [editName, setEditName] = useState(() => estimate.client_name ?? "")
  const [editingCustomer, setEditingCustomer] = useState(() => !(estimate.client_name ?? "").trim())
  const [editPhone, setEditPhone] = useState(() => estimate.client_phone ?? "")
  const [editEmail, setEditEmail] = useState(() => estimate.client_email ?? "")
  const [editAddress, setEditAddress] = useState(() => normalizeAddressText(estimate.property_address))
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [sending, setSending] = useState<"email" | "payment_link" | null>(null)
  const [sendError, setSendError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [addWorkOpen, setAddWorkOpen] = useState(false)
  const [fullEstimate, setFullEstimate] = useState<Estimate | null>(null)
  const [linesFailed, setLinesFailed] = useState(false)
  const hasFetched = useRef(false)
  const editSeededFor = useRef<string | null>(null)
  const [showJobPicker, setShowJobPicker] = useState(false)
  const [attachingJob, setAttachingJob] = useState(false)
  const [storyOpen, setStoryOpen] = useState(false)
  const [editWorkIndex, setEditWorkIndex] = useState<number | null>(null)
  const [previewLoaded, setPreviewLoaded] = useState(false)
  const storyAutoFilled = useRef<string | null>(null)

  async function attachJob(jobIdToAttach: string | null) {
    setAttachingJob(true)
    try {
      await onUpdate({ job_id: jobIdToAttach })
      setFullEstimate(prev => prev ? { ...prev, job_id: jobIdToAttach } : null)
      setShowJobPicker(false)
    } finally {
      setAttachingJob(false)
    }
  }

  async function handleCreateAndAttachJob() {
    if (attachingJob) return
    setAttachingJob(true)
    try {
      const name = est.client_name || "New Job"
      const res = await fetch("/api/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          album_type: "job",
          customer_name: name,
          customer_phone: est.client_phone || null,
          customer_email: est.client_email || null,
          service_address: normalizeAddressText(est.property_address) || null,
        }),
      })
      const data = await res.json()
      if (data.album) {
        onJobCreated(data.album)
        await onUpdate({ job_id: data.album.id })
        setFullEstimate(prev => prev ? { ...prev, job_id: data.album.id } : null)
        setShowJobPicker(false)
      }
    } finally {
      setAttachingJob(false)
    }
  }

  useEffect(() => {
    // Lock body scroll while sheet is open
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = "" }
  }, [])

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true
    fetch(`/api/estimates/${estimate.id}`)
      .then(r => r.json())
      .then(d => {
        if (d.estimate) {
          setFullEstimate(d.estimate)
          // Propagate fresh payment/status fields back to the list.
          onSync(d.estimate)
        } else {
          setLinesFailed(true)
        }
      })
      .catch(() => setLinesFailed(true))
  }, [estimate.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const est = fullEstimate ?? estimate
  const jobStory = useJobStory(est.job_id)
  const normalizedEstimateAddress = normalizeAddressText(est.property_address)
  const displayStatus = estimateDisplayStatus(est)
  const paymentStillDue = needsPayment(est)
  const hasPartialPayment = paymentStillDue && paidAmount(est) > 0
  const items = est.estimate_line_items ?? []
  const computedSubtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0)
  const displayTaxRate = Number(est.tax_rate) || 0
  const displaySubtotal = items.length > 0 ? computedSubtotal : Number(est.subtotal) || 0
  const displayTaxAmount = displaySubtotal * displayTaxRate
  const displayTotal = displaySubtotal + displayTaxAmount
  const canSendEstimate = items.length > 0 && displayTotal > 0
  const link = shareUrl(estimate.id, companySlug, companyCustomDomain)
  const totalText = fmt(displayTotal)
  const totalDollars = totalText.includes(".") ? totalText.slice(0, totalText.lastIndexOf(".")) : totalText
  const totalCents = totalText.includes(".") ? totalText.slice(totalText.lastIndexOf(".")) : ""
  const depositPct = Number(est.deposit_pct) || 0
  // Work lines arrive with the full estimate; until then, adding or editing could overwrite them.
  const linesLoaded = fullEstimate !== null
  const statusAllowsEdit = est.status === "draft" || est.status === "sent" || est.status === "viewed" || est.status === "expired"
  const canEditWork = linesLoaded && statusAllowsEdit
  const heroNote = isPaidEstimate(est)
    ? "Paid in full"
    : paidAmount(est) > 0
      ? `${fmt(balanceDue(est))} still due`
      : statusAllowsEdit && companyStripeReady && depositPct > 0 && depositPct < 100 && displayTotal > 0
        ? `${fmt(displayTotal * depositPct / 100)} deposit to start`
        : null

  async function saveStory(v: { scope: string; measurements: string; showPhotos: boolean }) {
    const saved = await onUpdate({ scope: v.scope, measurements: v.measurements, show_photos: v.showPhotos })
    if (!saved) throw new Error("Could not save")
    const freshEstimate: Estimate = { ...est, ...saved }
    setFullEstimate(freshEstimate)
    onSync(freshEstimate)
  }

  // A draft linked to a job starts with the job's notes, once, if nothing is written yet.
  useEffect(() => {
    if (!fullEstimate || !jobStory || est.status !== "draft" || !est.job_id) return
    if (storyAutoFilled.current === est.job_id) return
    storyAutoFilled.current = est.job_id
    if (est.scope?.trim() || est.measurements?.trim()) return
    if (!jobStory.overview && !jobStory.measurements) return
    saveStory({ scope: jobStory.overview ?? "", measurements: jobStory.measurements ?? "", showPhotos: est.show_photos !== false }).catch(() => {})
  }, [fullEstimate, jobStory]) // eslint-disable-line react-hooks/exhaustive-deps

  function seedEditFieldsFromEstimate(source: Estimate) {
    const sourceItems = source.estimate_line_items ?? []
    const sourceTax = Number(source.tax_rate) || 0
    setEditItems(sourceItems.map(i => ({ ...i })))
    setEditTax(sourceTax)
    setEditTaxInput(taxInputFromRate(sourceTax))
    setEditName(source.client_name ?? "")
    setEditPhone(source.client_phone ?? "")
    setEditEmail(source.client_email ?? "")
    setEditAddress(normalizeAddressText(source.property_address))
  }

  useEffect(() => {
    if (mode !== "edit") return
    if (editSeededFor.current === est.id) return
    seedEditFieldsFromEstimate(est)
    editSeededFor.current = est.id
  }, [mode, est.id]) // eslint-disable-line react-hooks/exhaustive-deps

  function startEdit() {
    if (!linesLoaded) return
    seedEditFieldsFromEstimate(est)
    editSeededFor.current = est.id
    setMode("edit")
  }

  function addEditItem(item: LineItem) {
    setEditItems(prev => [...prev, item])
  }

  // Adding work from the estimate page saves right away.
  async function addItemFromView(item: LineItem) {
    setSaveError(null)
    if (!linesLoaded) return
    try {
      // Send only the new line; the server adds it to the work already saved.
      const saved = await onUpdate({ add_line_item: item })
      if (!saved) throw new Error("Could not save")
      const freshEstimate: Estimate = { ...est, ...saved }
      setFullEstimate(freshEstimate)
      onSync(freshEstimate)
    } catch {
      setSaveError("Could not add that work. Try again.")
    }
  }

  function removeEditItem(i: number) { setEditItems(prev => prev.filter((_, idx) => idx !== i)) }

  function handleEditTaxInput(value: string) {
    setEditTaxInput(value)
    setEditTax(taxRateFromInput(value))
  }

  async function handleSaveEdit() {
    if (saving) return
    setSaving(true)
    setSaveError(null)
    try {
      const normalizedEditAddress = normalizeAddressText(editAddress)
      const expectedLineIds = (est.estimate_line_items ?? []).map(i => i.id).filter(Boolean)
      const saved = await onUpdate({ client_name: editName, client_phone: editPhone, client_email: editEmail, property_address: normalizedEditAddress, line_items: editItems, expected_line_ids: expectedLineIds, tax_rate: editTax })
      const freshEstimate: Estimate = saved ? { ...est, ...saved } : {
        ...est,
        client_name: editName,
        client_phone: editPhone || null,
        client_email: editEmail || null,
        property_address: normalizedEditAddress || null,
        subtotal: editSubtotal,
        tax_rate: editTax,
        tax_amount: editTaxAmt,
        total: editTotal,
        estimate_line_items: editItems,
      }
      setFullEstimate(freshEstimate)
      onSync(freshEstimate)
      setMode("view")
    } catch (err) {
      const message = err instanceof Error ? err.message : ""
      setSaveError(message.startsWith("This estimate changed") ? message : "Could not save changes. Try again.")
    } finally {
      setSaving(false)
    }
  }

  async function handleSendOption(method: "email" | "sms" | "link") {
    setSendError(null)
    if (method === "link") {
      navigator.clipboard.writeText(link).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      await onSend("link")
      setMode("view")
      return
    }
    if (method === "sms") {
      const firstName = (est.client_name ?? "there").split(" ")[0]
      const totalFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(displayTotal)
      const estimateAddress = normalizeAddressText(est.property_address)
      const msg = `Hi ${firstName}, I put together your estimate${estimateAddress ? ` for ${estimateAddress}` : ""} - ${totalFmt}. You can view all the details and approve it right here: ${link}`
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
      window.open(`sms:${est.client_phone}${isIOS ? "&" : "?"}body=${encodeURIComponent(msg)}`, "_self")
      await onSend("sms")
      setMode("view")
      return
    }
    setSending("email")
    try {
      const result = await onSend("email")
      if (result.ok) {
        setMode("view")
      } else {
        setSendError(result.error ?? "Failed to send email")
      }
    } finally {
      setSending(null)
    }
  }

  async function handlePaymentLinkSend() {
    if (sending || !companyStripeReady) return
    setSendError(null)
    setSending("payment_link")
    try {
      const result = await onSend("payment_link")
      if (result.ok) {
        const now = new Date().toISOString()
        setFullEstimate(prev => prev ? { ...prev, payment_link_sent_at: now, updated_at: now } : prev)
      } else {
        setSendError(result.error ?? "Could not send payment link")
      }
    } finally {
      setSending(null)
    }
  }
  function copyLink() {
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const editSubtotal = editItems.reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const editTaxAmt = editSubtotal * editTax
  const editTotal = editSubtotal + editTaxAmt

  return (
    <>
      <div style={{
        position: "fixed", inset: 0, zIndex: 70,
        backgroundColor: FOUND_BLACK,
        padding: "calc(env(safe-area-inset-top, 0px) + 14px) 22px calc(env(safe-area-inset-bottom, 0px) + 36px)",
        overflowY: "auto",
        overscrollBehavior: "contain",
        WebkitOverflowScrolling: "touch",
      } as React.CSSProperties}>
        {/* Review & send: what the customer sees, then how to send it */}
        {mode === "send_options" && (
          <div style={{ paddingBottom: 8 }}>
            <div style={{ margin: "-8px 0 14px" }}>
              <BackBar title="Review" onBack={() => { setSendError(null); setMode("view") }} />
            </div>

            {/* The customer's real page, exactly as they'll see it. */}
            <div style={{ position: "relative", borderRadius: 22, overflow: "hidden", backgroundColor: "#EDEDEB", height: "min(68dvh, 640px)", boxShadow: "0 0 0 1px rgba(255,255,255,0.08)" }}>
              {!previewLoaded && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#888", fontSize: 14 }}>Loading the preview…</div>
              )}
              <iframe
                key={`${est.id}-${est.updated_at ?? ""}`}
                src={`${link}?preview=1&v=${encodeURIComponent(est.updated_at ?? "")}`}
                title={`Preview of the estimate for ${est.client_name || "your customer"}`}
                onLoad={() => setPreviewLoaded(true)}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none", opacity: previewLoaded ? 1 : 0, transition: "opacity 0.25s" }}
              />
            </div>
            <div style={{ textAlign: "center", color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 12 }}>
              This is what {(est.client_name || "your customer").split(" ")[0]} sees. Scroll to see all of it.
            </div>

            {sendError && (
              <div style={{ marginTop: 14, padding: "11px 14px", borderRadius: 12, backgroundColor: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.18)", color: "#FF453A", fontSize: 13, lineHeight: 1.45 }}>{sendError}</div>
            )}
            {!companyStripeReady && (
              <div style={{ marginTop: 14, color: "rgba(255,255,255,0.38)", fontSize: 12, lineHeight: 1.45, textAlign: "center" }}>
                Online payments are off. Finish secure setup when you want clients to pay the moment they accept.
              </div>
            )}

            <div style={{ position: "sticky", bottom: "calc(-36px - env(safe-area-inset-bottom, 0px))", margin: "18px -22px 0", padding: "12px 22px calc(env(safe-area-inset-bottom, 0px) + 18px)", background: `linear-gradient(180deg, rgba(8,10,9,0), ${FOUND_BLACK} 26%)` }}>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => handleSendOption("sms")} disabled={!est.client_phone} style={{ flex: 1, minHeight: 54, borderRadius: 16, border: "none", backgroundColor: "#141816", color: est.client_phone ? "white" : "rgba(255,255,255,0.3)", fontSize: 16, fontWeight: 700, cursor: est.client_phone ? "pointer" : "default" }}>
                  Text it
                </button>
                <button onClick={() => handleSendOption("email")} disabled={!est.client_email || sending === "email"} style={{ flex: 1, minHeight: 54, borderRadius: 16, border: "none", backgroundColor: est.client_email ? SIGNAL_GREEN : "rgba(255,255,255,0.08)", color: est.client_email ? FOUND_BLACK : "rgba(255,255,255,0.3)", fontSize: 16, fontWeight: 800, cursor: est.client_email ? "pointer" : "default" }}>
                  {sending === "email" ? "Sending..." : "Email it"}
                </button>
              </div>
              {(!est.client_phone || !est.client_email) && (
                <div style={{ textAlign: "center", marginTop: 8, color: "rgba(255,255,255,0.4)", fontSize: 12 }}>
                  {!est.client_phone && !est.client_email ? "Add a phone or email to the customer to send it." : !est.client_phone ? "No phone number on file." : "No email on file."}
                </div>
              )}
              <button onClick={() => handleSendOption("link")} style={{ width: "100%", marginTop: 6, padding: "10px 0", border: "none", background: "none", color: SIGNAL_GREEN, fontSize: 14, fontWeight: 650, cursor: "pointer" }}>
                {copied ? "Link copied" : "Copy link instead"}
              </button>
            </div>
          </div>
        )}

        {/* Delete confirmation */}
        {mode === "confirm_delete" && (
          <div style={{ textAlign: "center", padding: "16px 0 8px" }}>
            <div style={{ width: 56, height: 56, borderRadius: "50%", backgroundColor: "rgba(255,69,58,0.12)", border: "1px solid rgba(255,69,58,0.2)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FF453A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>
              </svg>
            </div>
            <h2 style={{ margin: "0 0 8px", color: "white", ...TYPE.title }}>Delete Estimate?</h2>
            <p style={{ margin: "0 0 24px", color: "rgba(255,255,255,0.5)", ...TYPE.subhead, lineHeight: 1.5 }}>
              This will permanently remove the estimate for {est.client_name}.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setMode("view")} style={{ flex: 1, padding: "14px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "transparent", color: "rgba(255,255,255,0.4)", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
              <button onClick={onDelete} style={{ flex: 2, padding: "14px 0", borderRadius: 14, border: "none", backgroundColor: "#FF453A", color: "white", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Delete</button>
            </div>
          </div>
        )}

        {/* View mode */}
        {mode === "view" && (
          <>
            <div style={{ margin: "-8px 0 4px", display: "grid", gridTemplateColumns: "64px minmax(0, 1fr) 64px", alignItems: "center" }}>
              <button type="button" onClick={onClose} aria-label="Back" style={{ width: 44, height: 44, display: "flex", alignItems: "center", background: "none", border: "none", color: SIGNAL_GREEN, cursor: "pointer", padding: 0, marginLeft: -10 }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
              </button>
              <h2 style={{ margin: 0, color: "white", fontSize: 17, fontWeight: 750, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                Estimate{est.estimate_number ? ` #${est.estimate_number}` : ""}
              </h2>
              <button type="button" onClick={startEdit} disabled={!linesLoaded} style={{ justifySelf: "end", height: 44, background: "none", border: "none", color: SIGNAL_GREEN, opacity: linesLoaded ? 1 : 0.35, fontSize: 17, fontWeight: 600, cursor: linesLoaded ? "pointer" : "default", padding: 0 }}>Edit</button>
            </div>

            {/* The number first */}
            <div style={{ textAlign: "center", padding: "12px 0 22px" }}>
              <StatusBadge status={est.status} label={displayStatus.label} color={displayStatus.color} />
              {est.title?.trim() && (
                <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 15, marginTop: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{est.title}</div>
              )}
              <div style={{ color: "white", fontSize: 46, fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.1, marginTop: est.title?.trim() ? 4 : 12 }}>
                {totalDollars}<span style={{ fontSize: 26, color: "rgba(255,255,255,0.55)" }}>{totalCents}</span>
              </div>
              {heroNote && <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, marginTop: 4 }}>{heroNote}</div>}
            </div>

            {/* Customer */}
            <div style={cardStyle}>
              <button type="button" onClick={() => { startEdit(); setEditingCustomer(true) }} style={{ ...rowButtonStyle }}>
                <span style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#22302A", color: SIGNAL_GREEN, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, flexShrink: 0 }}>
                  {initialsOf(est.client_name)}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", color: "white", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{est.client_name || "Add customer"}</span>
                  {(normalizedEstimateAddress || est.client_phone || est.client_email) && (
                    <span style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {normalizedEstimateAddress || (est.client_phone ? formatPhoneDisplay(est.client_phone) : est.client_email)}
                    </span>
                  )}
                </span>
                <Chevron />
              </button>
              {(est.client_phone || est.client_email) && (
                <div style={{ display: "flex", gap: 8, padding: "0 16px 14px 68px" }}>
                  {est.client_phone && <a href={`tel:${est.client_phone}`} style={miniChipStyle}>Call</a>}
                  {est.client_phone && <a href={`sms:${est.client_phone}`} style={miniChipStyle}>Text</a>}
                  {est.client_email && <a href={`mailto:${est.client_email}`} style={miniChipStyle}>Email</a>}
                </div>
              )}
            </div>

            {/* Job */}
            <div style={{ ...cardStyle, marginTop: 10 }}>
              {est.job_id ? (
                <a href={`/photos?album=${est.job_id}`} style={{ ...rowButtonStyle, textDecoration: "none" }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: 13 }}>Job photos</span>
                    <span style={{ display: "block", color: "white", fontSize: 16, fontWeight: 600, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {jobs.find(j => j.id === est.job_id)?.name ?? "View job photos"}
                    </span>
                  </span>
                  <Chevron />
                </a>
              ) : (
                <>
                  <button type="button" onClick={() => setShowJobPicker(v => !v)} style={{ ...rowButtonStyle }}>
                    <span style={{ flex: 1, color: SIGNAL_GREEN, fontSize: 16, fontWeight: 600 }}>Attach to a job</span>
                    <Chevron />
                  </button>
                  {showJobPicker && (
                    <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                      <button onClick={handleCreateAndAttachJob} disabled={attachingJob} style={{ ...rowButtonStyle, color: SIGNAL_GREEN, fontSize: 15, fontWeight: 600 }}>
                        {attachingJob ? "Working..." : `+ New job for ${est.client_name || "this customer"}`}
                      </button>
                      {jobs.map(job => (
                        <button key={job.id} onClick={() => attachJob(job.id)} disabled={attachingJob} style={{ ...rowButtonStyle, borderTop: "1px solid rgba(255,255,255,0.07)", display: "block" }}>
                          <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: "white" }}>{job.name}</span>
                          {job.customer_name && job.customer_name !== job.name && (
                            <span style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.45)", marginTop: 2 }}>{job.customer_name}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {linesLoaded && (
              <JobStoryCard
                scope={est.scope ?? ""}
                measurements={est.measurements ?? ""}
                photos={jobStory?.photos ?? []}
                showPhotos={est.show_photos !== false}
                fromJob={Boolean(jobStory?.overview && est.scope?.trim() === jobStory.overview)}
                canEdit={statusAllowsEdit}
                onEdit={() => setStoryOpen(true)}
              />
            )}

            {/* Work */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "22px 4px 8px" }}>
              <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600 }}>Work</span>
              {canEditWork && (
                <button type="button" onClick={() => setAddWorkOpen(true)} style={{ background: "none", border: "none", color: SIGNAL_GREEN, fontSize: 15, fontWeight: 650, cursor: "pointer", padding: "4px 0" }}>+ Add</button>
              )}
            </div>
            {!linesLoaded ? (
              <div style={{ ...cardStyle, padding: "22px 18px", textAlign: "center", color: "rgba(255,255,255,0.55)", fontSize: 15 }}>
                {linesFailed ? "Couldn't load the work on this estimate. Close it and open it again." : "Loading the work…"}
              </div>
            ) : items.length === 0 ? (
              <div style={{ ...cardStyle, padding: "22px 18px", textAlign: "center" }}>
                <div style={{ color: "white", fontSize: 17, fontWeight: 700 }}>No work on this estimate yet</div>
                <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, marginTop: 4 }}>Add the work and Found adds up the total.</div>
                <button type="button" onClick={() => setAddWorkOpen(true)} style={{ marginTop: 14, minHeight: 46, padding: "0 22px", borderRadius: 14, border: "none", backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 15, fontWeight: 800, cursor: "pointer" }}>Add work</button>
              </div>
            ) : (
              <div style={cardStyle}>
                {items.map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderTop: i ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: "white", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.description}</div>
                      <span style={{ display: "block" }}><LineDetail item={item} /></span>
                    </div>
                    <div style={{ color: "white", fontSize: 16, fontWeight: 600, flexShrink: 0 }}>{fmt(item.quantity * item.unit_price)}</div>
                  </div>
                ))}
              </div>
            )}
            {canEditWork && items.length > 0 && (
              <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, padding: "8px 4px 0" }}>Tap Edit to change a line or add details to it.</div>
            )}

            {/* Totals */}
            {items.length > 0 && (
              <div style={{ ...cardStyle, marginTop: 12 }}>
                <div style={totalRowStyle}><span style={{ color: "rgba(255,255,255,0.6)" }}>Subtotal</span><span>{fmt(displaySubtotal)}</span></div>
                {displayTaxRate > 0 && (
                  <div style={{ ...totalRowStyle, borderTop: "1px solid rgba(255,255,255,0.07)" }}><span style={{ color: "rgba(255,255,255,0.6)" }}>Tax {taxInputFromRate(displayTaxRate)}%</span><span>{fmt(displayTaxAmount)}</span></div>
                )}
                {paidAmount(est) > 0 && (
                  <div style={{ ...totalRowStyle, borderTop: "1px solid rgba(255,255,255,0.07)" }}><span style={{ color: "rgba(255,255,255,0.6)" }}>Paid so far</span><span style={{ color: SIGNAL_GREEN }}>{fmt(paidAmount(est))}</span></div>
                )}
              </div>
            )}

            {saveError && (
              <div style={{ marginTop: 12, padding: "11px 14px", borderRadius: 12, backgroundColor: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.18)", color: "#FF453A", fontSize: 13 }}>{saveError}</div>
            )}

            {est.status === "accepted" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "22px 0" }}>
                <div style={{ padding: "2px 0 4px" }}>
                  <div style={{ color: displayStatus.color, fontSize: 14, fontWeight: 780, marginBottom: 5 }}>{displayStatus.label}</div>
                  <div style={{ color: "rgba(255,255,255,0.42)", fontSize: 13, lineHeight: 1.45 }}>
                    {displayStatus.detail ?? (est.accepted_at ? `Accepted ${new Date(est.accepted_at).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}` : "Estimate accepted")}
                    {displayStatus.detail && est.accepted_at ? ` - ${new Date(est.accepted_at).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}` : ""}
                  </div>
                </div>

                <button onClick={copyLink} style={{
                  width: "100%", padding: "14px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.1)",
                  backgroundColor: "rgba(255,255,255,0.035)", color: "rgba(255,255,255,0.72)",
                  fontSize: 14, fontWeight: 760, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
                  </svg>
                  {copied ? "Copied" : "Copy estimate link"}
                </button>

                {paymentStillDue && companyStripeReady && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <button
                      onClick={handlePaymentLinkSend}
                      disabled={!est.client_email || sending === "payment_link"}
                      style={{
                        width: "100%", padding: "15px 0", borderRadius: 14,
                        border: `1px solid ${SIGNAL_GREEN}33`,
                        backgroundColor: est.client_email ? "rgba(48,209,88,0.12)" : "rgba(255,255,255,0.05)",
                        color: est.client_email ? SIGNAL_GREEN : "rgba(255,255,255,0.28)",
                        fontSize: 15, fontWeight: 800, cursor: est.client_email && sending !== "payment_link" ? "pointer" : "default",
                      }}
                    >
                      {sending === "payment_link" ? "Sending..." : est.payment_link_sent_at ? "Resend Payment Request" : hasPartialPayment ? "Collect Remaining Balance" : "Send Payment Request"}
                    </button>
                    {!est.client_email && (
                      <div style={{ color: "rgba(255,255,255,0.38)", fontSize: 12, lineHeight: 1.45, textAlign: "center" }}>Add an email to send a payment link.</div>
                    )}
                    {est.payment_link_sent_at && !sendError && (
                      <div style={{ color: "rgba(255,255,255,0.48)", fontSize: 12, lineHeight: 1.45, textAlign: "center" }}>Payment request sent. We emailed {est.client_name} a link to pay the remaining balance.</div>
                    )}
                    {sendError && (
                      <div style={{ padding: "11px 14px", borderRadius: 12, backgroundColor: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.18)", color: "#FF453A", fontSize: 13, lineHeight: 1.45 }}>{sendError}</div>
                    )}
                  </div>
                )}

                {paymentStillDue && !companyStripeReady && (
                  <div style={{ padding: "12px 0 0", borderTop: "1px solid rgba(255,255,255,0.07)", display: "grid", gridTemplateColumns: "minmax(0, 1fr) 142px", alignItems: "center", gap: 12 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: "rgba(255,255,255,0.82)", fontSize: 13, fontWeight: 760, marginBottom: 2 }}>Online payments</div>
                      <div style={{ color: "rgba(255,255,255,0.46)", fontSize: 12, lineHeight: 1.45 }}>Secure setup takes a few minutes. You will leave Found briefly, then come right back.</div>
                    </div>
                    <PaymentSetupButton returnTo={`/estimates?estimate=${est.id}`} variant="subtle" compact businessName={companyName}>Continue</PaymentSetupButton>
                  </div>
                )}
              </div>
            )}

            {est.status === "declined" && (
              <div style={{ padding: "14px 18px", borderRadius: 16, backgroundColor: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.2)", textAlign: "center" }}>
                <div style={{ color: "#FF453A", fontSize: 14, fontWeight: 700 }}>Estimate Declined</div>
              </div>
            )}

            <div style={{ height: 22 }} />
            {/* Activity timeline */}
            <ActivityTimeline estimate={est} />

            <div style={{ marginTop: 26, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.05)", textAlign: "center" }}>
              <button onClick={() => setMode("confirm_delete")} style={{ border: "none", backgroundColor: "transparent", color: "rgba(255,69,58,0.54)", fontSize: 13, fontWeight: 700, cursor: "pointer", padding: "6px 10px" }}>Delete estimate</button>
            </div>

            {(est.status === "draft" || est.status === "sent" || est.status === "viewed") && (
              <div style={{ position: "sticky", bottom: "calc(-36px - env(safe-area-inset-bottom, 0px))", margin: "18px -22px 0", padding: "30px 22px calc(env(safe-area-inset-bottom, 0px) + 18px)", background: `linear-gradient(180deg, rgba(8,10,9,0), ${FOUND_BLACK} 26px)`, zIndex: 2 }}>
                {canSendEstimate && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, padding: "0 2px 12px" }}>
                    <span style={{ color: "rgba(255,255,255,0.72)", fontSize: 16 }}>Total</span>
                    <span style={{ color: "white", fontSize: 22, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{fmt(displayTotal)}</span>
                  </div>
                )}
                <button onClick={() => canSendEstimate && setMode("send_options")} disabled={!canSendEstimate} style={{ width: "100%", minHeight: 56, borderRadius: 16, border: "none", backgroundColor: canSendEstimate ? SIGNAL_GREEN : "rgba(255,255,255,0.08)", color: canSendEstimate ? FOUND_BLACK : "rgba(255,255,255,0.3)", fontSize: 17, fontWeight: 800, cursor: canSendEstimate ? "pointer" : "default" }}>
                  {!canSendEstimate ? "Add work before sending" : est.status === "draft" ? "Review & send" : "Review & resend"}
                </button>
              </div>
            )}
          </>
        )}

        {/* Edit mode */}
        {mode === "edit" && (
          <>
            <div style={{ margin: "-8px 0 14px", display: "grid", gridTemplateColumns: "72px minmax(0, 1fr) 72px", alignItems: "center" }}>
              <button type="button" onClick={() => returnToJob ? onClose() : setMode("view")} style={{ height: 44, background: "none", border: "none", color: SIGNAL_GREEN, fontSize: 17, fontWeight: 600, cursor: "pointer", padding: 0, textAlign: "left" }}>Cancel</button>
              <h2 style={{ margin: 0, color: "white", fontSize: 17, fontWeight: 750, textAlign: "center" }}>Edit estimate</h2>
              <span aria-hidden="true" />
            </div>

            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600, padding: "0 4px 8px" }}>Customer</div>
            {!editingCustomer && editName.trim() ? (
              <div style={cardStyle}>
                <button type="button" onClick={() => setEditingCustomer(true)} style={rowButtonStyle}>
                  <span style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#22302A", color: SIGNAL_GREEN, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, flexShrink: 0 }}>{initialsOf(editName)}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", color: "white", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{editName}</span>
                    {(editAddress || editPhone || editEmail) && (
                      <span style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{editAddress || (editPhone ? formatPhoneDisplay(editPhone) : editEmail)}</span>
                    )}
                  </span>
                  <span style={{ color: SIGNAL_GREEN, fontSize: 15, fontWeight: 600, flexShrink: 0 }}>Edit</span>
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Full name *" style={inputStyle} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input value={editPhone} onChange={e => setEditPhone(e.target.value)} type="tel" placeholder="Phone" style={inputStyle} />
                  <input value={editEmail} onChange={e => setEditEmail(e.target.value)} type="email" placeholder="Email" style={inputStyle} />
                </div>
                <PlacesInput value={editAddress} onChange={setEditAddress} locationBias={locationBias} placeholder="Job address" style={inputStyle} />
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "22px 4px 8px" }}>
              <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600 }}>Work{editItems.length > 0 ? ` · ${editItems.length}` : ""}</span>
              <button type="button" onClick={() => setAddWorkOpen(true)} style={{ background: "none", border: "none", color: SIGNAL_GREEN, fontSize: 15, fontWeight: 650, cursor: "pointer", padding: "4px 0" }}>+ Add</button>
            </div>
            <div style={cardStyle}>
              {editItems.length === 0 && (
                <button type="button" onClick={() => setAddWorkOpen(true)} style={{ ...rowButtonStyle, color: SIGNAL_GREEN, fontSize: 16, fontWeight: 600 }}>Add the first work item</button>
              )}
              {editItems.map((item, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 12px 12px 16px", borderTop: i ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
                  <button type="button" onClick={() => setEditWorkIndex(i)} style={{ flex: 1, minWidth: 0, background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", color: "white" }}>
                    <span style={{ display: "block", color: "white", fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.description}</span>
                    <LineDetail item={item} />
                  </button>
                  <div style={{ color: "white", fontSize: 16, fontWeight: 600, flexShrink: 0 }}>{fmt(item.quantity * item.unit_price)}</div>
                  <button type="button" onClick={() => removeEditItem(i)} aria-label={`Remove ${item.description}`} style={{ width: 36, height: 36, borderRadius: 18, border: "none", backgroundColor: "rgba(255,69,58,0.12)", color: "#FF6B61", fontSize: 20, lineHeight: 1, cursor: "pointer", flexShrink: 0 }}>−</button>
                </div>
              ))}
            </div>

            <div style={{ ...cardStyle, marginTop: 12 }}>
              <div style={{ ...totalRowStyle, alignItems: "center" }}>
                <span style={{ color: "rgba(255,255,255,0.6)" }}>Tax</span>
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input type="text" inputMode="decimal" value={editTaxInput} onChange={e => handleEditTaxInput(e.target.value)} placeholder="0" aria-label="Tax rate percent" style={{ width: 70, padding: "6px 10px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.06)", color: "white", fontSize: 16, textAlign: "right", outline: "none" }} />
                  <span style={{ color: "rgba(255,255,255,0.5)" }}>%</span>
                </span>
              </div>
              <div style={{ ...totalRowStyle, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                <span style={{ color: "white", fontWeight: 700 }}>Total</span>
                <span style={{ color: "white", fontWeight: 800, fontSize: 18 }}>{fmt(editTotal)}</span>
              </div>
            </div>

            {saveError && (
              <div style={{ marginTop: 12, padding: "11px 14px", borderRadius: 12, backgroundColor: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.18)", color: "#FF453A", fontSize: 13 }}>{saveError}</div>
            )}
            <div style={{ position: "sticky", bottom: "calc(-36px - env(safe-area-inset-bottom, 0px))", margin: "18px -22px 0", padding: "12px 22px calc(env(safe-area-inset-bottom, 0px) + 18px)", background: `linear-gradient(180deg, rgba(8,10,9,0), ${FOUND_BLACK} 26%)` }}>
              <button onClick={handleSaveEdit} disabled={saving || !editName.trim()} style={{ width: "100%", minHeight: 56, borderRadius: 16, border: "none", backgroundColor: editName.trim() ? SIGNAL_GREEN : "rgba(255,255,255,0.08)", color: editName.trim() ? FOUND_BLACK : "rgba(255,255,255,0.3)", fontSize: 17, fontWeight: 800, cursor: editName.trim() ? "pointer" : "default" }}>
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </>
        )}
      </div>
      {addWorkOpen && (
        <AddWorkPage
          rateSheet={rateSheet}
          baseSubtotal={mode === "edit" ? editSubtotal : displaySubtotal}
          taxRate={mode === "edit" ? editTax : displayTaxRate}
          onClose={() => setAddWorkOpen(false)}
          onAdd={item => mode === "edit" ? addEditItem(item) : addItemFromView(item)}
        />
      )}
      {editWorkIndex !== null && editItems[editWorkIndex] && (
        <AddWorkPage
          rateSheet={rateSheet}
          initial={editItems[editWorkIndex]}
          baseSubtotal={editSubtotal}
          taxRate={editTax}
          onClose={() => setEditWorkIndex(null)}
          onAdd={item => { const index = editWorkIndex; setEditItems(prev => prev.map((it, i) => i === index ? { ...it, ...item } : it)) }}
          onRemove={() => { const index = editWorkIndex; removeEditItem(index); setEditWorkIndex(null) }}
        />
      )}
      {storyOpen && (
        <StoryEditorPage
          initialScope={est.scope ?? ""}
          initialMeasurements={est.measurements ?? ""}
          initialShowPhotos={est.show_photos !== false}
          jobStory={jobStory}
          onSave={saveStory}
          onClose={() => setStoryOpen(false)}
        />
      )}
    </>
  )
}

const cardStyle: React.CSSProperties = { backgroundColor: "#141816", borderRadius: 16, overflow: "hidden" }
const rowButtonStyle: React.CSSProperties = { width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", border: "none", background: "none", textAlign: "left", cursor: "pointer", color: "white", boxSizing: "border-box" }
const totalRowStyle: React.CSSProperties = { display: "flex", justifyContent: "space-between", gap: 12, padding: "13px 16px", fontSize: 15, color: "white" }
const miniChipStyle: React.CSSProperties = { padding: "6px 12px", borderRadius: 999, backgroundColor: "rgba(50,208,116,0.12)", color: SIGNAL_GREEN, fontSize: 13, fontWeight: 650, textDecoration: "none" }

function Chevron() {
  return (
    <svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true"><polyline points="1.5 1.5 7.5 7.5 1.5 13.5" /></svg>
  )
}

function initialsOf(name: string | null | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  return ((parts[0][0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] ?? "" : "")).toUpperCase()
}

function capitalize(value: string) {
  return value ? value[0].toUpperCase() + value.slice(1) : value
}

function lineMeta(item: LineItem) {
  const parts: string[] = []
  if (item.category) parts.push(capitalize(item.category))
  if (Number(item.quantity) !== 1) parts.push(`${item.quantity}${item.unit ? ` ${item.unit}` : ""} × ${fmt(item.unit_price)}`)
  return parts.join(" · ")
}

// Under a work line: its details for the customer, then type and quantity.
function LineDetail({ item }: { item: LineItem }) {
  const meta = lineMeta(item)
  const detail = item.detail?.trim()
  if (!detail && !meta) return null
  return (
    <>
      {detail && <span style={{ display: "-webkit-box", color: "rgba(255,255,255,0.62)", fontSize: 13, lineHeight: 1.4, marginTop: 3, WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" } as React.CSSProperties}>{detail}</span>}
      {meta && <span style={{ display: "block", color: "rgba(255,255,255,0.42)", fontSize: 12, marginTop: 3 }}>{meta}</span>}
    </>
  )
}

const WORK_KINDS = [
  { value: "labor", label: "Labor" },
  { value: "materials", label: "Materials" },
  { value: "equipment", label: "Equipment" },
]

// Adding one line of work is its own full page (no slide-ups).
function AddWorkPage({ rateSheet, initial, offerSaveToServices, onAdd, onSaveToServices, onRemove, onClose, baseSubtotal, taxRate = 0 }: {
  rateSheet: RateSheetItem[]
  // Subtotal of the estimate as it stands, for the "New total" line.
  baseSubtotal?: number
  taxRate?: number
  initial?: LineItem
  offerSaveToServices?: boolean
  onAdd: (item: LineItem) => Promise<void> | void
  onSaveToServices?: (item: RateSheetItem) => void
  onRemove?: () => void
  onClose: () => void
}) {
  const [saveToServices, setSaveToServices] = useState(true)
  const [desc, setDesc] = useState(initial?.description ?? "")
  const [detail, setDetail] = useState(initial?.detail ?? "")
  const [qty, setQty] = useState(Number(initial?.quantity) || 1)
  const [qtyInput, setQtyInput] = useState(String(Number(initial?.quantity) || 1))
  const [unit, setUnit] = useState(initial?.unit ?? "")
  const [price, setPrice] = useState(initial ? String(initial.unit_price) : "")
  const [kind, setKind] = useState((initial?.category || "labor").toLowerCase())
  const [saving, setSaving] = useState(false)
  const priceNumber = Number(price.replace(/[$,]/g, "")) || 0
  const ready = desc.trim().length > 0 && priceNumber > 0 && qty > 0
  const initialLine = initial ? Number(initial.quantity) * Number(initial.unit_price) : 0
  const newTotal = baseSubtotal === undefined ? null : (baseSubtotal - initialLine + qty * priceNumber) * (1 + taxRate)

  function setQuantity(next: number) {
    const value = Math.max(1, Math.round(next * 100) / 100)
    setQty(value)
    setQtyInput(String(value))
  }

  function pick(item: RateSheetItem) {
    setDesc(item.description)
    setDetail(item.detail ?? "")
    setUnit(item.unit ?? "")
    setPrice(String(item.unit_price ?? ""))
    if (item.category) setKind(item.category.toLowerCase())
  }

  async function add() {
    if (!ready || saving) return
    setSaving(true)
    try {
      const cleanDetail = detail.trim()
      await onAdd({ description: desc.trim(), detail: cleanDetail || null, quantity: qty, unit, unit_price: priceNumber, category: kind })
      if (offerSaveToServices && saveToServices && onSaveToServices) onSaveToServices({ description: desc.trim(), ...(cleanDetail ? { detail: cleanDetail } : {}), unit, unit_price: priceNumber, category: kind })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const chip = (active: boolean): React.CSSProperties => ({ padding: "8px 13px", borderRadius: 999, border: "none", backgroundColor: active ? "rgba(50,208,116,0.16)" : "#141816", color: active ? SIGNAL_GREEN : "rgba(255,255,255,0.75)", fontSize: 14, fontWeight: 600, cursor: "pointer" })
  const stepper: React.CSSProperties = { width: 34, height: 34, borderRadius: 17, border: "none", backgroundColor: "#22302A", color: SIGNAL_GREEN, fontSize: 20, lineHeight: 1, cursor: "pointer" }

  return (
    <div role="dialog" aria-modal="true" aria-label={initial ? "Edit work" : "Add work"} style={{ position: "fixed", inset: 0, zIndex: 90, backgroundColor: FOUND_BLACK, overflowY: "auto", overscrollBehavior: "contain", padding: "calc(env(safe-area-inset-top, 0px) + 6px) 22px calc(env(safe-area-inset-bottom, 0px) + 120px)" } as React.CSSProperties}>
      <div style={{ display: "grid", gridTemplateColumns: "72px minmax(0, 1fr) 72px", alignItems: "center" }}>
        <button type="button" onClick={onClose} style={{ height: 44, background: "none", border: "none", color: SIGNAL_GREEN, fontSize: 17, fontWeight: 600, cursor: "pointer", padding: 0, textAlign: "left" }}>Cancel</button>
        <h2 style={{ margin: 0, color: "white", fontSize: 17, fontWeight: 750, textAlign: "center" }}>{initial ? "Edit work" : "Add work"}</h2>
        <span aria-hidden="true" />
      </div>

      <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600, padding: "18px 4px 8px" }}>What&apos;s the work?</div>
      <input
        autoFocus={!initial}
        value={desc}
        onChange={e => setDesc(e.target.value)}
        placeholder="e.g. Install ceiling speakers"
        style={{ width: "100%", boxSizing: "border-box", padding: "16px", borderRadius: 16, border: "none", backgroundColor: "#141816", color: "white", fontSize: 18, fontWeight: 600, outline: "none" }}
      />
      {rateSheet.length > 0 && (
        <>
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600, padding: "16px 4px 8px" }}>From my services</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {rateSheet.map((item, i) => (
              <button key={i} type="button" onClick={() => pick(item)} style={chip(desc === item.description)}>{item.description}</button>
            ))}
          </div>
        </>
      )}
      <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600, padding: "16px 4px 8px" }}>Details the customer sees</div>
      <textarea
        value={detail}
        onChange={e => setDetail(e.target.value)}
        rows={3}
        maxLength={1000}
        placeholder="e.g. 7 in-wall speakers and 2 subwoofers, wiring hidden in the walls"
        aria-label="Details the customer sees"
        style={{ width: "100%", boxSizing: "border-box", padding: "14px 16px", borderRadius: 16, border: "none", backgroundColor: "#141816", color: "white", fontSize: 16, lineHeight: 1.45, outline: "none", resize: "none", fontFamily: "inherit" }}
      />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 14 }}>
        {WORK_KINDS.map(k => (
          <button key={k.value} type="button" onClick={() => setKind(k.value)} style={chip(kind === k.value)}>{k.label}</button>
        ))}
      </div>

      <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, fontWeight: 600, padding: "22px 4px 8px" }}>Price</div>
      <div style={cardStyle}>
        <div style={{ ...totalRowStyle, alignItems: "center", fontSize: 16 }}>
          <span style={{ color: "rgba(255,255,255,0.6)" }}>Quantity</span>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button type="button" aria-label="Less" onClick={() => setQuantity(qty - 1)} style={stepper}>−</button>
            <input
              type="text" inputMode="decimal" value={qtyInput} aria-label="Quantity"
              onChange={e => { setQtyInput(e.target.value); const n = Number(e.target.value); if (Number.isFinite(n) && n > 0) setQty(n) }}
              onBlur={() => setQtyInput(String(qty))}
              style={{ width: 48, background: "none", border: "none", color: "white", fontSize: 17, fontWeight: 700, textAlign: "center", outline: "none" }}
            />
            <button type="button" aria-label="More" onClick={() => setQuantity(qty + 1)} style={stepper}>+</button>
          </span>
        </div>
        <div style={{ ...totalRowStyle, alignItems: "center", fontSize: 16, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <span style={{ color: "rgba(255,255,255,0.6)" }}>Unit</span>
          <select value={unit} onChange={e => setUnit(e.target.value)} aria-label="Unit" style={{ background: "none", border: "none", color: "white", fontSize: 16, textAlign: "right", outline: "none", appearance: "none", cursor: "pointer" }}>
            {UNIT_OPTIONS.map(opt => <option key={opt.value} value={opt.value} style={{ color: "#111" }}>{opt.label}</option>)}
          </select>
        </div>
        <div style={{ ...totalRowStyle, alignItems: "center", fontSize: 16, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <span style={{ color: "rgba(255,255,255,0.6)" }}>Price{unit ? ` per ${unit}` : " each"}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 2 }}>
            <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 17 }}>$</span>
            <input type="text" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00" aria-label="Price" style={{ width: 110, background: "none", border: "none", color: "white", fontSize: 17, fontWeight: 600, textAlign: "right", outline: "none" }} />
          </span>
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: 26, color: "rgba(255,255,255,0.5)", fontSize: 14 }}>Line total</div>
      <div style={{ textAlign: "center", color: "white", fontSize: 34, fontWeight: 800, letterSpacing: "-0.03em" }}>{fmt(qty * priceNumber)}</div>
      {offerSaveToServices && onSaveToServices && (
        <button type="button" onClick={() => setSaveToServices(v => !v)} aria-pressed={saveToServices} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", marginTop: 24, padding: "14px 16px", borderRadius: 16, border: "none", backgroundColor: "#141816", color: "white", fontSize: 16, textAlign: "left", cursor: "pointer" }}>
          <span style={{ width: 24, height: 24, borderRadius: 7, flexShrink: 0, border: saveToServices ? "none" : "1.7px solid rgba(255,255,255,0.3)", backgroundColor: saveToServices ? SIGNAL_GREEN : "transparent", color: FOUND_BLACK, fontSize: 13, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }} aria-hidden="true">{saveToServices ? "✓" : ""}</span>
          <span style={{ flex: 1 }}>
            <span style={{ display: "block", fontWeight: 600 }}>Save to my services</span>
            <span style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 2 }}>Name, details and price. Next time it&apos;s one tap</span>
          </span>
        </button>
      )}
      {onRemove && (
        <button type="button" onClick={onRemove} style={{ display: "block", margin: "22px auto 0", background: "none", border: "none", color: "#FF453A", fontSize: 16, fontWeight: 600, cursor: "pointer", padding: "8px 0" }}>Remove this work</button>
      )}

      <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, padding: "30px 22px calc(env(safe-area-inset-bottom, 0px) + 18px)", background: `linear-gradient(180deg, rgba(8,10,9,0), ${FOUND_BLACK} 26px)` }}>
        {newTotal !== null && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, padding: "0 2px 12px" }}>
            <span style={{ color: "rgba(255,255,255,0.72)", fontSize: 16 }}>New total</span>
            <span style={{ color: "white", fontSize: 22, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{fmt(newTotal)}</span>
          </div>
        )}
        <button type="button" onClick={add} disabled={!ready || saving} style={{ width: "100%", minHeight: 56, borderRadius: 16, border: "none", backgroundColor: ready ? SIGNAL_GREEN : "rgba(255,255,255,0.08)", color: ready ? FOUND_BLACK : "rgba(255,255,255,0.3)", fontSize: 17, fontWeight: 800, cursor: ready ? "pointer" : "default" }}>
          {saving ? (initial ? "Saving..." : "Adding...") : initial ? "Save" : "Add to estimate"}
        </button>
      </div>
    </div>
  )
}

// ── About this job ───────────────────────────────────────────────────────────

type JobStoryPhoto = { id: string; url: string; thumb: string }
type JobStoryData = { name: string | null; overview: string | null; measurements: string | null; photos: JobStoryPhoto[] }

// The linked job's notes and photos.
function useJobStory(jobId: string | null | undefined) {
  const [story, setStory] = useState<JobStoryData | null>(null)
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  useEffect(() => {
    if (!jobId) return
    let cancelled = false
    fetch(`/api/estimates/job-story?job_id=${encodeURIComponent(jobId)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!cancelled) { setStory(d?.story ?? null); setLoadedFor(jobId) } })
      .catch(() => { if (!cancelled) { setStory(null); setLoadedFor(jobId) } })
    return () => { cancelled = true }
  }, [jobId])
  return jobId && loadedFor === jobId ? story : null
}

function measurementChips(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(/\n|;|,(?![^(]*\))/)
    .map(s => s.trim().replace(/^[-•*]\s*/, ""))
    .filter(Boolean)
    .slice(0, 12)
}

function JobStoryCard({ scope, measurements, photos, showPhotos, fromJob, canEdit, onEdit }: {
  scope: string
  measurements: string
  photos: JobStoryPhoto[]
  showPhotos: boolean
  fromJob: boolean
  canEdit: boolean
  onEdit: () => void
}) {
  const chips = measurementChips(measurements)
  const shownPhotos = showPhotos ? photos : []
  const empty = !scope.trim() && chips.length === 0 && shownPhotos.length === 0
  if (empty && !canEdit) return null
  if (empty) {
    return (
      <button type="button" onClick={onEdit} style={{ ...cardStyle, ...rowButtonStyle, marginTop: 10, borderRadius: 16, backgroundColor: "#141816", alignItems: "flex-start" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", color: SIGNAL_GREEN, fontSize: 16, fontWeight: 650 }}>+ About this job</span>
          <span style={{ display: "block", color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 3, lineHeight: 1.4 }}>What you&apos;re doing, measurements and photos. Your customer sees this first.</span>
        </span>
      </button>
    )
  }
  const extra = shownPhotos.length - 4
  return (
    <div style={{ ...cardStyle, marginTop: 10, padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ flex: 1, color: "white", fontSize: 16, fontWeight: 700 }}>About this job</span>
        {fromJob && <span style={{ color: SIGNAL_GREEN, backgroundColor: "rgba(50,208,116,0.12)", fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 999 }}>From your job notes</span>}
        {canEdit && <button type="button" onClick={onEdit} style={{ background: "none", border: "none", color: SIGNAL_GREEN, fontSize: 15, fontWeight: 600, cursor: "pointer", padding: "2px 0 2px 6px" }}>Edit</button>}
      </div>
      {scope.trim() && (
        <div style={{ color: "rgba(255,255,255,0.78)", fontSize: 15, lineHeight: 1.5, marginTop: 8, whiteSpace: "pre-wrap", display: "-webkit-box", WebkitLineClamp: 5, WebkitBoxOrient: "vertical", overflow: "hidden" } as React.CSSProperties}>{scope.trim()}</div>
      )}
      {shownPhotos.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginTop: 12 }}>
          {shownPhotos.slice(0, 4).map((p, i) => (
            <div key={p.id} style={{ position: "relative", aspectRatio: "1", borderRadius: 10, overflow: "hidden", backgroundColor: "#22302A" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.thumb} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              {i === 3 && extra > 0 && (
                <span style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", color: "white", fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>+{extra}</span>
              )}
            </div>
          ))}
        </div>
      )}
      {chips.length > 0 && (
        <>
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, fontWeight: 600, marginTop: 14 }}>Measurements</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
            {chips.map((c, i) => <span key={i} style={{ backgroundColor: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.85)", fontSize: 13, fontWeight: 600, padding: "6px 10px", borderRadius: 999 }}>{c}</span>)}
          </div>
        </>
      )}
    </div>
  )
}

// Its own full page (no slide-ups): what the job is, measurements, and the photos switch.
function StoryEditorPage({ initialScope, initialMeasurements, initialShowPhotos, jobStory, onSave, onClose }: {
  initialScope: string
  initialMeasurements: string
  initialShowPhotos: boolean
  jobStory: JobStoryData | null
  onSave: (v: { scope: string; measurements: string; showPhotos: boolean }) => Promise<void> | void
  onClose: () => void
}) {
  const [scope, setScope] = useState(initialScope)
  const [measurements, setMeasurements] = useState(initialMeasurements)
  const [showPhotos, setShowPhotos] = useState(initialShowPhotos)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const photoCount = jobStory?.photos.length ?? 0
  const canUseJobNotes = Boolean(jobStory && ((jobStory.overview && jobStory.overview !== scope.trim()) || (jobStory.measurements && jobStory.measurements !== measurements.trim())))

  async function save() {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await onSave({ scope, measurements, showPhotos })
      onClose()
    } catch {
      setError("Couldn't save. Check your connection and try again.")
      setSaving(false)
    }
  }

  const area: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "14px 16px", borderRadius: 16, border: "none", backgroundColor: "#141816", color: "white", fontSize: 16, lineHeight: 1.5, outline: "none", resize: "none", fontFamily: "inherit" }

  return (
    <div role="dialog" aria-modal="true" aria-label="About this job" style={fullPageStyle(95)}>
      <PageTop left={<button type="button" onClick={onClose} style={topTextButton()}>Cancel</button>} title="About this job" right={<button type="button" onClick={save} disabled={saving} style={topTextButton(!saving)}>{saving ? "Saving…" : "Save"}</button>} />
      <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, lineHeight: 1.45, padding: "6px 4px 0" }}>Your customer sees this at the top of the estimate, before the price.</div>

      {canUseJobNotes && (
        <button type="button" onClick={() => { if (jobStory?.overview) setScope(jobStory.overview); if (jobStory?.measurements) setMeasurements(jobStory.measurements) }} style={{ ...cardStyle, ...rowButtonStyle, marginTop: 14, borderRadius: 16, backgroundColor: "rgba(50,208,116,0.1)", color: SIGNAL_GREEN, fontSize: 15, fontWeight: 650 }}>
          Use the notes from {jobStory?.name ? `“${jobStory.name}”` : "the job"}
        </button>
      )}

      <div style={sectionLabelStyle}>What you&apos;re doing</div>
      <textarea value={scope} onChange={e => setScope(e.target.value)} rows={6} maxLength={4000} placeholder="e.g. Turn the bonus room into a home theater: 7.2 surround sound, a 120-inch screen and dimmable lights." aria-label="What you're doing" style={area} />

      <div style={sectionLabelStyle}>Measurements</div>
      <textarea value={measurements} onChange={e => setMeasurements(e.target.value)} rows={3} maxLength={1000} placeholder={"e.g. Room 18 × 22 ft\nCeiling 9 ft"} aria-label="Measurements" style={area} />
      <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, padding: "8px 4px 0" }}>One per line. Each shows as its own tag.</div>

      {photoCount > 0 && (
        <>
          <div style={sectionLabelStyle}>Photos</div>
          <button type="button" onClick={() => setShowPhotos(v => !v)} role="switch" aria-checked={showPhotos} style={{ ...cardStyle, ...rowButtonStyle, borderRadius: 16, backgroundColor: "#141816" }}>
            <RowText title="Show job photos" sub={`${photoCount} photo${photoCount === 1 ? "" : "s"} from the job`} />
            <span style={{ width: 51, height: 31, borderRadius: 16, backgroundColor: showPhotos ? SIGNAL_GREEN : "rgba(255,255,255,0.16)", position: "relative", flexShrink: 0, transition: "background-color 0.2s" }} aria-hidden="true">
              <span style={{ position: "absolute", top: 2, left: showPhotos ? 22 : 2, width: 27, height: 27, borderRadius: 14, backgroundColor: "white", transition: "left 0.2s" }} />
            </span>
          </button>
        </>
      )}

      {error && <div style={{ marginTop: 14, padding: "11px 14px", borderRadius: 12, backgroundColor: "rgba(255,69,58,0.08)", border: "1px solid rgba(255,69,58,0.18)", color: "#FF453A", fontSize: 13 }}>{error}</div>}
    </div>
  )
}

// ── Activity Timeline ─────────────────────────────────────────────────────────

function ActivityTimeline({ estimate: est }: { estimate: Estimate }) {
  type Event = { label: string; time: string | null; color: string; icon: React.ReactNode }
  const events: Event[] = []

  const iconProps = { width: 12, height: 12, viewBox: "0 0 24 24", fill: "none", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }

  events.push({
    label: "Estimate created",
    time: est.created_at,
    color: "rgba(255,255,255,0.3)",
    icon: <svg {...iconProps} stroke="rgba(255,255,255,0.3)"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  })

  if (est.email_sent_at) {
    events.push({
      label: `Emailed to ${est.client_email ?? "client"}`,
      time: est.email_sent_at,
      color: "rgba(255,255,255,0.34)",
      icon: <svg {...iconProps} stroke="rgba(255,255,255,0.34)"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
    })
  }

  if (est.sent_at && !est.email_sent_at) {
    events.push({
      label: "Sent via link or text",
      time: est.sent_at,
      color: "rgba(255,255,255,0.4)",
      icon: <svg {...iconProps} stroke="rgba(255,255,255,0.4)"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
    })
  }

  if (est.viewed_at || (est.status === "viewed" || est.status === "accepted")) {
    events.push({
      label: `Opened by ${est.client_first_name ?? est.client_name ?? "client"}`,
      time: est.viewed_at,
      color: "rgba(255,255,255,0.34)",
      icon: <svg {...iconProps} stroke="rgba(255,255,255,0.34)"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
    })
  }

  if (est.accepted_at) {
    events.push({
      label: "Estimate accepted",
      time: est.accepted_at,
      color: "#30D158",
      icon: <svg {...iconProps} stroke="#30D158"><polyline points="20 6 9 17 4 12"/></svg>,
    })
  }

  if (est.deposit_paid_at) {
    events.push({
      label: `Deposit paid${est.deposit_amount ? ` - ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(est.deposit_amount)}` : ""}`,
      time: est.deposit_paid_at,
      color: "#30D158",
      icon: <svg {...iconProps} stroke="#30D158"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    })
  }

  if (events.length <= 1) return null

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 650, color: "rgba(255,255,255,0.24)", marginBottom: 14 }}>Activity</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {events.map((ev, i) => (
          <div key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
            {/* Line + dot column */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 20, flexShrink: 0 }}>
              <div style={{ width: 20, height: 20, borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.025)", border: `1px solid ${ev.color}33`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {ev.icon}
              </div>
              {i < events.length - 1 && (
                <div style={{ width: 1, flex: 1, minHeight: 18, backgroundColor: "rgba(255,255,255,0.07)", margin: "3px 0" }} />
              )}
            </div>
            {/* Content */}
            <div style={{ paddingBottom: i < events.length - 1 ? 18 : 0, paddingTop: 2, flex: 1 }}>
              <div style={{ color: "rgba(255,255,255,0.62)", fontSize: 13, fontWeight: 600 }}>{ev.label}</div>
              {ev.time && (
                <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 12, marginTop: 2 }}>
                  {new Date(ev.time).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  {" at "}
                  {new Date(ev.time).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Rate Sheet Manager ────────────────────────────────────────────────────────

function RateSheetManager({ items, onChange, onClose }: {
  items: RateSheetItem[]
  onChange: (items: RateSheetItem[]) => void
  onClose: () => void
}) {
  const [local, setLocal] = useState<RateSheetItem[]>(items)
  const [saving, setSaving] = useState(false)
  const [adding, setAdding] = useState(false)
  const [desc, setDesc] = useState("")
  const [unit, setUnit] = useState("")
  const [price, setPrice] = useState("")
  const [cat, setCat] = useState("labor")

  function addItem() {
    if (!desc.trim() || !price) return
    setLocal(prev => [...prev, { description: desc.trim(), unit: unit.trim(), unit_price: Number(price) || 0, category: cat }])
    setDesc(""); setUnit(""); setPrice(""); setAdding(false)
  }

  async function handleSave() {
    setSaving(true)
    await fetch("/api/rate-sheet", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: local }) })
    onChange(local)
    setSaving(false)
    onClose()
  }

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [])

  const catLabel = (c: string) => c.charAt(0).toUpperCase() + c.slice(1)

  // Full-screen page (Dec 11 no-slide-ups rule).
  return (
    <div role="dialog" aria-modal="true" aria-label="My services" style={{ position: "fixed", inset: 0, zIndex: 90, backgroundColor: "#080A09", color: "white", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "calc(env(safe-area-inset-top) + 8px) 12px 6px" }}>
        <button onClick={onClose} aria-label="Back" style={{ width: 44, height: 44, background: "none", border: "none", color: SIGNAL_GREEN, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <span style={{ fontSize: 17, fontWeight: 700 }}>My services</span>
        <button onClick={() => setAdding(true)} aria-label="Add a service" style={{ width: 44, height: 44, background: "none", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          <span style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </span>
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "8px 20px 120px" }}>
        <p style={{ margin: "0 0 20px", color: "rgba(255,255,255,0.7)", fontSize: 16, lineHeight: 1.45 }}>
          Your saved services show up as quick-add buttons when you build an estimate.
        </p>

        {adding && (
          <div style={{ borderRadius: 16, backgroundColor: "#121614", padding: 16, marginBottom: 22, display: "flex", flexDirection: "column", gap: 12 }}>
            <label htmlFor="rs-desc" style={{ fontSize: 13, color: "rgba(255,255,255,0.6)" }}>Service</label>
            <input id="rs-desc" value={desc} onChange={e => setDesc(e.target.value)} placeholder="e.g. Speaker install" style={{ ...inputStyle, height: 50, fontSize: 17, marginTop: -6 }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 8 }}>
              <div>
                <label htmlFor="rs-unit" style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 6 }}>Charged per</label>
                <select id="rs-unit" value={unit} onChange={e => setUnit(e.target.value)} style={{ ...inputStyle, height: 50, fontSize: 17, appearance: "none" }}>{UNIT_OPTIONS.map(opt => <option key={opt.value} value={opt.value} style={{ color: "#111" }}>{opt.label}</option>)}</select>
              </div>
              <div>
                <label htmlFor="rs-price" style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 6 }}>Price</label>
                <input id="rs-price" value={price} onChange={e => setPrice(e.target.value)} type="number" inputMode="decimal" placeholder="0" style={{ ...inputStyle, height: 50, fontSize: 17 }} />
              </div>
            </div>
            <div role="radiogroup" aria-label="Type" style={{ display: "flex", backgroundColor: "#161A18", borderRadius: 10, padding: 3 }}>
              {(["labor", "materials", "other"] as const).map(c => (
                <button key={c} role="radio" aria-checked={cat === c} onClick={() => setCat(c)} style={{ flex: 1, height: 36, borderRadius: 8, border: "none", backgroundColor: cat === c ? "#2A302D" : "transparent", color: cat === c ? "white" : "rgba(255,255,255,0.6)", fontSize: 14, fontWeight: cat === c ? 650 : 600, cursor: "pointer", fontFamily: "inherit" }}>
                  {catLabel(c)}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { setAdding(false); setDesc(""); setUnit(""); setPrice("") }} style={{ flex: 1, height: 48, borderRadius: 14, border: "none", backgroundColor: "rgba(255,255,255,0.08)", color: "white", fontSize: 16, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
              <button onClick={addItem} disabled={!desc.trim() || !price} style={{ flex: 1, height: 48, borderRadius: 14, border: "none", backgroundColor: desc.trim() && price ? SIGNAL_GREEN : "rgba(255,255,255,0.08)", color: desc.trim() && price ? FOUND_BLACK : "rgba(255,255,255,0.3)", fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Add</button>
            </div>
          </div>
        )}

        <h2 style={{ margin: "0 0 10px", fontSize: 20, fontWeight: 700 }}>{local.length === 1 ? "1 service" : `${local.length} services`}</h2>
        {local.length === 0 ? (
          <div style={{ borderRadius: 16, backgroundColor: "#121614", padding: "22px 16px", textAlign: "center", color: "rgba(255,255,255,0.6)", fontSize: 15 }}>
            No services yet. Tap + to add your standard rates.
          </div>
        ) : (
          <div style={{ borderRadius: 16, backgroundColor: "#121614" }}>
            {local.map((item, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 8px 12px 16px", borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: "white", fontSize: 16, fontWeight: 600 }}>{item.description}</div>
                  <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 14, marginTop: 2 }}>
                    {fmt(item.unit_price)}{item.unit ? ` / ${item.unit}` : ""} · {catLabel(item.category || "other")}
                  </div>
                </div>
                <button onClick={() => setLocal(prev => prev.filter((_, idx) => idx !== i))} aria-label={`Remove ${item.description}`} style={{ width: 44, height: 44, borderRadius: 22, border: "none", backgroundColor: "transparent", color: "#FF6B61", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "14px 20px calc(env(safe-area-inset-bottom) + 14px)", background: "linear-gradient(180deg, rgba(8,10,9,0) 0%, #080A09 30%)" }}>
        <button onClick={handleSave} disabled={saving} style={{ width: "100%", height: 54, borderRadius: 16, border: "none", backgroundColor: SIGNAL_GREEN, color: FOUND_BLACK, fontSize: 17, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
          {saving ? "Saving…" : "Save services"}
        </button>
      </div>
    </div>
  )
}
