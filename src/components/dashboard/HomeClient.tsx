"use client"

import AccountMenu from "@/components/dashboard/AccountMenu"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import UploadStatusHomeSlot from "@/components/dashboard/UploadStatusHomeSlot"
import { TYPE, TEXT_OPACITY, GREEN, BLACK, avatarColorFor, albumLabelFor } from "@/lib/dashboard/typography"
import type { SmartNextStep } from "@/lib/dashboard/smartNextStep"
import { getPublicSiteOrigin } from "@/lib/siteUrl"

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (m < 2)   return "just now"
  if (m < 60)  return `${m}m ago`
  if (h < 24)  return `${h}h ago`
  if (d === 1) return "yesterday"
  return `${d}d ago`
}

const AMBIENT: Record<string, string> = {
  morning:   "radial-gradient(ellipse 700px 500px at 10% -10%, rgba(255,184,107,0.09), transparent 60%)",
  afternoon: "radial-gradient(ellipse 700px 500px at 10% -10%, rgba(50,208,116,0.10), transparent 60%)",
  evening:   "radial-gradient(ellipse 700px 500px at 10% -10%, rgba(120,130,255,0.09), transparent 60%)",
}

type RecentLead = {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  message: string | null
  created_at: string | null
  source: string | null
}

type Props = {
  businessName: string
  greeting: string
  newCount: number
  totalCount: number
  topName: string | null
  topCreatedAt: string | null
  siteSlug: string
  customDomain: string | null
  isActive: boolean
  recentLeads: RecentLead[]
  lastPhotoAt: string | null
  industry: string | null
  smartNextStep: SmartNextStep | null
  hasContacts: boolean
  includedToolPrompt?: React.ReactNode
  openProjectCount?: number
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function sourceLabel(source: string | null | undefined): string | null {
  if (!source) return null
  const map: Record<string, string> = {
    website:         "Website form",
    website_form:    "Website form",
    found_form:      "Website form",
    google:          "Google",
    google_maps:     "Google Maps",
    referral:        "Referral",
    instagram:       "Instagram",
    facebook:        "Facebook",
    yelp:            "Yelp",
    walk_in:         "Walk-in",
    phone:           "Phone call",
    direct:          "Direct",
    manual:          "Added manually",
    online_ordering: "Online order",
    shopping_cart:   "Shop order",
    reservation:     "Reservation form",
    reservations:    "Reservation form",
  }
  return map[source.toLowerCase()] ?? source
}

// ── Leads sheet ──────────────────────────────────────────────────────────────

export default function HomeClient({
  businessName, greeting, newCount, totalCount,
  topName, topCreatedAt,
  siteSlug, customDomain, isActive, recentLeads, lastPhotoAt, industry, smartNextStep, hasContacts, includedToolPrompt, openProjectCount = 0,
}: Props) {
  const router = useRouter()
  // New-lead card opens a full page (Dec 11 no-slide-ups rule): one new lead
  // opens that request; several open the Requests list.
  const newLeadHref = industry === "food"
    ? "/people"
    : newCount === 1 && recentLeads[0]?.id ? `/leads?lead=${recentLeads[0].id}` : "/leads"
  const [copied,    setCopied]      = useState(false)
  const [mounted,   setMounted]     = useState(false)
  // The server runs on UTC, so the greeting it picks can be wrong (Dec 16:
  // "Good evening" at 2 PM in Arizona). Use the time on the owner's phone.
  const [timeOfDay, setTimeOfDay] = useState(greeting)
  useEffect(() => {
    const h = new Date().getHours()
    setTimeOfDay(h < 12 ? "morning" : h < 17 ? "afternoon" : "evening")
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50)
    return () => clearTimeout(t)
  }, [])

  function openCamera() {
    window.dispatchEvent(new CustomEvent("found:open-camera"))
  }

  async function handleShare() {
    const url = getPublicSiteOrigin(siteSlug, customDomain)
    if (navigator.share) {
      await navigator.share({ title: "My site on Found", url }).catch(() => {})
    } else {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const hasNewLead    = newCount > 0 && topName
  const isWelcome     = isActive && totalCount === 0
  const photoThisWeek = lastPhotoAt && Date.now() - new Date(lastPhotoAt).getTime() < 7 * 86400000

  // Industry-aware guest word for the alert card
  const guestWord   = industry === "food" ? "guest"  : "lead"
  const guestWordPl = industry === "food" ? "guests" : "leads"

  // Second tile: every business gets its projects tile, named with its
  // industry word (Jobs, Projects, Events, Shoots...). It never names one
  // project, so starting a new one is never confusing (Shawn, Dec 12).
  const homeAlbumLabel = albumLabelFor(industry ?? "")
  const tile2 = "job" as "job" | "share" | "photo" | "edit"
  void photoThisWeek

  const fade = (delay: number) => ({
    opacity: mounted ? 1 : 0,
    transform: mounted ? "translateY(0)" : "translateY(8px)",
    transition: `opacity 0.5s ease ${delay}s, transform 0.5s ease ${delay}s`,
  })

  return (
    <main style={{
      display: "flex",
      flexDirection: "column",
      backgroundColor: BLACK,
      backgroundImage: AMBIENT[timeOfDay] ?? AMBIENT.afternoon,
      // Fills the screen when content is short (the common case), but flows
      // and scrolls instead of clipping when a card pushes past one viewport.
      // Keep this as normal page flow. The dashboard wrapper and the trailing
      // spacer below provide clearance for the fixed tab bar and mobile browser
      // chrome; negative margins can make Safari trap the last row under the nav.
      minHeight: "calc(100dvh - 50px)",
    }}>

      {/* ── GREETING ── */}
      <div style={{ padding: "24px 24px 0", minWidth: 0, ...fade(0) }}>
        {/* Gear sits on the greeting line (Apple App Store pattern) and
            scrolls away with the page. No bar above Home (Dec 13). */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <h1 style={{ margin: 0, color: "white", fontSize: "1.75rem", fontWeight: 500, lineHeight: 1.2, letterSpacing: 0, minWidth: 0 }}>
            Good {timeOfDay}.
          </h1>
          <div className="home-greeting-gear" style={{ marginRight: -11, flexShrink: 0 }}>
            <AccountMenu size={44} />
          </div>
        </div>
        <p className="dashboard-business-name" style={{ margin: "8px 0 0", color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, fontSize: "1rem", fontWeight: 400, lineHeight: 1.45, letterSpacing: 0, overflowWrap: "anywhere" }}>
          {businessName}
        </p>
      </div>

      {includedToolPrompt && (
        <div style={{ padding: "12px 24px 0" }}>{includedToolPrompt}</div>
      )}

      {/* ── ALERT CARD — new leads ── */}
      {hasNewLead && (
        <div style={{ padding: "20px 20px 0", ...fade(0.06) }}>
          <button
            onClick={() => router.push(newLeadHref)}
            style={{
              width: "100%", textAlign: "left",
              background: "linear-gradient(160deg, rgba(50,208,116,0.14), rgba(50,208,116,0.04))",
              border: "1px solid rgba(50,208,116,0.28)",
              borderRadius: 24, padding: "20px 22px",
              cursor: "pointer",
              display: "flex", flexDirection: "column", gap: 6,
            }}
          >
            {/* Status line */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: GREEN, boxShadow: `0 0 10px ${GREEN}`, animation: "breathe 2s ease-in-out infinite", flexShrink: 0 }} />
                <span style={{ color: GREEN, ...TYPE.caption, fontWeight: 700 }}>
                  {newCount === 1 ? `1 new ${guestWord} this week` : `${newCount} new ${guestWordPl} this week`}
                </span>
              </div>
              <span style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})` }}>
                {topCreatedAt ? timeAgo(topCreatedAt) : ""}
              </span>
            </div>

            {/* Name */}
            <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "white", letterSpacing: "-0.02em", lineHeight: 1.1 }}>
              {topName}
            </div>

            {/* Tap prompt */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
              <span style={{ ...TYPE.footnote, color: `rgba(255,255,255,0.45)` }}>
                {newCount > 1 ? `+${newCount - 1} more` : "Tap to respond"}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: GREEN }}>See {guestWordPl}</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* ── ALL CAUGHT UP ── */}
      {!hasNewLead && !isWelcome && totalCount > 0 && (
        <div style={{ padding: "20px 24px 0", ...fade(0.06) }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "7px 14px", borderRadius: 100, backgroundColor: "rgba(50,208,116,0.08)", border: "1px solid rgba(50,208,116,0.15)" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: GREEN, animation: "breathe 2.4s ease-in-out infinite" }}/>
            <span style={{ ...TYPE.caption, color: GREEN, fontSize: "0.6875rem" }}>All caught up</span>
          </div>
          <div style={{ marginTop: 20, fontSize: "4rem", fontWeight: 300, color: "white", letterSpacing: "-0.04em", lineHeight: 1 }}>
            {totalCount}
          </div>
          <div style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.disabled})`, marginTop: 4 }}>
            total {totalCount === 1 ? "lead" : "leads"}
          </div>
        </div>
      )}

      {/* ── WELCOME — no leads yet ──
          Quiet status only. The actual Share action lives in the quick-action
          tile below (tile2 === "share") — a big duplicate hero card here just
          repeats that tile and eats the vertical space it needs to breathe. */}
      {isWelcome && (
        <div style={{ padding: "20px 24px 0", ...fade(0.06) }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "7px 14px", borderRadius: 100, backgroundColor: "rgba(50,208,116,0.08)", border: "1px solid rgba(50,208,116,0.15)" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: GREEN, animation: "breathe 2s ease-in-out infinite" }}/>
            <span style={{ ...TYPE.caption, color: GREEN, fontSize: "0.6875rem" }}>You&apos;re live</span>
          </div>
        </div>
      )}

      {/* ── QUICK ACTIONS — Camera + context tile ──
          Buttons sit right after status, close to the top. Only something
          urgent (the new-lead alert above) is allowed to outrank them. */}
      <div style={{ padding: "20px 20px 0", ...fade(0.12) }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 7.5rem), 1fr))", gap: 10 }}>

          {/* Camera — always */}
          <button
            onClick={openCamera}
            style={{
              flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between",
              padding: "20px 18px 18px", borderRadius: 24, minHeight: 118,
              background: GREEN, border: "none",
              cursor: "pointer", textAlign: "left",
              boxShadow: `0 4px 24px ${GREEN}55`,
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={BLACK} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            <div>
              <div style={{ fontSize: "0.9375rem", fontWeight: 800, color: BLACK, marginBottom: 3 }}>Camera</div>
              <div style={{ fontSize: "0.75rem", fontWeight: 500, color: "rgba(0,0,0,0.5)", lineHeight: 1.4 }}>Shoot &amp; sort later</div>
            </div>
          </button>

          {/* Context tile */}
          {tile2 === "job" && (
            <Link
              href="/photos?tab=jobs"
              style={{
                flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between",
                padding: "20px 18px 18px", borderRadius: 24, minHeight: 118,
                background: "linear-gradient(150deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%)",
                border: "1px solid rgba(255,255,255,0.1)",
                textDecoration: "none",
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="7" width="18" height="14" rx="2"/>
                <path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2"/>
              </svg>
              <div>
                <div style={{ fontSize: "0.9375rem", fontWeight: 700, color: "white", marginBottom: 3 }}>{homeAlbumLabel.plural}</div>
                <div style={{ fontSize: "0.75rem", fontWeight: 400, color: "rgba(255,255,255,0.38)", lineHeight: 1.4 }}>{openProjectCount > 0 ? `${openProjectCount} open` : "Start your first"}</div>
              </div>
            </Link>
          )}

          {tile2 === "share" && (
            <button
              onClick={handleShare}
              style={{
                flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between",
                padding: "20px 18px 18px", borderRadius: 24, minHeight: 118,
                background: "linear-gradient(150deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%)",
                border: "1px solid rgba(255,255,255,0.1)",
                cursor: "pointer", textAlign: "left",
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
              <div>
                <div style={{ fontSize: "0.9375rem", fontWeight: 700, color: "white", marginBottom: 3 }}>
                  {copied ? "Link Copied ✓" : "Share My Site"}
                </div>
                <div style={{ fontSize: "0.75rem", fontWeight: 400, color: "rgba(255,255,255,0.38)", lineHeight: 1.4 }}>Get more leads</div>
              </div>
            </button>
          )}

          {tile2 === "photo" && (
            <Link
              href="/photos"
              style={{
                flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between",
                padding: "20px 18px 18px", borderRadius: 24, minHeight: 118,
                background: "linear-gradient(150deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%)",
                border: "1px solid rgba(255,255,255,0.1)",
                textDecoration: "none",
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
              <div>
                <div style={{ fontSize: "0.9375rem", fontWeight: 700, color: "white", marginBottom: 3 }}>My Photos</div>
                <div style={{ fontSize: "0.75rem", fontWeight: 400, color: "rgba(255,255,255,0.38)", lineHeight: 1.4 }}>Gallery &amp; uploads</div>
              </div>
            </Link>
          )}

          {tile2 === "edit" && (
            <Link
              href="/site"
              prefetch
              style={{
                flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between",
                padding: "20px 18px 18px", borderRadius: 24, minHeight: 118,
                background: "linear-gradient(150deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%)",
                border: "1px solid rgba(255,255,255,0.1)",
                textDecoration: "none",
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              <div>
                <div style={{ fontSize: "0.9375rem", fontWeight: 700, color: "white", marginBottom: 3 }}>Edit My Site</div>
                <div style={{ fontSize: "0.75rem", fontWeight: 400, color: "rgba(255,255,255,0.38)", lineHeight: 1.4 }}>Copy, photos, services</div>
              </div>
            </Link>
          )}

        </div>
      </div>

      {/* ── ROW 2 — My Contacts + Edit My Site ── */}
      <div style={{ padding: "12px 20px 0", ...fade(0.18) }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 7.5rem), 1fr))", gap: 10 }}>

          {/* My Contacts */}
          {hasContacts && (
            <Link
              href="/contacts"
              style={{
                flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between",
                padding: "20px 18px 18px", borderRadius: 24, minHeight: 118,
                background: "linear-gradient(150deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.02) 100%)",
                border: "1px solid rgba(255,255,255,0.09)",
                textDecoration: "none",
              }}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
              </svg>
              <div>
                <div style={{ fontSize: "0.9375rem", fontWeight: 700, color: "white", marginBottom: 3 }}>My Contacts</div>
                <div style={{ fontSize: "0.75rem", fontWeight: 400, color: "rgba(255,255,255,0.38)", lineHeight: 1.4 }}>Vendors, staff &amp; suppliers</div>
              </div>
            </Link>
          )}

          {/* Edit My Site */}
          <Link
            href="/site"
            prefetch
            style={{
              flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between",
              padding: "20px 18px 18px", borderRadius: 24, minHeight: 118,
              background: "linear-gradient(150deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.02) 100%)",
              border: "1px solid rgba(255,255,255,0.09)",
              textDecoration: "none",
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            <div>
              <div style={{ fontSize: "0.9375rem", fontWeight: 700, color: "white", marginBottom: 3 }}>Edit My Site</div>
              <div style={{ fontSize: "0.75rem", fontWeight: 400, color: "rgba(255,255,255,0.38)", lineHeight: 1.4 }}>Copy, photos, services</div>
            </div>
          </Link>

        </div>
      </div>

      <UploadStatusHomeSlot />

      {/* ── RESPONSIVE SPACER — distributes empty space between buttons and the nudge below ── */}
      <div style={{ flex: 1, minHeight: 16, maxHeight: "clamp(16px, 8dvh, 72px)" }} />

      {/* Smart Next Step: a business-specific action, not a system alert. */}
      {smartNextStep && !hasNewLead && (
        <div style={{ padding: "0 24px 0", ...fade(0.1) }}>
          <Link href={smartNextStep.path} style={{ textDecoration: "none", display: "block" }}>
            <div style={{
              padding: "19px 2px 2px",
              borderTop: "1px solid rgba(255,255,255,0.1)",
            }}>
              <p style={{ margin: "0 0 8px", ...TYPE.caption, color: GREEN }}>
                {smartNextStep.eyebrow}
              </p>
              <h2 style={{ margin: "0 0 7px", color: "white", fontSize: "1.3125rem", fontWeight: 700, letterSpacing: "-0.015em", lineHeight: 1.12 }}>
                {smartNextStep.headline}
              </h2>
              <p style={{ margin: "0 0 14px", ...TYPE.subhead, fontWeight: 400, lineHeight: 1.5, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
                {smartNextStep.body}
              </p>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: GREEN, ...TYPE.subhead, fontWeight: 800 }}>
                {smartNextStep.action}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>
                </svg>
              </span>
            </div>
          </Link>
        </div>
      )}

      {/* Trailing safe-area clearance above the bottom tab bar — always present,
          regardless of whether the business tools nudge renders above it. */}
      <div style={{ height: "calc(env(safe-area-inset-bottom, 0px) + 132px)", flexShrink: 0 }} />

      <style>{`
        @keyframes breathe {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%       { transform: scale(1.1); opacity: 0.65; }
        }
        @keyframes hUp   { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes hFade { from { opacity: 0; }                 to { opacity: 1; }               }
      `}</style>
    </main>
  )
}
