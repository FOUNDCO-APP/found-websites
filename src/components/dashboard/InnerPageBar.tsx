"use client"

import { useEffect } from "react"
import { TYPE, TEXT_OPACITY, GREEN as SIGNAL_GREEN } from "@/lib/dashboard/typography"

// Approved Dec 12 (Shawn, mockups D1-D4): every inner page uses one standard
// top bar - back arrow, centered title, optional action on the right. While an
// inner page is open, the FOUND / business / gear bar is hidden so the owner
// always has an obvious way back.

let hideCount = 0

export function useHideAppHeader(active = true) {
  useEffect(() => {
    if (!active) return
    hideCount += 1
    document.documentElement.classList.add("found-hide-app-header")
    return () => {
      hideCount = Math.max(0, hideCount - 1)
      if (hideCount === 0) document.documentElement.classList.remove("found-hide-app-header")
    }
  }, [active])
}

export function BackArrow() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}

export function ShareGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7" />
      <polyline points="16 6 12 2 8 6" />
      <line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  )
}

export function InnerPageBar({
  title,
  subtitle,
  onBack,
  onTitleClick,
  right,
  background = "#0B0F0D",
  sticky = true,
}: {
  title: string
  subtitle?: string | null
  onBack: () => void
  onTitleClick?: () => void
  right?: React.ReactNode
  background?: string
  sticky?: boolean
}) {
  useHideAppHeader()
  const titleStyle: React.CSSProperties = {
    margin: 0,
    ...TYPE.headline,
    fontWeight: 700,
    color: "white",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  }
  return (
    <div
      style={{
        position: sticky ? "sticky" : "relative",
        top: 0,
        zIndex: 35,
        background,
        padding: "calc(env(safe-area-inset-top, 0px) + 6px) 6px 8px",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        display: "grid",
        gridTemplateColumns: "48px minmax(0, 1fr) 48px",
        alignItems: "center",
        flexShrink: 0,
      }}
    >
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: SIGNAL_GREEN, cursor: "pointer", padding: 0 }}
      >
        <BackArrow />
      </button>
      <div style={{ textAlign: "center", minWidth: 0 }}>
        {onTitleClick ? (
          <button type="button" onClick={onTitleClick} style={{ ...titleStyle, display: "block", width: "100%", border: "none", background: "none", padding: 0, cursor: "pointer", fontFamily: "inherit" }}>
            {title}
          </button>
        ) : (
          <h2 style={titleStyle}>{title}</h2>
        )}
        {subtitle && (
          <div style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 1 }}>
            {subtitle}
          </div>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "center" }}>{right}</div>
    </div>
  )
}

// One big green button pinned to the bottom of an inner page.
export function InnerPageAction({
  label,
  onClick,
  disabled,
  hint,
  bottomOffset = "0px",
  background = "#0B0F0D",
  icon,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  hint?: string
  bottomOffset?: string
  background?: string
  icon?: React.ReactNode
}) {
  return (
    <div
      style={{
        position: "sticky",
        bottom: bottomOffset,
        zIndex: 20,
        padding: "12px 0 calc(env(safe-area-inset-bottom, 0px) + 12px)",
        background: `linear-gradient(180deg, rgba(11,15,13,0), ${background} 26%)`,
      }}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        style={{
          width: "100%",
          minHeight: 56,
          borderRadius: 16,
          border: "none",
          backgroundColor: disabled ? "rgba(255,255,255,0.08)" : SIGNAL_GREEN,
          color: disabled ? "rgba(255,255,255,0.28)" : "#080A09",
          ...TYPE.headline,
          fontWeight: 800,
          cursor: disabled ? "default" : "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          fontFamily: "inherit",
        }}
      >
        {icon}
        {label}
      </button>
      {hint && (
        <div style={{ textAlign: "center", marginTop: 8, ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>{hint}</div>
      )}
    </div>
  )
}
