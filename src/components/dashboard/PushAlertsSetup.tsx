"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { listenForOpenedAlerts, pushPermission, pushTurnedOff, turnOnPushAlerts } from "@/lib/nativePush"

// New-lead alerts in the FoundCo iPhone app (approved Dec 14).
// - Already allowed: quietly re-saves this iPhone for the signed-in owner on each open.
// - Not asked yet: a small card on Home offers "Turn on" (Apple asks once).
// - Tapping an alert opens the matching page (leads, orders, schedule).
// Website and PWA: renders nothing.

const DISMISS_KEY = "found_push_card_dismissed"
const GREEN = "#32D074"
const BLACK = "#080A09"

export default function PushAlertsSetup({ enabled }: { enabled: boolean }) {
  const pathname = usePathname()
  const router = useRouter()
  const [showCard, setShowCard] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState("")

  useEffect(() => {
    let cancelled = false
    let removeListener = () => {}
    void listenForOpenedAlerts(path => router.push(path)).then(remove => {
      if (cancelled) remove()
      else removeListener = remove
    })
    return () => {
      cancelled = true
      removeListener()
    }
  }, [router])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void (async () => {
      const permission = await pushPermission()
      if (cancelled || !permission) return
      if (pushTurnedOff()) return // switched off in Account > App settings
      if (permission === "granted") {
        void turnOnPushAlerts()
        return
      }
      let dismissed = false
      try { dismissed = localStorage.getItem(DISMISS_KEY) === "1" } catch { /* private mode */ }
      if (permission === "prompt" && !dismissed) setShowCard(true)
    })()
    return () => { cancelled = true }
  }, [enabled])

  const isHome = pathname === "/" || pathname === "/dashboard" || pathname === "/dashboard/"
  if (!showCard || !isHome) return null

  function dismiss() {
    try { localStorage.setItem(DISMISS_KEY, "1") } catch { /* private mode */ }
    setShowCard(false)
  }

  async function turnOn() {
    setBusy(true)
    const result = await turnOnPushAlerts()
    setBusy(false)
    if (result.ok) {
      setShowCard(false)
      return
    }
    if (result.denied) {
      dismiss()
      return
    }
    setNote("Couldn't turn on alerts. Try again with signal.")
  }

  return (
    <div
      role="dialog"
      aria-label="New lead alerts"
      style={{
        position: "fixed", left: 12, right: 12, zIndex: 45,
        bottom: "calc(var(--found-dock-h, 84px) + 12px)",
        maxWidth: 520, margin: "0 auto",
        padding: "16px 16px 16px 18px", borderRadius: 18,
        backgroundColor: "rgba(28,32,30,0.92)",
        backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
        display: "flex", alignItems: "center", gap: 14,
      }}
    >
      <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, backgroundColor: "rgba(50,208,116,0.14)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "white", lineHeight: 1.3 }}>Know the moment a lead comes in</p>
        <p style={{ margin: "3px 0 0", fontSize: 13, color: "rgba(255,255,255,0.55)", lineHeight: 1.35 }}>
          {note || "Get an alert for new requests, orders and bookings."}
        </p>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0 }}>
        <button
          type="button"
          disabled={busy}
          onClick={() => void turnOn()}
          style={{ border: "none", borderRadius: 100, backgroundColor: GREEN, color: BLACK, fontSize: 14, fontWeight: 800, padding: "9px 16px", cursor: "pointer", opacity: busy ? 0.6 : 1 }}
        >
          {busy ? "…" : "Turn on"}
        </button>
        <button
          type="button"
          onClick={dismiss}
          style={{ border: "none", background: "none", color: "rgba(255,255,255,0.45)", fontSize: 12, fontWeight: 600, padding: 2, cursor: "pointer" }}
        >
          Not now
        </button>
      </div>
    </div>
  )
}
