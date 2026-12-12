"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { usePathname, useRouter } from "next/navigation"
import { TYPE, TEXT_OPACITY, GREEN as SIGNAL_GREEN } from "@/lib/dashboard/typography"

// FoundCo page frame (approved Dec 12, mockups D1-D4 + glass bars).
// Two kinds of pages besides Home:
//  - Pages (Photos, Leads, ...): one locked glass bar with the title and the
//    page's buttons; a back arrow when the page is not in the dock.
//  - Inner pages (a project, Notes, Share, ...): locked glass bar with a back
//    arrow and a centered title.
// The FOUND / business / gear bar only shows on Home. Look and feel live in
// globals.css (.found-glass, .found-topbar, .found-subbar, .found-bottom-action).

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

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

// Publishes the real top bar height so a second locked row (like the Photos
// tabs) can sit right under it.
function useTopbarHeight(ref: React.RefObject<HTMLElement | null>) {
  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const root = document.documentElement
    const update = () => root.style.setProperty("--found-topbar-h", `${el.offsetHeight}px`)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      ro.disconnect()
      root.style.removeProperty("--found-topbar-h")
    }
  }, [])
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

const barRowStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(48px, 1fr) minmax(0, auto) minmax(48px, 1fr)",
  alignItems: "center",
  minHeight: 48,
  padding: "calc(env(safe-area-inset-top, 0px) + 4px) 6px 4px",
}

const compactTitleStyle: React.CSSProperties = {
  margin: 0,
  ...TYPE.headline,
  fontWeight: 700,
  color: "white",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  textAlign: "center",
}

export function InnerPageBar({
  title,
  subtitle,
  onBack,
  onTitleClick,
  right,
  bleed = 0,
}: {
  title: string
  subtitle?: string | null
  onBack: () => void
  onTitleClick?: () => void
  right?: React.ReactNode
  /** Horizontal padding of the page around the bar, so it reaches the edges. */
  bleed?: number
}) {
  useHideAppHeader()
  const ref = useRef<HTMLDivElement>(null)
  useTopbarHeight(ref)
  return (
    <div ref={ref} className="found-topbar found-glass" style={{ ...barRowStyle, marginLeft: -bleed, marginRight: -bleed, flexShrink: 0 }}>
      <div style={{ display: "flex", justifyContent: "flex-start" }}>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: SIGNAL_GREEN, cursor: "pointer", padding: 0 }}
        >
          <BackArrow />
        </button>
      </div>
      <div style={{ minWidth: 0, maxWidth: "62vw" }}>
        {onTitleClick ? (
          <button type="button" onClick={onTitleClick} style={{ ...compactTitleStyle, display: "block", width: "100%", border: "none", background: "none", padding: 0, cursor: "pointer", fontFamily: "inherit" }}>
            {title}
          </button>
        ) : (
          <h2 style={compactTitleStyle}>{title}</h2>
        )}
        {subtitle && (
          <div style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "center", marginTop: 1 }}>
            {subtitle}
          </div>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8 }}>{right}</div>
    </div>
  )
}

/**
 * Page bar (approved Dec 12): one locked glass bar for every page except Home.
 * Back arrow on the left (only when the page is not in this business's bottom
 * dock; the dock publishes that on <html>, see DashboardNav), a centered
 * title, the page's buttons on the right. An optional second locked row
 * (tabs, filters) sits right under it. No large title, no subtitle.
 */
