"use client"
import { InnerPageBar, TabPageHeader } from "@/components/dashboard/InnerPageBar"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { GREEN, BLACK } from "@/lib/dashboard/typography"

type Contact = {
  id: string
  name: string | null
  email: string
  birthday_month: number | null
  birthday_day: number | null
  created_at: string
}

type Campaign = {
  id: string
  subject: string
  sent_at: string | null
  recipient_count: number | null
}

type FilterKey = "all" | "birthday_month" | "new_30" | "reengage"

type Vocab = {
  slowHint: string; slowBody: string
  followHint: string; followBody: string
  seasonalBody: string; reengageBody: string
}

function getVocab(industry: string | null): Vocab {
  switch (industry) {
    case "food":
      return {
        slowHint: "Bring in more tables on a slow night.",
        slowBody: `Hey {firstName},\n\nThings are a little slower this week and we wanted to pass the savings on to you.\n\nIf you've been thinking about dining with us, now's a great time — we have open tables and we'd love to see you.\n\nReply to this email or give us a call to make a reservation.\n\n— `,
        followHint: "Check in after a customer's last visit.",
        followBody: `Hey {firstName},\n\nJust wanted to follow up and see how everything was during your last visit. We hope you enjoyed it!\n\nIf there's anything we can do better, we'd love to hear it. And if you had a great time, a quick review means the world to a small place like ours.\n\nCan't wait to see you again.\n\n— `,
        seasonalBody: `Hey {firstName},\n\nAs the season changes, we have something special on the menu — and we wanted you to know first.\n\n[Describe your seasonal dish or promotion here.]\n\nThis is only available for a limited time. Come in and see us.\n\n— `,
        reengageBody: `Hey {firstName},\n\nIt's been a little while and we miss seeing you. We wanted to reach out and say that your table is always ready for you.\n\nIf there's anything that kept you away or something we can do better, just reply — we genuinely want to know.\n\nWe'd love to have you back soon.\n\n— `,
      }
    case "pet_services":
      return {
        slowHint: "Fill a slow week with a time-limited offer.",
        slowBody: `Hey {firstName},\n\nWe have some openings this week and wanted to reach out to see if your pet is due for a visit.\n\nIf you've been meaning to come in, now's a great time — we'd love to see you both.\n\nReply to this email or give us a call to book an appointment.\n\n— `,
        followHint: "Check in after a pet's appointment.",
        followBody: `Hey {firstName},\n\nJust wanted to follow up after your pet's last appointment. We hope everything went smoothly!\n\nIf you have any questions or there's anything we can help with, don't hesitate to reach out. A quick review would mean a lot to us.\n\n— `,
        seasonalBody: `Hey {firstName},\n\nAs the season changes, we have a special offer for your pet — and we wanted you to hear about it first.\n\n[Describe your seasonal offer here.]\n\nThis is only available for a limited time. Book now to take advantage.\n\n— `,
        reengageBody: `Hey {firstName},\n\nIt's been a little while since we've seen you and your pet, and we wanted to check in.\n\nIf it's time for an appointment or you have any questions about their care, we're always here. We'd love to see you both again soon.\n\n— `,
      }
    case "wellness":
    case "beauty":
    case "fitness":
      return {
        slowHint: "Fill a slow week with a time-limited offer.",
        slowBody: `Hey {firstName},\n\nWe have some openings this week and wanted to pass a special offer on to you.\n\nIf you've been thinking about booking an appointment, now's a perfect time — we have availability and we'd love to take care of you.\n\nReply or give us a call to lock something in.\n\n— `,
        followHint: "Check in after a customer's last appointment.",
        followBody: `Hey {firstName},\n\nJust wanted to follow up and see how you're feeling after your last appointment. We hope you're doing great!\n\nIf there's anything we can do for you, don't hesitate to reach out. And if you loved your experience, a quick review goes a long way for us.\n\nSee you soon.\n\n— `,
        seasonalBody: `Hey {firstName},\n\nAs the season changes, we're offering something special — and we wanted you to know first.\n\n[Describe your seasonal offer here.]\n\nAvailable for a limited time. Reply or book directly to take advantage.\n\n— `,
        reengageBody: `Hey {firstName},\n\nWe noticed it's been a little while and we wanted to reach out.\n\nIf there's anything that kept you away or something we can do better, just reply — we'd genuinely love to hear it. Whenever you're ready, we're here for you.\n\n— `,
      }
    default:
      return {
        slowHint: "Fill a slow week with a time-limited offer.",
        slowBody: `Hey {firstName},\n\nThings are a little slower this week and we wanted to pass the savings on to you.\n\nIf you've been thinking about working with us, now's a great time — we have availability and we'd love to help.\n\nReply to this email or give us a call.\n\n— `,
        followHint: "Check in after a job or visit.",
        followBody: `Hey {firstName},\n\nJust wanted to follow up and see how everything went. We hope you were happy with the work!\n\nIf you have any questions or there's anything we can help with, don't hesitate to reach out. A quick review would mean the world to us.\n\n— `,
        seasonalBody: `Hey {firstName},\n\nAs the season changes, we wanted to check in and share a little something special.\n\n[Describe your seasonal offer here.]\n\nThis offer is only available for a limited time. Reply or reach out to take advantage.\n\n— `,
        reengageBody: `Hey {firstName},\n\nIt's been a little while since we've connected and we wanted to reach out.\n\nIf there's ever anything we can help with or if you have questions, just reply — we're here. Hope to hear from you soon.\n\n— `,
      }
  }
}

