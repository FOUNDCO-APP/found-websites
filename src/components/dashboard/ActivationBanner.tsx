"use client"

import React, { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"

const ActivateOverlay = dynamic(() => import("@/components/ActivateOverlay"), { ssr: false })

const GREEN = "#32D074"

// "Not live yet" strip (approved Dec 13): pinned just above the bottom tabs
// on every page, never dismissable, never under the Dynamic Island. It goes
// away only when the site is actually live (the layout stops rendering it).
export default function ActivationBanner({
  slug,
  companyName,
  isFoundingMember,
}: {
  slug: string
  companyName?: string
  isFoundingMember?: boolean
}) {
  const [activating, setActivating] = useState(false)
  const pathname = usePathname() ?? ""
  // Organize Dock hides the real dock, so the strip sits at the screen edge there.
  const dockHidden = pathname.endsWith("/more/dock")

  // Lets bottom action bars and page padding make room for the strip.
  useEffect(() => {
    document.documentElement.classList.add("found-not-live")
    return () => document.documentElement.classList.remove("found-not-live")
  }, [])

  // Sit exactly on top of the real dock. Its height varies a few points by
  // device (safe area, text size), and a guessed number let the dock cover
  // the strip's bottom edge, so the row looked low (Shawn, Dec 13).
  const [dockTop, setDockTop] = useState<number | null>(null)
  useEffect(() => {
    if (dockHidden) { setDockTop(null); return }
    const nav = document.querySelector<HTMLElement>(".found-mobile-nav")
    if (!nav) return
    const update = () => {
      const visible = getComputedStyle(nav).display !== "none"
      setDockTop(visible ? nav.getBoundingClientRect().height : null)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(nav)
    window.addEventListener("resize", update)
    return () => { ro.disconnect(); window.removeEventListener("resize", update) }
  }, [dockHidden])

  return (
    <>
      <div
        className={`found-not-live-strip found-glass${dockHidden ? " is-edge" : ""}`}
        role="status"
        style={dockTop != null ? { bottom: dockTop } : undefined}
      >
        <div style={{
          maxWidth: 720, margin: "0 auto", height: "100%",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <span aria-hidden style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#FF9F0A", flexShrink: 0 }} />
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.92)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              Your site isn&apos;t live yet.
            </p>
          </div>
          <button
            onClick={() => setActivating(true)}
            style={{
              flexShrink: 0, padding: "8px 16px", borderRadius: 100,
              backgroundColor: GREEN, border: "none", cursor: "pointer",
              fontSize: 13, fontWeight: 800, color: "#080A09", whiteSpace: "nowrap",
            }}
          >
            Activate
          </button>
        </div>
      </div>

      {activating && (
        <ActivateOverlay
          slug={slug}
          companyName={companyName ?? ""}
          isFoundingMember={isFoundingMember}
          returnTo="dashboard"
          onClose={() => setActivating(false)}
        />
      )}
    </>
  )
}