export function TabPageHeader({
  title,
  actions,
  children,
  gutter = 24,
  bleed = 0,
  leading,
}: {
  title: string
  actions?: React.ReactNode
  children?: React.ReactNode
  /** Replaces the back arrow on the left (e.g. More's "Edit"). */
  leading?: React.ReactNode
  /** Page side padding inside the header. */
  gutter?: number
  /** Side padding of the parent, so the glass reaches the screen edges. */
  bleed?: number
}) {
  useHideAppHeader()
  const barRef = useRef<HTMLDivElement>(null)
  useTopbarHeight(barRef)
  const router = useRouter()
  const pathname = usePathname()

  function goBack() {
    const prefix = pathname.startsWith("/dashboard") ? "/dashboard" : ""
    if (typeof window !== "undefined" && window.history.length > 1) router.back()
    else router.push(`${prefix}/more`)
  }

  return (
    <>
      <div ref={barRef} className="found-topbar found-glass" style={{ ...barRowStyle, padding: `calc(env(safe-area-inset-top, 0px) + 4px) ${Math.max(gutter - 14, 6)}px 4px`, marginLeft: -bleed, marginRight: -bleed, borderBottomColor: children ? "transparent" : undefined }}>
        <div style={{ display: "flex", justifyContent: "flex-start", alignItems: "center" }}>
          {leading ?? (<button
            type="button"
            className="found-page-back"
            onClick={goBack}
            aria-label="Back"
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", background: "none", border: "none", color: SIGNAL_GREEN, cursor: "pointer", padding: 0 }}
          >
            <BackArrow />
          </button>)}
        </div>
        <h1 style={{ ...compactTitleStyle, maxWidth: "52vw" }}>{title}</h1>
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8 }}>{actions}</div>
      </div>
      {children && (
        <div className="found-subbar found-glass" style={{ marginLeft: -bleed, marginRight: -bleed, padding: `6px ${gutter}px 10px` }}>
          {children}
        </div>
      )}
    </>
  )
}

/** Green round "+" for a page bar. */
export function BarAddButton({ onClick, label = "Add" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} style={{
      width: 38, height: 38, borderRadius: "50%", backgroundColor: SIGNAL_GREEN, border: "none", cursor: "pointer",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0,
    }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#080A09" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    </button>
  )
}

/**
 * The one main action, pinned to the screen in a glass bar. It never moves
 * with scrolling or pull-to-stretch. `aboveDock` sits it right on top of the
 * tab dock; otherwise it sits at the bottom edge (full-screen pages).
 * Pages using it should leave room at the bottom (see BottomActionSpacer).
 */
export function BottomActionBar({ children, aboveDock = false }: { children: React.ReactNode; aboveDock?: boolean }) {
  return (
    <div className={`found-bottom-action found-glass${aboveDock ? "" : " is-edge"}`}>
      <div className="found-bottom-action-inner">{children}</div>
    </div>
  )
}

export function BottomActionSpacer({ height = 120 }: { height?: number }) {
  return <div aria-hidden="true" style={{ height, flexShrink: 0 }} />
}

export function PrimaryActionButton({
  label,
  onClick,
  disabled,
  icon,
  muted,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  icon?: React.ReactNode
  muted?: boolean
}) {
  const off = disabled && !muted
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        width: "100%",
        minHeight: 54,
        borderRadius: 16,
        border: "none",
        backgroundColor: off ? "rgba(255,255,255,0.08)" : muted ? "rgba(255,255,255,0.12)" : SIGNAL_GREEN,
        color: off ? "rgba(255,255,255,0.28)" : muted ? "white" : "#080A09",
        ...TYPE.headline,
        fontWeight: 800,
        cursor: disabled ? "default" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        fontFamily: "inherit",
        opacity: disabled && muted ? 0.7 : 1,
      }}
    >
      {icon}
      {label}
    </button>
  )
}

export function ActionHint({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ textAlign: "center", marginTop: 7, ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>{children}</div>
  )
}

// Kept for full-screen pages built earlier today (Notes).
export function InnerPageAction({ label, onClick, disabled, hint, icon }: {
  label: string
  onClick: () => void
  disabled?: boolean
  hint?: string
  icon?: React.ReactNode
}) {
  return (
    <>
      <BottomActionSpacer height={hint ? 120 : 96} />
      <BottomActionBar>
        <PrimaryActionButton label={label} onClick={onClick} disabled={disabled} icon={icon} />
        {hint && <ActionHint>{hint}</ActionHint>}
      </BottomActionBar>
    </>
  )
}