type TemplateSlug =
  | "slow_week" | "new_service" | "seasonal" | "holiday"
  | "thank_you" | "re_engagement" | "announcement" | "birthday" | "follow_up"

type Template = { slug: TemplateSlug; label: string; hint: string; color: string }

function getTemplates(vocab: Vocab): Template[] {
  return [
    { slug: "slow_week",     label: "Slow Week Special",  hint: vocab.slowHint,   color: "#F59E0B" },
    { slug: "new_service",   label: "New Service",        hint: "Announce something new you're now offering.", color: "#3B82F6" },
    { slug: "seasonal",      label: "Seasonal Promotion", hint: "Tie an offer to the current season or holiday.", color: "#10B981" },
    { slug: "holiday",       label: "Holiday Greeting",   hint: "A warm note to your list — no sales pitch needed.", color: "#F97316" },
    { slug: "thank_you",     label: "Thank You",          hint: "Show appreciation to your customers.", color: "#EC4899" },
    { slug: "re_engagement", label: "Re-engagement",      hint: "Reach out to customers you haven't heard from in a while.", color: "#8B5CF6" },
    { slug: "announcement",  label: "Announcement",       hint: "Share news — new hours, new location, new team member.", color: "#6B7280" },
    { slug: "birthday",      label: "Birthday",           hint: "Send to contacts whose birthday is this month.", color: "#F43F5E" },
    { slug: "follow_up",     label: "Follow-Up",          hint: vocab.followHint, color: "#14B8A6" },
  ]
}

function draftEmail(slug: TemplateSlug, companyName: string, vocab: Vocab): { subject: string; body: string } {
  const co = companyName
  switch (slug) {
    case "slow_week":
      return { subject: `A little something from ${co} this week`, body: vocab.slowBody + co }
    case "new_service":
      return { subject: `Something new at ${co}`, body: `Hey {firstName},\n\nWe just added something new and wanted you to be the first to know.\n\n[Describe your new service here — what it is, what it costs, and why you love it.]\n\nReach out if you have questions — we're excited to share this with you.\n\n— ${co}` }
    case "seasonal":
      return { subject: `Our seasonal offer — just for you`, body: vocab.seasonalBody + co }
    case "holiday":
      return { subject: `Happy holidays from ${co}`, body: `Hey {firstName},\n\nWe just wanted to take a moment to say thank you. Whether you've been with us for years or just recently, we truly appreciate your support.\n\nWishing you and your family a wonderful holiday season.\n\n— ${co}` }
    case "thank_you":
      return { subject: `Thank you from ${co}`, body: `Hey {firstName},\n\nWe just wanted to reach out and say thank you. Your support means everything to us and we never take it for granted.\n\nIf there's ever anything we can do better, we'd love to hear it. And if you've had a great experience, a quick review goes a long way for a small business like ours.\n\nSee you soon.\n\n— ${co}` }
    case "re_engagement":
      return { subject: `It's been a while — we miss you`, body: vocab.reengageBody + co }
    case "announcement":
      return { subject: `An update from ${co}`, body: `Hey {firstName},\n\nWe have some news to share and wanted you to hear it first.\n\n[Write your announcement here — new hours, new location, new team member, etc.]\n\nThanks for being part of our community. We're excited about what's ahead.\n\n— ${co}` }
    case "birthday":
      return { subject: `Happy birthday from ${co} 🎂`, body: `Hey {firstName},\n\nWe see your birthday is coming up and we didn't want to let it pass without saying something.\n\nHappy birthday! As a thank you for being a customer, we'd love to [describe your birthday perk — a discount, a free add-on, a special treat].\n\nReach out to redeem it before the end of your birthday month.\n\n— ${co}` }
    case "follow_up":
      return { subject: `Following up — ${co}`, body: vocab.followBody + co }
    default:
      return { subject: `A message from ${co}`, body: `Hey {firstName},\n\n[Write your message here.]\n\n— ${co}` }
  }
}


