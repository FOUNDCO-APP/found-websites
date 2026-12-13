"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"

const GREEN = "#32D074"
const BLACK = "#080A09"

// Inside the FoundCo iPhone/Android app, plans are paid on the website, not in the app.
// The US App Store allows a button that sends the owner to the website to pay.
// window.open(..., "_blank") makes the app hand the link to Safari.
export default function NativeWebCheckoutSheet({
  url,
  headline = "Finish on foundco.app",
  body = "Plans are paid on our secure website. Safari opens, you pay there, then come back to FoundCo.",
  buttonLabel = "Continue on foundco.app",
  onClose,
}: {
  url: string
  headline?: string
  body?: string
  buttonLabel?: string
  onClose: () => void
}) {
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [])

  // When the owner comes back from Safari, reload so the new plan shows.
  useEffect(() => {
    if (!opened) return
    const onVisible = () => { if (document.visibilityState === "visible") window.location.reload() }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [opened])

  function openWebsite() {
    setOpened(true)
    window.open(url, "_blank", "noopener")
  }

  return createPortal(
    <div
      style={{ position: "fixed", inset: 0, zIndex: 99999, backgroundColor: "rgba(8,10,9,0.86)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{ width: "100%", maxWidth: 470, borderRadius: "28px 28px 0 0", backgroundColor: BLACK, border: "1px solid rgba(255,255,255,0.1)", borderBottom: "none", boxShadow: "0 -24px 70px rgba(0,0,0,0.58)", overflow: "hidden" }}>
        <div style={{ height: 1, backgroundColor: GREEN }} />
        <div style={{ padding: "22px 26px calc(26px + env(safe-area-inset-bottom))" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: GREEN, boxShadow: `0 0 8px ${GREEN}` }} />
              <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: GREEN }}>Your plan</span>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" style={{ width: 38, height: 38, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.6)", fontSize: 20, lineHeight: 1, cursor: "pointer" }}>×</button>
          </div>

          <h2 style={{ margin: "0 0 10px", fontSize: 26, fontWeight: 300, lineHeight: 1.2, color: "white" }}>{headline}</h2>
          <p style={{ margin: "0 0 24px", fontSize: 15, lineHeight: 1.5, color: "rgba(255,255,255,0.62)" }}>{body}</p>

          <button
            type="button"
            onClick={openWebsite}
            style={{ width: "100%", minHeight: 54, borderRadius: 999, border: "none", backgroundColor: GREEN, color: BLACK, fontSize: 16, fontWeight: 900, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}
          >
            {buttonLabel}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 17 17 7" /><path d="M8 7h9v9" />
            </svg>
          </button>

          {opened && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ width: "100%", marginTop: 12, minHeight: 48, borderRadius: 999, border: "1px solid rgba(255,255,255,0.14)", background: "transparent", color: "white", fontSize: 15, fontWeight: 700, cursor: "pointer" }}
            >
              I&apos;m done, refresh FoundCo
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
