"use client"

import { useEffect, useRef } from "react"
import {
  hideNativeGrid,
  onNativeGridLongPress,
  onNativeGridTap,
  rememberNativeGridRect,
  setNativeGridInteractive,
  showNativeGrid,
  type NativeGridSection,
} from "@/lib/nativePhotoGrid"

// Leaves the space under the Photos tabs open and shows Apple's own photo grid there
// (FoundCo iPhone app only). The header, tabs and bottom bar stay part of the page. When the
// page opens something over that space (the full-screen viewer, sheets, menus) the grid
// steps aside. If the grid can't start, onUnavailable switches back to the web grid.
export default function NativePhotoGridHost({ sections, onTap, onLongPress, onUnavailable }: {
  sections: NativeGridSection[]
  onTap: (id: string) => void
  onLongPress?: (id: string) => void
  onUnavailable?: () => void
}) {
  const holeRef = useRef<HTMLDivElement | null>(null)
  const sectionsRef = useRef(sections)
  sectionsRef.current = sections
  const onTapRef = useRef(onTap)
  onTapRef.current = onTap
  const onLongPressRef = useRef(onLongPress)
  onLongPressRef.current = onLongPress
  const onUnavailableRef = useRef(onUnavailable)
  onUnavailableRef.current = onUnavailable
  const frameRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null)

  // Mount: open the page up, measure the space, listen for taps.
  useEffect(() => {
    const hole = holeRef.current
    if (!hole) return
    let disposed = false
    const restore: Array<() => void> = []

    // The page doesn't scroll on this screen; the grid scrolls itself.
    window.scrollTo(0, 0)
    for (const node of [document.documentElement, document.body]) {
      const previous = node.style.overflow
      node.style.overflow = "hidden"
      restore.push(() => { node.style.overflow = previous })
    }
    const dockHeight = () => {
      const probe = document.createElement("div")
      probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;height:var(--found-dock-h, 0px)"
      document.body.appendChild(probe)
      const h = probe.offsetHeight
      probe.remove()
      return h
    }

    const measure = () => {
      const top = Math.max(0, hole.getBoundingClientRect().top)
      const height = Math.max(0, window.innerHeight - top - dockHeight())
      hole.style.height = `${height}px`
      return { x: 0, y: top, width: window.innerWidth, height }
    }

    // Touches go to the grid only where nothing of the page sits on top of it.
    let interactive = true
    let pending = 0
    const checkCovered = () => {
      pending = 0
      const frame = frameRef.current
      if (!frame || disposed) return
      let clear = true
      for (const fx of [0.08, 0.5, 0.92]) {
        for (const fy of [0.04, 0.5, 0.96]) {
          const el = document.elementFromPoint(frame.x + frame.width * fx, frame.y + frame.height * fy)
          // The open space itself, or the see-through page around it, lets touches through.
          if (!el || !(el === hole || el.contains(hole))) { clear = false; break }
        }
        if (!clear) break
      }
      if (clear !== interactive) {
        interactive = clear
        void setNativeGridInteractive(clear).catch(() => {})
      }
    }
    const scheduleCheck = () => {
      if (!pending) pending = requestAnimationFrame(checkCovered)
    }
    const observer = new MutationObserver(scheduleCheck)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden", "open"] })
    document.addEventListener("transitionend", scheduleCheck, true)

    const onResize = () => {
      const frame = measure()
      frameRef.current = frame
      void showNativeGrid(frame, sectionsRef.current).catch(() => {})
      scheduleCheck()
    }
    window.addEventListener("resize", onResize)

    // Wait one frame so the header and tabs have their final size.
    const first = requestAnimationFrame(() => {
      if (disposed) return
      frameRef.current = measure()
      void showNativeGrid(frameRef.current, sectionsRef.current)
        .then(() => scheduleCheck())
        .catch(() => { if (!disposed) onUnavailableRef.current?.() })
    })
    let tapTimer: ReturnType<typeof setTimeout> | null = null

    const handles: Array<Promise<{ remove: () => Promise<void> }>> = [
      onNativeGridTap(data => {
        rememberNativeGridRect(data.id, data)
        // The viewer opens over the grid; step the grid aside right away so it never
        // covers the photo growing out of its square. Re-check shortly in case nothing opened.
        interactive = false
        void setNativeGridInteractive(false).catch(() => {})
        onTapRef.current(data.id)
        if (tapTimer) clearTimeout(tapTimer)
        tapTimer = setTimeout(scheduleCheck, 450)
      }),
      onNativeGridLongPress(data => onLongPressRef.current?.(data.id)),
    ]

    return () => {
      disposed = true
      cancelAnimationFrame(first)
      if (tapTimer) clearTimeout(tapTimer)
      if (pending) cancelAnimationFrame(pending)
      observer.disconnect()
      document.removeEventListener("transitionend", scheduleCheck, true)
      window.removeEventListener("resize", onResize)
      handles.forEach(handle => void handle.then(h => h.remove()).catch(() => {}))
      void hideNativeGrid().catch(() => {})
      restore.reverse().forEach(undo => undo())
    }
  }, [])

  // New photos, hearts or filters: update the grid in place (only when something changed).
  const key = JSON.stringify(sections)
  useEffect(() => {
    if (frameRef.current) void showNativeGrid(frameRef.current, sectionsRef.current).catch(() => {})
  }, [key])

  return <div ref={holeRef} aria-hidden="true" style={{ width: "100%", height: "60vh" }} />
}