// ─── Shared look ──────────────────────────────────────────────────────────────
const BG = "#080A09"
const GROUP_BG = "#121614"
const DIVIDER = "1px solid rgba(255,255,255,0.07)"
const GRAY = "rgba(255,255,255,0.55)"

const groupCard: React.CSSProperties = { backgroundColor: GROUP_BG, borderRadius: 16, overflow: "hidden" }
const sectionTitle: React.CSSProperties = { margin: 0, fontSize: 20, lineHeight: "26px", fontWeight: 700, color: "white" }
const fieldLabel: React.CSSProperties = { display: "block", margin: "0 0 6px", fontSize: 13, lineHeight: "18px", fontWeight: 500, color: GRAY }
const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", height: 50, backgroundColor: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, padding: "0 14px",
  fontSize: 17, lineHeight: "22px", color: "white", outline: "none", fontFamily: "inherit",
}
const primaryButton = (disabled = false): React.CSSProperties => ({
  width: "100%", height: 54, borderRadius: 16, backgroundColor: GREEN, color: BLACK,
  fontSize: 17, fontWeight: 700, border: "none", fontFamily: "inherit",
  cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.4 : 1,
})

function Chevron() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><polyline points="9 18 15 12 9 6"/></svg>
}

function peopleLabel(n: number) {
  return `${n} ${n === 1 ? "person" : "people"}`
}

// ─── Full-screen page (replaces the old slide-up sheet) ──────────────────────
function FullScreenPage({ open, title, onBack, right, footer, zIndex = 9990, children }: {
  open: boolean; title: string; onBack: () => void
  right?: React.ReactNode; footer?: React.ReactNode; zIndex?: number; children: React.ReactNode
}) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [open])
  if (!mounted || !open) return null

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title}
      style={{ position: "fixed", inset: 0, zIndex, backgroundColor: BG, display: "flex", flexDirection: "column" }}>
      <div style={{ flexShrink: 0, paddingTop: "calc(env(safe-area-inset-top) + 8px)", paddingLeft: 8, paddingRight: 8 }}>
        <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 60px", alignItems: "center", minHeight: 44 }}>
          <button onClick={onBack} aria-label="Back"
            style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <span style={{ textAlign: "center", fontSize: 17, fontWeight: 700, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>{right}</div>
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "12px 20px 24px" }}>
        {children}
      </div>
      {footer && (
        <div style={{ flexShrink: 0, padding: "12px 20px calc(env(safe-area-inset-bottom) + 14px)", backgroundColor: BG, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          {footer}
        </div>
      )}
    </div>,
    document.body
  )
}

// ─── Share / download helpers ─────────────────────────────────────────────────
async function shareOrDownloadQR(subscribeUrl: string, companySlug: string) {
  const res = await fetch(`/api/qr?data=${encodeURIComponent(subscribeUrl)}`)
  const blob = await res.blob()
  const file = new File([blob], `${companySlug}-subscribe-qr.png`, { type: "image/png" })
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: "Subscribe QR Code" })
  } else {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = file.name
    a.click()
    URL.revokeObjectURL(a.href)
  }
}

