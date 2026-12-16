"use client"

// Shared thank-you screen for every public form on a Found site (contact,
// estimate, booking request, shared-project "ask about this"). Approved Dec 16:
// https://claude.ai/artifact/LYDZYW891qxzeZUcGhXb3F
// Only true promises: the request went straight to the business, they will
// reach out, and a confirmation went to the email the customer typed.

import { useEffect, useRef } from "react"
import { formatPhoneDisplay } from "@/lib/formatPhone"

export type ThankYouDetails = {
  firstName: string
  phone: string
  email: string
  service: string
  message: string
  date: string
  time: string
  partySize: string
}

export function readThankYouDetails(form: HTMLFormElement): ThankYouDetails {
  const data = new FormData(form)
  const get = (key: string) => String(data.get(key) ?? "").trim()
  const first = get("name").split(/\s+/)[0] ?? ""
  return {
    firstName: first ? first.charAt(0).toUpperCase() + first.slice(1) : "",
    phone: get("phone"),
    email: get("email"),
    service: get("service") || get("project_type"),
    message: get("message") || get("notes"),
    date: get("date"),
    time: get("time"),
    partySize: get("party_size"),
  }
}

function prettyDate(value: string) {
  const d = new Date(`${value}T12:00:00`)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
}

function prettyTime(value: string) {
  const m = /^(\d{1,2}):(\d{2})/.exec(value)
  if (!m) return value
  const h = Number(m[1])
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`
}

function Check({ size = 44, width = 2.8 }: { size?: number; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path className="found-ty-draw" d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

export default function FormThankYou({
  kind,
  accent,
  businessName,
  businessPhone,
  details,
  nextLink,
  compact = false,
}: {
  kind: "estimate" | "message" | "reservation"
  accent: string
  businessName: string
  businessPhone?: string | null
  details: ThankYouDetails | null
  nextLink?: { href: string; label: string } | null
  compact?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const name = details?.firstName ?? ""
  const business = businessName || "We"

  useEffect(() => {
    if (compact) return
    const el = rootRef.current
    if (!el) return
    const top = el.getBoundingClientRect().top
    if (top < 0 || top > window.innerHeight * 0.5) el.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [compact])

  const headline =
    kind === "reservation"
      ? name ? `Request sent, ${name}!` : "Request sent!"
      : kind === "message"
        ? name ? `Thanks, ${name}!` : "Thanks for reaching out!"
        : name ? `You're all set, ${name}!` : "You're all set!"

  const sub =
    kind === "reservation"
      ? `${business} will call or text you to confirm. It's not booked until you hear back.`
      : kind === "message"
        ? `Your message is with ${business} now. Expect a reply soon.`
        : `Your request went straight to ${business}. They'll call or text you to talk it through.`

  const phoneShown = details?.phone ? formatPhoneDisplay(details.phone) : ""
  const tel = businessPhone ? businessPhone.replace(/[^\d+]/g, "") : ""

  const steps =
    kind === "estimate"
      ? [
          { title: "Request received", body: details?.service ? `Just now · ${details.service}` : "Just now" },
          { title: `${business} reaches out`, body: phoneShown ? `By call or text at ${phoneShown}` : "By call, text or email" },
          { title: "You get your estimate", body: "A clear price before any work starts" },
        ]
      : null

  return (
    <div ref={rootRef} style={{ textAlign: "center", padding: compact ? "8px 4px 4px" : "24px 0 8px", scrollMarginTop: 96 }}>
      <style>{`
        @keyframes foundTyPop{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
        @keyframes foundTyRing{0%{transform:scale(.85);opacity:.5}100%{transform:scale(1.9);opacity:0}}
        @keyframes foundTyDraw{from{stroke-dashoffset:40}to{stroke-dashoffset:0}}
        @keyframes foundTyRise{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}
        .found-ty-pop{animation:foundTyPop .55s cubic-bezier(.2,.9,.3,1.2) both}
        .found-ty-ring{animation:foundTyRing 1.6s ease-out .3s 3}
        .found-ty-draw{stroke-dasharray:40;animation:foundTyDraw .45s ease-out .35s both}
        .found-ty-rise{animation:foundTyRise .5s ease-out .15s both}
        @media (prefers-reduced-motion: reduce){.found-ty-pop,.found-ty-ring,.found-ty-draw,.found-ty-rise{animation:none}.found-ty-ring{opacity:0}}
      `}</style>

      <div style={{ position: "relative", width: compact ? 72 : 92, height: compact ? 72 : 92, margin: "0 auto 22px" }}>
        <div className="found-ty-ring" style={{ position: "absolute", inset: 0, borderRadius: "50%", background: accent, opacity: 0 }} />
        <div className="found-ty-pop" style={{ position: "absolute", inset: 0, borderRadius: "50%", background: accent, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 12px 30px rgba(0,0,0,.18)" }}>
          <Check size={compact ? 34 : 44} />
        </div>
      </div>

      <div className="found-ty-rise">
        <h2 style={{ margin: "0 0 10px", fontSize: compact ? 25 : 30, lineHeight: 1.12, fontWeight: 800, letterSpacing: "-0.02em", color: "#111" }}>{headline}</h2>
        <p style={{ margin: "0 auto 24px", fontSize: 16, lineHeight: 1.5, color: "#555", maxWidth: 380 }}>{sub}</p>

        {steps && (
          <div style={{ borderRadius: 18, background: "#f6f7f8", padding: "18px 18px 4px", textAlign: "left", maxWidth: 440, margin: "0 auto" }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#6b6b6b", marginBottom: 12 }}>What happens next</div>
            {steps.map((step, i) => (
              <div key={step.title} style={{ display: "flex", gap: 14, paddingBottom: 14 }}>
                <div style={{
                  width: 28, height: 28, flex: "none", borderRadius: "50%", boxSizing: "border-box",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800,
                  ...(i === 0 ? { background: accent } : i === 1 ? { border: `2px solid ${accent}`, color: accent } : { border: "2px solid #d6d8db", color: "#8a8a8a" }),
                }}>
                  {i === 0 ? <Check size={15} width={3} /> : i + 1}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: "#111" }}>{step.title}</div>
                  <div style={{ fontSize: 14, color: "#666", lineHeight: 1.4 }}>{step.body}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {kind === "message" && details?.message && (
          <div style={{ borderRadius: 18, background: "#f6f7f8", padding: 18, textAlign: "left", maxWidth: 440, margin: "0 auto" }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#6b6b6b", marginBottom: 8 }}>You wrote</div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "#333", fontStyle: "italic", display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              &ldquo;{details.message}&rdquo;
            </p>
          </div>
        )}

        {kind === "reservation" && details && (details.date || details.time) && (
          <div style={{ borderRadius: 18, background: "#f6f7f8", padding: "4px 18px", textAlign: "left", maxWidth: 440, margin: "0 auto" }}>
            {[
              details.date ? ["Day", prettyDate(details.date)] : null,
              details.time ? ["Time", prettyTime(details.time)] : null,
              details.partySize ? ["Party", `${details.partySize} ${details.partySize === "1" ? "person" : "people"}`] : null,
            ].filter(Boolean).map((row, i, all) => (
              <div key={row![0]} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", fontSize: 15, borderBottom: i < all.length - 1 ? "1px solid #e6e7e9" : "none" }}>
                <span style={{ color: "#666" }}>{row![0]}</span>
                <span style={{ fontWeight: 700, color: "#111" }}>{row![1]}</span>
              </div>
            ))}
          </div>
        )}

        {details?.email && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 16, fontSize: 14, color: "#666", flexWrap: "wrap" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
            <span>Confirmation sent to <span style={{ overflowWrap: "anywhere" }}>{details.email}</span></span>
          </div>
        )}

        {(tel || nextLink) && (
          <div style={{ maxWidth: 440, margin: "26px auto 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            {tel && (
              <a href={`tel:${tel}`} style={{ width: "100%", minHeight: 54, borderRadius: 14, background: accent, color: "#fff", textDecoration: "none", fontWeight: 700, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "0 16px", boxSizing: "border-box" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg>
                {kind === "reservation" ? "Call to confirm now" : `Can't wait? Call ${businessName || "us"}`}
              </a>
            )}
            {nextLink && (
              <a href={nextLink.href} style={{ fontSize: 15, fontWeight: 600, color: "#333", textDecoration: "none", padding: "6px 0" }}>
                {nextLink.label} &rarr;
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
