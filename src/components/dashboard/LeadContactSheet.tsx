"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { GREEN, BLACK } from "@/lib/dashboard/typography"
import { formatPhoneDisplay } from "@/lib/formatPhone"

type Channel = "email" | "sms"

type BuiltInTemplate = {
  name: string
  subject: string
  body: string
  smsBody: string
}

type SavedTemplate = {
  id: string
  name: string
  subject: string | null
  body: string
  channel: string
  context: string
}

// ─── Industry-aware built-in templates ───────────────────────────

function getBuiltInTemplates(
  context: "order" | "booking" | "lead",
  industry: string | null
): BuiltInTemplate[] {
  const isFood    = industry === "food"
  const isPet     = industry === "pet_services"
  const isHome    = ["home_services", "cleaning", "landscaping"].includes(industry ?? "")
  const isWellness = ["wellness", "beauty", "fitness"].includes(industry ?? "")

  if (context === "order") {
    if (isFood) return [
      {
        name: "Question about your order",
        subject: "Quick question about your order",
        body: "Hi {firstName},\n\nI wanted to reach out about your recent order from {companyName}.\n\n[Your question here]\n\nThanks for choosing us — we want to make sure everything is right.\n\n{companyName}",
        smsBody: "Hi {firstName}, quick question about your recent order from {companyName} — [your question]. Reply anytime.",
      },
      {
        name: "Issue with your order",
        subject: "Regarding your recent order",
        body: "Hi {firstName},\n\nI wanted to reach out about a small issue with your recent order.\n\n[Describe the issue]\n\nWe want to make it right — please reply or give us a call anytime.\n\n{companyName}",
        smsBody: "Hi {firstName}, there's a small issue with your recent order from {companyName}. Call or text us back and we'll make it right.",
      },
      {
        name: "Thank you for ordering",
        subject: "Thank you!",
        body: "Hi {firstName},\n\nJust wanted to say thank you for your order. We truly appreciate your business and hope you enjoyed everything!\n\nWe'd love to see you again soon.\n\n{companyName}",
        smsBody: "Hi {firstName}, thank you for ordering from {companyName}! We hope you loved it. See you again soon!",
      },
    ]
    // General / retail order
    return [
      {
        name: "Question about your order",
        subject: "A question about your order",
        body: "Hi {firstName},\n\nI had a quick question about your recent order.\n\n[Your question here]\n\nFeel free to reply to this email or give us a call.\n\n{companyName}",
        smsBody: "Hi {firstName}, quick question about your order from {companyName} — [question]. Reply anytime.",
      },
      {
        name: "Issue with your order",
        subject: "Update on your order",
        body: "Hi {firstName},\n\nI wanted to reach out about your order. There's a small issue I'd like to address.\n\n[Describe the issue]\n\nWe're here to help — please don't hesitate to reply or call us.\n\n{companyName}",
        smsBody: "Hi {firstName}, there's an update on your order from {companyName}. Can we connect? Call or text us back.",
      },
      {
        name: "Thank you for your purchase",
        subject: "Thank you!",
        body: "Hi {firstName},\n\nThank you for your recent order — we truly appreciate your business.\n\nIf you have any questions at all, just reply to this email. We're here to help.\n\n{companyName}",
        smsBody: "Hi {firstName}, thanks for your order from {companyName}! Let us know if you need anything.",
      },
    ]
  }

  if (context === "booking") {
    if (isFood) return [
      {
        name: "Question about your reservation",
        subject: "Quick question about your reservation",
        body: "Hi {firstName},\n\nWe're looking forward to seeing you! I just had a quick question about your upcoming reservation.\n\n[Your question here]\n\nFeel free to reply or give us a call.\n\n{companyName}",
        smsBody: "Hi {firstName}, quick question about your reservation at {companyName} — [question]. Reply anytime!",
      },
      {
        name: "Need more info",
        subject: "A couple things before your visit",
        body: "Hi {firstName},\n\nWe're excited to have you in. Before your reservation, I wanted to check on a couple things.\n\n[What you need to know]\n\nLooking forward to seeing you!\n\n{companyName}",
        smsBody: "Hi {firstName}, we have a quick question before your reservation at {companyName}. Can you reply when you get a chance?",
      },
      {
        name: "Looking forward to seeing you",
        subject: "See you soon!",
        body: "Hi {firstName},\n\nJust a friendly note to let you know we're looking forward to your visit!\n\nIf there's anything special we can do to make your experience great, just let us know.\n\n{companyName}",
        smsBody: "Hi {firstName}, we're looking forward to seeing you at {companyName}! Let us know if you need anything.",
      },
    ]
    if (isPet) return [
      {
        name: "Info before your pet's visit",
        subject: "A few things before your pet's visit",
        body: "Hi {firstName},\n\nWe're looking forward to seeing your pet! Before the appointment, I had a quick question.\n\n[Your question here]\n\nFeel free to reply or give us a call.\n\n{companyName}",
        smsBody: "Hi {firstName}, quick question before your pet's visit at {companyName} — [question]. Reply anytime!",
      },
      {
        name: "Need to reschedule",
        subject: "Rescheduling your pet's appointment",
        body: "Hi {firstName},\n\nI wanted to reach out about your upcoming appointment. We need to make a small change.\n\n[Explain the reschedule reason]\n\nWhen would work best for you? Just reply and we'll get you set up.\n\n{companyName}",
        smsBody: "Hi {firstName}, we need to reschedule your pet's appointment at {companyName}. When works for you? Reply anytime.",
      },
      {
        name: "Checking in after the visit",
        subject: "How is your pet doing?",
        body: "Hi {firstName},\n\nWe just wanted to check in and see how your pet is doing after their visit. We hope everything went smoothly!\n\nDon't hesitate to reach out if you have any questions.\n\n{companyName}",
        smsBody: "Hi {firstName}, just checking in — how is your pet doing after their visit to {companyName}? Let us know if you need anything!",
      },
    ]
    if (isWellness) return [
      {
        name: "Questions before your appointment",
        subject: "A few things before your appointment",
        body: "Hi {firstName},\n\nWe're looking forward to seeing you! I had a couple quick questions before your appointment.\n\n[Your questions here]\n\nFeel free to reply or give us a call.\n\n{companyName}",
        smsBody: "Hi {firstName}, quick question before your appointment at {companyName} — [question]. Reply anytime!",
      },
      {
        name: "Need to reschedule",
        subject: "Rescheduling your appointment",
        body: "Hi {firstName},\n\nI wanted to reach out about your upcoming appointment. We need to make a change.\n\n[Explain the reason]\n\nWhen would work best for you? Just reply and we'll get it sorted right away.\n\n{companyName}",
        smsBody: "Hi {firstName}, we need to reschedule your appointment at {companyName}. When works for you? Reply anytime.",
      },
      {
        name: "Thank you for coming in",
        subject: "Thank you!",
        body: "Hi {firstName},\n\nThank you so much for coming in. We hope you felt amazing and we're grateful for your trust in us.\n\nWe'd love to see you again — and if you have a moment, a quick review means a lot to us.\n\n{companyName}",
        smsBody: "Hi {firstName}, thank you for coming in to {companyName}! We hope you feel great. See you next time!",
      },
    ]
    if (isHome) return [
      {
        name: "Question before the job",
        subject: "Quick question before we arrive",
        body: "Hi {firstName},\n\nWe're scheduled to come out soon and I wanted to reach out with a quick question first.\n\n[Your question here]\n\nFeel free to reply or give us a call. We want to make sure everything goes smoothly.\n\n{companyName}",
        smsBody: "Hi {firstName}, quick question before your job at {companyName} — [question]. Reply anytime!",
      },
      {
        name: "Schedule update",
        subject: "Update on your scheduled job",
        body: "Hi {firstName},\n\nI wanted to reach out with a quick update about your scheduled appointment.\n\n[Your update here]\n\nThank you for your patience. Don't hesitate to call or reply with any questions.\n\n{companyName}",
        smsBody: "Hi {firstName}, quick update on your job from {companyName}: [update]. Call or text us back if needed.",
      },
      {
        name: "Follow-up after the job",
        subject: "Following up on the work",
        body: "Hi {firstName},\n\nJust wanted to follow up and make sure everything looks great from the work we did.\n\nIf there's anything at all that isn't right, please don't hesitate to reach out. We stand behind our work.\n\n{companyName}",
        smsBody: "Hi {firstName}, following up from {companyName} — how did everything look after the job? Let us know if anything needs attention!",
      },
    ]
    // Generic booking
    return [
      {
        name: "Question about your appointment",
        subject: "Quick question before your appointment",
        body: "Hi {firstName},\n\nLooking forward to seeing you! I had a quick question before your appointment.\n\n[Your question here]\n\n{companyName}",
        smsBody: "Hi {firstName}, quick question before your appointment at {companyName} — [question]. Reply anytime!",
      },
      {
        name: "Need to reschedule",
        subject: "Rescheduling your appointment",
        body: "Hi {firstName},\n\nI need to reach out about your upcoming appointment. We need to make a change.\n\n[Reason here]\n\nWhen would work best for you?\n\n{companyName}",
        smsBody: "Hi {firstName}, we need to reschedule your appointment at {companyName}. When works for you?",
      },
      {
        name: "Thank you",
        subject: "Thank you!",
        body: "Hi {firstName},\n\nThank you for choosing us. It was great working with you and we hope to see you again soon!\n\n{companyName}",
        smsBody: "Hi {firstName}, thanks for coming to {companyName}! Hope everything was great. See you next time!",
      },
    ]
  }

  // context === "lead" — general inquiry follow-up
  return [
    {
      name: "Following up",
      subject: "Following up on your inquiry",
      body: "Hi {firstName},\n\nJust wanted to follow up on your recent inquiry. We'd love to help and answer any questions you might have.\n\nFeel free to reply to this email or give us a call anytime.\n\n{companyName}",
      smsBody: "Hi {firstName}, following up from {companyName} — do you have any questions? Happy to help. Reply anytime!",
    },
    {
      name: "More information",
      subject: "More about what we offer",
      body: "Hi {firstName},\n\nThank you for reaching out! I'd love to learn more about what you have in mind and share how we can help.\n\nWould you like to set up a quick call or a time to talk?\n\n{companyName}",
      smsBody: "Hi {firstName}, thanks for reaching out to {companyName}! Happy to share more about what we do. Reply anytime.",
    },
    {
      name: "Ready to get started?",
      subject: "Ready to get started?",
      body: "Hi {firstName},\n\nJust checking in to see if you're ready to move forward. We'd love to work with you!\n\nIf you have any questions or need more information, just reply.\n\n{companyName}",
      smsBody: "Hi {firstName}, just checking in from {companyName} — are you ready to get started? Reply and let's go!",
    },
  ]
}

