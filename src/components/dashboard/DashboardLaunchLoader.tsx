"use client"

import { useLayoutEffect, useRef } from "react"
import Spinner from "@/components/Spinner"
import { BLACK, GREEN } from "@/lib/dashboard/typography"

// Every dashboard loading state uses this one spinner, always in the exact center of the screen,
// so it never jumps between pages. It fades in only if loading takes longer than a moment,
// so quick page changes show no spinner at all.
const SHOW_AFTER_MS = 300
// When one loading screen hands over to the next (page, then its data), show the next one at once
// instead of hiding and fading it back in.
const HANDOFF_MS = 400
let lastLoaderGoneAt = 0
let loadersShowing = 0

export default function DashboardLaunchLoader({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (loadersShowing > 0 || Date.now() - lastLoaderGoneAt < HANDOFF_MS) {
      const el = ref.current
      if (el) el.style.animationDelay = "0ms"
    }
    loadersShowing++
    return () => {
      loadersShowing--
      lastLoaderGoneAt = Date.now()
    }
  }, [])

  return (
    <div
      ref={ref}
      aria-label="Loading"
      role="status"
      style={{
        position: "fixed",
        inset: 0,
        // The very first app launch covers the screen; in-app loading sits over the page without hiding it.
        backgroundColor: compact ? "transparent" : BLACK,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 30,
        animation: `found-loader-in 180ms ease-out ${SHOW_AFTER_MS}ms both`,
      }}
    >
      <span
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: "hidden",
          clip: "rect(0, 0, 0, 0)",
          whiteSpace: "nowrap",
          border: 0,
        }}
      >
        Loading
      </span>
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `radial-gradient(circle, ${GREEN}1F 0%, ${GREEN}0D 46%, transparent 70%)`,
          boxShadow: `0 0 34px ${GREEN}24`,
        }}
      >
        <Spinner size={42} thickness={3} color={GREEN} trackColor="rgba(255,255,255,0.12)" />
      </div>
    </div>
  )
}