async function shareOrCopyLink(url: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ url, title: "Join our subscriber list" })
      return true
    } catch { /* user cancelled */ }
  }
  await navigator.clipboard.writeText(url)
  return false
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function MarketingClient({
  companyId, companyName, companySlug, industry,
  contacts, campaigns, rootDomain,
}: {
  companyId: string; companyName: string; companySlug: string; industry: string | null
  contacts: Contact[]; campaigns: Campaign[]; rootDomain: string
}) {
  const [step, setStep] = useState<"home" | "sent">("home")
  const [showCompose, setShowCompose]       = useState(false)
  const [showAllIdeas, setShowAllIdeas]     = useState(false)
  const [showAudience, setShowAudience]     = useState(false)
  const [showConfirm, setShowConfirm]       = useState(false)
  const [selectedSlug, setSelectedSlug]     = useState<TemplateSlug | null>(null)
  const [customTemplateName, setCustomTemplateName] = useState<string | null>(null)
  const [subject, setSubject]               = useState("")
  const [body, setBody]                     = useState("")
  const [filter, setFilter]                 = useState<FilterKey>("all")
  const [sending, setSending]               = useState(false)
  const [error, setError]                   = useState<string | null>(null)
  const [sentCount, setSentCount]           = useState(0)
  const [linkState, setLinkState]           = useState<"idle" | "copied">("idle")
  const [qrWorking, setQrWorking]           = useState(false)
  const [savedTemplates, setSavedTemplates] = useState<{ id: string; name: string; subject: string | null; body: string }[]>([])
  const [showSaveModal, setShowSaveModal]   = useState(false)
  const [saveName, setSaveName]             = useState("")
  const [savingTpl, setSavingTpl]           = useState(false)

  useEffect(() => {
    fetch("/api/leads/templates?context=marketing&channel=email")
      .then(r => r.json())
      .then(d => setSavedTemplates(d.templates ?? []))
      .catch(() => {})
  }, [])

  const vocab      = getVocab(industry)
  const templates  = getTemplates(vocab)
  const subscribeUrl = `https://${companySlug}.${rootDomain}/subscribe`

  // Audience segments
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const d30ago = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const d90ago = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)

  const segments: Record<FilterKey, { label: string; count: number; description: string }> = {
    all:            { label: "Everyone",            count: contacts.length,                                                description: "All subscribed contacts" },
    birthday_month: { label: "Birthday this month", count: contacts.filter(c => c.birthday_month === currentMonth).length, description: `Birthday in ${now.toLocaleString("en-US", { month: "long" })}` },
    new_30:         { label: "New subscribers",     count: contacts.filter(c => new Date(c.created_at) >= d30ago).length,  description: "Joined in the last 30 days" },
    reengage:       { label: "Re-engage",           count: contacts.filter(c => new Date(c.created_at) < d90ago).length,   description: "Subscribed 90+ days ago" },
  }

  const recipientCount = segments[filter].count
  const selectedTemplate = templates.find(t => t.slug === selectedSlug)
  const canReview = !!subject.trim() && !!body.trim()
  const visibleIdeas = showAllIdeas ? templates : templates.slice(0, 3)

  function startCompose(slug: TemplateSlug | null, name: string | null, subj: string, msg: string) {
    setSelectedSlug(slug)
    setCustomTemplateName(name)
    setSubject(subj)
    setBody(msg)
    setFilter("all")
    setError(null)
    setShowCompose(true)
  }

  function pickTemplate(t: Template) {
    const draft = draftEmail(t.slug, companyName, vocab)
    startCompose(t.slug, null, draft.subject, draft.body)
  }

  function pickSavedTemplate(t: { name: string; subject: string | null; body: string }) {
    startCompose(null, t.name, t.subject ?? "", t.body)
  }

  function pickScratch() {
    startCompose(null, null, "", "")
  }

  async function handleSaveTemplate() {
    if (!saveName.trim()) return
    setSavingTpl(true)
    try {
      const res = await fetch("/api/leads/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: saveName, subject, body, context: "marketing", channel: "email" }),
      })
      const data = await res.json()
      if (data.template) {
        setSavedTemplates(prev => [data.template, ...prev])
        setShowSaveModal(false)
        setSaveName("")
      }
    } finally {
      setSavingTpl(false)
    }
  }

  async function handleDeleteSavedTemplate(id: string) {
    await fetch(`/api/leads/templates?id=${id}`, { method: "DELETE" })
    setSavedTemplates(prev => prev.filter(t => t.id !== id))
  }

  async function handleSend() {
    if (!subject.trim() || !body.trim()) return
    setSending(true)
    setError(null)
    try {
      const res = await fetch("/api/marketing/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, templateSlug: selectedSlug, subject, body, companySlug, rootDomain, filter }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? "Send failed."); return }
      setSentCount(data.sent ?? 0)
      setShowConfirm(false)
      setShowAudience(false)
      setShowCompose(false)
      setStep("sent")
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setSending(false)
    }
  }

  function reset() {
    setStep("home")
    setShowCompose(false)
    setShowAudience(false)
    setShowConfirm(false)
    setSelectedSlug(null)
    setCustomTemplateName(null)
    setSubject("")
    setBody("")
    setFilter("all")
    setError(null)
    setSentCount(0)
  }

  async function handleLinkShare() {
    const didShare = await shareOrCopyLink(subscribeUrl)
    if (!didShare) {
      setLinkState("copied")
      setTimeout(() => setLinkState("idle"), 2000)
    }
  }

  async function handleQR() {
    setQrWorking(true)
    try { await shareOrDownloadQR(subscribeUrl, companySlug) } finally { setQrWorking(false) }
  }

  const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(subscribeUrl)}&margin=16`
  const startedFrom = customTemplateName ?? selectedTemplate?.label ?? null

  // ─── Full-screen pages: compose, audience, review ─────────────────────────
  const composePage = (
    <FullScreenPage
      open={showCompose}
      title="New email"
      onBack={() => { setShowCompose(false); setError(null) }}
      right={
        <button onClick={() => setShowSaveModal(true)} disabled={!canReview}
          style={{ minHeight: 44, padding: "0 6px", background: "none", border: "none", color: GREEN, fontSize: 15, fontWeight: 600, fontFamily: "inherit", cursor: canReview ? "pointer" : "default", opacity: canReview ? 1 : 0.35 }}>
          Save
        </button>
      }
      footer={
        <button onClick={() => { setError(null); setShowConfirm(true) }} disabled={!canReview} style={primaryButton(!canReview)}>
          Review
        </button>
      }
    >
      {startedFrom && (
        <p style={{ margin: "0 0 14px", fontSize: 14, color: GRAY }}>Started from {startedFrom}</p>
      )}

      <span style={fieldLabel}>To</span>
      <button onClick={() => setShowAudience(true)}
        style={{ ...groupCard, width: "100%", minHeight: 54, display: "flex", alignItems: "center", gap: 10, padding: "0 16px", marginBottom: 18, border: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
        <span style={{ flex: 1, minWidth: 0, fontSize: 16, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          <strong style={{ fontWeight: 600 }}>{segments[filter].label}</strong>
          <span style={{ color: GRAY }}> · {peopleLabel(recipientCount)}</span>
        </span>
        <Chevron />
      </button>

      <label htmlFor="marketing-subject" style={fieldLabel}>Subject</label>
      <input id="marketing-subject" style={{ ...inputStyle, marginBottom: 18 }} type="text" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Email subject" />

      <label htmlFor="marketing-body" style={fieldLabel}>Message</label>
      <textarea id="marketing-body" style={{ ...inputStyle, height: "auto", minHeight: 280, padding: "13px 14px", resize: "none" }} value={body} onChange={e => setBody(e.target.value)} placeholder="Your message" />
      <p style={{ margin: "8px 0 0", fontSize: 13, color: GRAY }}>Type {"{firstName}"} and each person sees their own first name.</p>

      {error && <p style={{ margin: "12px 0 0", fontSize: 14, color: "#F43F5E", fontWeight: 600 }}>{error}</p>}
    </FullScreenPage>
  )

  const audiencePage = (
    <FullScreenPage open={showAudience} title="Who gets it?" onBack={() => setShowAudience(false)} zIndex={9994}>
      <div style={groupCard}>
        {(Object.entries(segments) as [FilterKey, typeof segments[FilterKey]][]).map(([key, seg], i, arr) => {
          const selected = filter === key
          return (
            <button key={key} onClick={() => { setFilter(key); setShowAudience(false) }} aria-pressed={selected}
              style={{ width: "100%", minHeight: 60, display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", background: "none", border: "none", borderBottom: i < arr.length - 1 ? DIVIDER : "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
              <span style={{ width: 22, flexShrink: 0, display: "flex", justifyContent: "center" }}>
                {selected && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: "white" }}>{seg.label}</span>
                <span style={{ display: "block", fontSize: 14, color: GRAY }}>{seg.description}</span>
              </span>
              <span style={{ fontSize: 16, fontWeight: 600, color: seg.count > 0 ? "white" : "rgba(255,255,255,0.3)" }}>{seg.count}</span>
            </button>
          )
        })}
      </div>
    </FullScreenPage>
  )

  const sendDisabled = sending || recipientCount === 0
  const reviewPage = (
    <FullScreenPage
      open={showConfirm}
      title="Review"
      onBack={() => { if (!sending) setShowConfirm(false) }}
      zIndex={9992}
      footer={
        <button onClick={handleSend} disabled={sendDisabled} style={primaryButton(sendDisabled)}>
          {sending ? "Sending…" : recipientCount === 0 ? "No one to send to" : `Send to ${peopleLabel(recipientCount)}`}
        </button>
      }
    >
      <div style={{ ...groupCard, marginBottom: 24 }}>
        <button onClick={() => { if (!sending) setShowAudience(true) }}
          style={{ width: "100%", minHeight: 56, display: "flex", alignItems: "center", gap: 10, padding: "8px 16px", background: "none", border: "none", borderBottom: DIVIDER, cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 13, color: GRAY }}>To</span>
            <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: "white" }}>{segments[filter].label} · {peopleLabel(recipientCount)}</span>
          </span>
          <Chevron />
        </button>
        <div style={{ padding: "10px 16px" }}>
          <span style={{ display: "block", fontSize: 13, color: GRAY }}>Subject</span>
          <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: "white", wordBreak: "break-word" }}>{subject}</span>
        </div>
      </div>
      <h2 style={{ ...sectionTitle, marginBottom: 10 }}>Message</h2>
      <div style={{ ...groupCard, padding: "14px 16px" }}>
        <p style={{ margin: 0, fontSize: 16, lineHeight: "23px", color: "rgba(255,255,255,0.85)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{body}</p>
      </div>
      {error && <p style={{ margin: "12px 0 0", fontSize: 14, color: "#F43F5E", fontWeight: 600 }}>{error}</p>}
    </FullScreenPage>
  )

  // Save-as-template dialog (opened from the compose page)
  const saveModal = showSaveModal && createPortal(
    <div onClick={() => setShowSaveModal(false)} style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px" }}>
      <div role="dialog" aria-modal="true" aria-label="Save as template" onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 340, backgroundColor: GROUP_BG, borderRadius: 16, padding: "22px 20px" }}>
        <p style={{ margin: "0 0 14px", fontSize: 20, fontWeight: 700, color: "white" }}>Save as template</p>
        <label htmlFor="marketing-template-name" style={fieldLabel}>Template name</label>
        <input
          id="marketing-template-name"
          type="text"
          value={saveName}
          onChange={e => setSaveName(e.target.value)}
          placeholder="Spring special"
          autoFocus
          style={{ ...inputStyle, marginBottom: 16 }}
        />
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => { setShowSaveModal(false); setSaveName("") }}
            style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.06)", border: "none", color: "white", fontSize: 16, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}>
            Cancel
          </button>
          <button onClick={handleSaveTemplate} disabled={savingTpl || !saveName.trim()}
            style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: GREEN, color: BLACK, border: "none", fontSize: 16, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", opacity: (!saveName.trim() || savingTpl) ? 0.4 : 1 }}>
            {savingTpl ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )

  // ═══ SENT ════════════════════════════════════════════════════════
  if (step === "sent") {
    return (
      <main style={{ padding: "0 20px 40px" }}>
        <InnerPageBar bleed={20} title="Sent" onBack={reset} />
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", backgroundColor: `${GREEN}18`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <p style={{ margin: "0 0 6px", fontSize: 28, fontWeight: 800, color: "white" }}>{sentCount} sent</p>
          <p style={{ margin: "0 0 28px", fontSize: 16, color: "rgba(255,255,255,0.7)" }}>Your email is on its way.</p>
          <button onClick={reset} style={{ ...primaryButton(), maxWidth: 320 }}>
            Write another
          </button>
        </div>
      </main>
    )
  }

  // ═══ HOME ═════════════════════════════════════════════════════════
  return (
    <main style={{ padding: "0 20px 40px" }}>
      <TabPageHeader bleed={20} gutter={20} title="Email" />

      <h1 style={{ margin: "18px 0 6px", fontSize: 28, lineHeight: "34px", fontWeight: 800, color: "white" }}>Email your customers</h1>
      <p style={{ margin: "0 0 20px", fontSize: 16, lineHeight: "22px", color: "rgba(255,255,255,0.7)" }}>
        <strong style={{ color: "white", fontWeight: 700 }}>{contacts.length}</strong> on your list
        {" · "}
        <strong style={{ color: "white", fontWeight: 700 }}>{campaigns.length}</strong> {campaigns.length === 1 ? "email" : "emails"} sent
      </p>

      <button onClick={pickScratch} style={{ ...primaryButton(), marginBottom: 30 }}>
        Write an email
      </button>

      {/* Ideas (built-in templates) */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
        <h2 style={sectionTitle}>Start from an idea</h2>
        {templates.length > 3 && (
          <button onClick={() => setShowAllIdeas(v => !v)}
            style={{ minHeight: 44, padding: "0 2px", background: "none", border: "none", color: GREEN, fontSize: 15, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}>
            {showAllIdeas ? "Show less" : `See all ${templates.length}`}
          </button>
        )}
      </div>
      <div style={{ ...groupCard, marginBottom: 30 }}>
        {visibleIdeas.map((t, i) => (
          <button key={t.slug} onClick={() => pickTemplate(t)}
            style={{ width: "100%", minHeight: 64, display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", background: "none", border: "none", borderBottom: i < visibleIdeas.length - 1 ? DIVIDER : "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: "white" }}>{t.label}</span>
              <span style={{ display: "block", fontSize: 14, color: GRAY, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.hint}</span>
            </span>
            <Chevron />
          </button>
        ))}
      </div>

      {/* Saved templates */}
      {savedTemplates.length > 0 && (
        <>
          <h2 style={{ ...sectionTitle, marginBottom: 10 }}>Your templates</h2>
          <div style={{ ...groupCard, marginBottom: 30 }}>
            {savedTemplates.map((t, i) => (
              <div key={t.id} style={{ display: "flex", alignItems: "center", borderBottom: i < savedTemplates.length - 1 ? DIVIDER : "none" }}>
                <button onClick={() => pickSavedTemplate(t)}
                  style={{ flex: 1, minWidth: 0, minHeight: 56, display: "flex", alignItems: "center", padding: "8px 4px 8px 16px", background: "none", border: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</span>
                    {t.subject && <span style={{ display: "block", fontSize: 14, color: GRAY, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.subject}</span>}
                  </span>
                </button>
                <button onClick={() => handleDeleteSavedTemplate(t.id)} aria-label={`Delete ${t.name}`}
                  style={{ width: 44, height: 44, marginRight: 6, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.35)" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Sent campaigns */}
      {campaigns.length > 0 && (
        <>
          <h2 style={{ ...sectionTitle, marginBottom: 10 }}>Sent</h2>
          <div style={{ ...groupCard, marginBottom: 30 }}>
            {campaigns.slice(0, 5).map((c, i, arr) => (
              <div key={c.id} style={{ minHeight: 60, padding: "10px 16px", borderBottom: i < arr.length - 1 ? DIVIDER : "none", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.subject}</span>
                <span style={{ display: "block", fontSize: 14, color: GRAY }}>
                  {[
                    c.sent_at ? new Date(c.sent_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : null,
                    c.recipient_count ? peopleLabel(c.recipient_count) : null,
                  ].filter(Boolean).join(" · ")}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Grow your list */}
      <h2 style={{ ...sectionTitle, marginBottom: 4 }}>Grow your list</h2>
      <p style={{ margin: "0 0 12px", fontSize: 14, color: GRAY }}>Customers can join from your website, or scan this code.</p>
      <div style={{ ...groupCard, padding: "20px 16px 16px" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
          <div style={{ backgroundColor: "white", borderRadius: 14, padding: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrImgUrl} alt="Subscribe QR code" width={160} height={160} style={{ display: "block" }} />
          </div>
        </div>
        <p style={{ margin: "0 0 14px", fontSize: 13, color: GRAY, textAlign: "center", wordBreak: "break-all" }}>{subscribeUrl}</p>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={handleQR} disabled={qrWorking}
            style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", border: "none", color: "white", fontSize: 16, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", opacity: qrWorking ? 0.5 : 1 }}>
            {qrWorking ? "Working…" : "Share QR code"}
          </button>
          <button onClick={handleLinkShare}
            style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: linkState === "copied" ? `${GREEN}22` : "rgba(255,255,255,0.08)", border: "none", color: linkState === "copied" ? GREEN : "white", fontSize: 16, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s" }}>
            {linkState === "copied" ? "Copied" : "Share link"}
          </button>
        </div>
      </div>

      {composePage}
      {audiencePage}
      {reviewPage}
      {saveModal}
    </main>
  )
}