// ─── Sheet wrapper ────────────────────────────────────────────────
function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return createPortal(children, document.body)
}

// ─── Main component ───────────────────────────────────────────────
export default function LeadContactSheet({
  lead, industry, companyName, defaultChannel, onClose,
}: {
  lead: { name: string | null; email: string | null; phone: string | null; type: string | null; source: string | null }
  industry: string | null
  companyName: string
  defaultChannel?: Channel
  onClose: () => void
}) {
  const hasEmail = !!lead.email
  const hasPhone = !!lead.phone

  const [channel, setChannel]             = useState<Channel>(defaultChannel ?? (hasEmail ? "email" : "sms"))
  const [selected, setSelected]           = useState<string>("")
  const [subject, setSubject]             = useState("")
  const [body, setBody]                   = useState("")
  const [smsBody, setSmsBody]             = useState("")
  const [sending, setSending]             = useState(false)
  const [sent, setSent]                   = useState(false)
  const [error, setError]                 = useState<string | null>(null)
  const [savedTemplates, setSavedTemplates] = useState<SavedTemplate[]>([])
  const [showMenu, setShowMenu]           = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [saveName, setSaveName]           = useState("")
  const [saving, setSaving]               = useState(false)

  // Derive context from lead type/source
  const context: "order" | "booking" | "lead" = (() => {
    const t = lead.type ?? ""; const s = lead.source ?? ""
    if (t === "online_order" || s === "online_ordering" || t === "shopping_order" || s === "shopping_cart") return "order"
    if (t === "reservation_request" || s === "reservation" || s === "reservations" || t === "booking") return "booking"
    return "lead"
  })()

  const builtIns = getBuiltInTemplates(context, industry)

  useEffect(() => {
    fetch(`/api/leads/templates?context=${context}&channel=${channel}`)
      .then(r => r.json())
      .then(d => setSavedTemplates(d.templates ?? []))
      .catch(() => {})
  }, [context, channel])

  // Lock the page behind this full-screen page.
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [])

  function personalize(text: string) {
    const firstName = (lead.name || "there").trim().split(" ")[0] || "there"
    return text.replace(/\{first_?name\}/gi, firstName).replace(/\{companyName\}/gi, companyName)
  }

  function pickBuiltIn(t: BuiltInTemplate, ch: Channel = channel) {
    setSelected(`b:${t.name}`)
    if (ch === "email") {
      setSubject(personalize(t.subject))
      setBody(personalize(t.body))
    } else {
      setSmsBody(personalize(t.smsBody))
    }
  }

  function pickSaved(t: SavedTemplate) {
    setSelected(`s:${t.id}`)
    if (channel === "email") {
      setSubject(personalize(t.subject ?? ""))
      setBody(personalize(t.body))
    } else {
      setSmsBody(personalize(t.body))
    }
  }

  function pickBlank() {
    setSelected("blank")
    if (channel === "email") { setSubject(""); setBody("") } else { setSmsBody("") }
  }

  // Open with the first message already written, filled in for this person.
  useEffect(() => {
    if (builtIns[0]) pickBuiltIn(builtIns[0], channel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel])

  async function handleDeleteSaved(id: string) {
    await fetch(`/api/leads/templates?id=${id}`, { method: "DELETE" })
    setSavedTemplates(prev => prev.filter(t => t.id !== id))
    if (builtIns[0]) pickBuiltIn(builtIns[0])
  }

  async function handleSendEmail() {
    if (!lead.email || !subject.trim() || !body.trim()) return
    setSending(true)
    setError(null)
    try {
      const res = await fetch("/api/leads/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientEmail: lead.email, recipientName: lead.name, subject, body }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? "Send failed"); return }
      setSent(true)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setSending(false)
    }
  }

  async function handleSaveTemplate() {
    if (!saveName.trim()) return
    setSaving(true)
    const payload = channel === "email"
      ? { name: saveName, subject, body, context, channel }
      : { name: saveName, body: smsBody, context, channel }
    try {
      const res = await fetch("/api/leads/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (data.template) {
        setSavedTemplates(prev => [data.template, ...prev])
        setSelected(`s:${data.template.id}`)
        setShowSaveModal(false)
        setSaveName("")
      }
    } finally {
      setSaving(false)
    }
  }

  const displayName = lead.name || "Contact"
  const initials = (lead.name || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("") || "?"
  const contactLine = channel === "email" ? lead.email : (lead.phone ? formatPhoneDisplay(lead.phone) : "")
  const smsText = smsBody
  const selectedSavedId = selected.startsWith("s:") ? selected.slice(2) : null
  const canSend = channel === "email" ? !!subject.trim() && !!body.trim() && !sending : !!smsText.trim()

  // Styles
  const dim = "rgba(255,255,255,0.55)"
  const chip = (on: boolean): React.CSSProperties => ({
    flexShrink: 0, height: 34, padding: "0 14px", borderRadius: 17, whiteSpace: "nowrap",
    border: on ? `1px solid ${GREEN}` : "1px solid rgba(255,255,255,0.12)",
    backgroundColor: on ? `${GREEN}1F` : "transparent",
    color: on ? GREEN : "rgba(255,255,255,0.75)",
    fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
  })
  const iconBtn: React.CSSProperties = { width: 44, height: 44, background: "none", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0 }

  return (
    <Portal>
      <div role="dialog" aria-modal="true" aria-label={`Reply to ${displayName}`}
        style={{ position: "fixed", inset: 0, zIndex: 9999, backgroundColor: "#080A09", display: "flex", flexDirection: "column", color: "white" }}>

        {/* Top bar */}
        <div style={{ flexShrink: 0, paddingTop: "env(safe-area-inset-top, 0px)", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 8px" }}>
            <button onClick={onClose} aria-label="Back" style={{ ...iconBtn, color: GREEN }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <p style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Reply</p>
            {!sent ? (
              <button onClick={() => setShowMenu(v => !v)} aria-label="More" style={{ ...iconBtn, color: "rgba(255,255,255,0.75)" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
              </button>
            ) : <div style={{ width: 44 }} />}
          </div>
        </div>

        {/* ••• menu */}
        {showMenu && (
          <div onClick={() => setShowMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 10001 }}>
            <div onClick={e => e.stopPropagation()} style={{ position: "absolute", right: 12, top: "calc(env(safe-area-inset-top, 0px) + 54px)", minWidth: 220, backgroundColor: "#1E2220", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14, overflow: "hidden", boxShadow: "0 12px 40px rgba(0,0,0,0.5)" }}>
              <button onClick={() => { setShowMenu(false); setShowSaveModal(true) }} style={{ width: "100%", padding: "14px 16px", background: "none", border: "none", color: "white", fontSize: 15, fontWeight: 600, textAlign: "left", cursor: "pointer" }}>
                Save as template
              </button>
              {selectedSavedId && (
                <button onClick={() => { setShowMenu(false); handleDeleteSaved(selectedSavedId) }} style={{ width: "100%", padding: "14px 16px", background: "none", border: "none", borderTop: "1px solid rgba(255,255,255,0.08)", color: "#FF6B6B", fontSize: 15, fontWeight: 600, textAlign: "left", cursor: "pointer" }}>
                  Delete this template
                </button>
              )}
            </div>
          </div>
        )}

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "18px 20px 24px" }}>
          {sent ? (
            <div style={{ textAlign: "center", padding: "60px 0" }}>
              <div style={{ width: 64, height: 64, borderRadius: "50%", backgroundColor: `${GREEN}18`, border: `1px solid ${GREEN}35`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <p style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 700 }}>Email sent</p>
              <p style={{ margin: 0, fontSize: 15, color: dim }}>Your message is on its way to {lead.name || "them"}.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Who */}
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#1E2622", color: GREEN, fontWeight: 700, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{initials}</div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 18, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</p>
                  {contactLine && <p style={{ margin: "2px 0 0", fontSize: 14, color: dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{contactLine}</p>}
                </div>
              </div>

              {/* Email | Text */}
              {hasEmail && hasPhone && (
                <div style={{ display: "flex", backgroundColor: "#161A18", borderRadius: 12, padding: 3 }}>
                  {(["email", "sms"] as Channel[]).map(ch => (
                    <button key={ch} onClick={() => { setChannel(ch); setError(null) }}
                      style={{ flex: 1, height: 36, border: "none", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 15, fontWeight: channel === ch ? 650 : 600, backgroundColor: channel === ch ? "#2A302D" : "transparent", color: channel === ch ? "white" : dim }}>
                      {ch === "email" ? "Email" : "Text"}
                    </button>
                  ))}
                </div>
              )}

              {/* Quick messages */}
              <div style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -20px", padding: "0 20px", scrollbarWidth: "none" }}>
                {builtIns.map(t => (
                  <button key={t.name} onClick={() => pickBuiltIn(t)} style={chip(selected === `b:${t.name}`)}>{t.name}</button>
                ))}
                {savedTemplates.map(t => (
                  <button key={t.id} onClick={() => pickSaved(t)} style={chip(selected === `s:${t.id}`)}>{t.name}</button>
                ))}
                <button onClick={pickBlank} style={chip(selected === "blank")}>Blank</button>
              </div>

              {/* Message */}
              {channel === "email" ? (
                <div style={{ display: "flex", flexDirection: "column", backgroundColor: "#121614", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, overflow: "hidden" }}>
                  <label htmlFor="reply-subject" style={{ padding: "12px 16px 0", fontSize: 12, fontWeight: 600, letterSpacing: "0.06em", color: "rgba(255,255,255,0.5)" }}>SUBJECT</label>
                  <input id="reply-subject" type="text" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject"
                    style={{ padding: "4px 16px 12px", background: "none", border: "none", borderBottom: "1px solid rgba(255,255,255,0.07)", color: "white", fontFamily: "inherit", fontSize: 16, fontWeight: 600, outline: "none" }} />
                  <textarea aria-label="Message" value={body} onChange={e => setBody(e.target.value)} placeholder="Write your message…"
                    style={{ minHeight: 260, padding: "14px 16px 18px", background: "none", border: "none", color: "rgba(255,255,255,0.92)", fontFamily: "inherit", fontSize: 16, lineHeight: 1.5, outline: "none", resize: "none" }} />
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                  <textarea aria-label="Text message" value={smsBody} onChange={e => setSmsBody(e.target.value)} placeholder="Write your text…" rows={5}
                    style={{ width: "85%", boxSizing: "border-box", backgroundColor: GREEN, color: "#06140C", border: "none", borderRadius: "20px 20px 6px 20px", padding: "12px 16px", fontFamily: "inherit", fontSize: 16, lineHeight: 1.45, outline: "none", resize: "none" }} />
                  <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,0.5)" }}>Tap the message to edit · {smsText.length} characters</p>
                </div>
              )}
              {error && <p style={{ margin: 0, fontSize: 13, color: "#F43F5E", fontWeight: 700 }}>{error}</p>}
            </div>
          )}
        </div>

        {/* Pinned action */}
        <div style={{ flexShrink: 0, padding: "12px 20px", paddingBottom: "max(20px, env(safe-area-inset-bottom, 0px))", borderTop: "1px solid rgba(255,255,255,0.05)", backgroundColor: "#080A09" }}>
          {sent ? (
            <button onClick={onClose} style={{ width: "100%", height: 54, borderRadius: 16, backgroundColor: GREEN, color: BLACK, border: "none", fontSize: 17, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>Done</button>
          ) : channel === "email" ? (
            <button onClick={handleSendEmail} disabled={!canSend}
              style={{ width: "100%", height: 54, borderRadius: 16, backgroundColor: GREEN, color: BLACK, border: "none", fontSize: 17, fontWeight: 800, cursor: canSend ? "pointer" : "default", opacity: canSend ? 1 : 0.4, fontFamily: "inherit" }}>
              {sending ? "Sending…" : "Send email"}
            </button>
          ) : (
            <>
              <p style={{ margin: "0 0 10px", textAlign: "center", fontSize: 13, color: dim }}>Sends from your own phone number</p>
              <a href={canSend ? `sms:${lead.phone?.replace(/\D/g, "")}?body=${encodeURIComponent(smsText)}` : undefined}
                aria-disabled={!canSend}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 54, borderRadius: 16, backgroundColor: GREEN, color: BLACK, fontSize: 17, fontWeight: 800, textDecoration: "none", opacity: canSend ? 1 : 0.4, pointerEvents: canSend ? "auto" : "none" }}>
                Open Messages
              </a>
            </>
          )}
        </div>
      </div>

      {/* Save template (centered Found pop-up) */}
      {showSaveModal && (
        <div onClick={() => setShowSaveModal(false)} style={{ position: "fixed", inset: 0, zIndex: 10002, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 340, backgroundColor: "#1E2220", borderRadius: 16, padding: "24px 20px" }}>
            <p style={{ margin: "0 0 14px", fontSize: 17, fontWeight: 700, color: "white" }}>Save as template</p>
            <input
              type="text"
              value={saveName}
              onChange={e => setSaveName(e.target.value)}
              placeholder="Template name"
              aria-label="Template name"
              autoFocus
              style={{ width: "100%", boxSizing: "border-box", backgroundColor: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, padding: "12px 14px", fontSize: 16, color: "white", outline: "none", marginBottom: 14, fontFamily: "inherit" }}
            />
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowSaveModal(false)} style={{ flex: 1, height: 44, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.06)", border: "none", color: dim, fontSize: 15, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
              <button onClick={handleSaveTemplate} disabled={saving || !saveName.trim()} style={{ flex: 1, height: 44, borderRadius: 10, backgroundColor: GREEN, color: BLACK, border: "none", fontSize: 15, fontWeight: 800, cursor: "pointer", opacity: (!saveName.trim() || saving) ? 0.4 : 1 }}>
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Portal>
  )
}
