"use client"

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react"

// Photos grid size, like the iPhone Photos app: pinch out for bigger squares,
// pinch in for smaller ones. Remembered on this phone.
const OPTIONS = [1, 3, 5] as const
const KEY = "found.photoGridColumns"
const listeners = new Set<() => void>()
let current = 3
let lastPinchAt = 0

/** True right after a pinch, so lifting the fingers never opens a photo. */
export function recentlyPinched() {
  return Date.now() - lastPinchAt < 450
}

function read() {
  try {
    const saved = Number(window.localStorage.getItem(KEY))
    if ((OPTIONS as readonly number[]).includes(saved)) current = saved
  } catch { /* storage off: keep default */ }
}
if (typeof window !== "undefined") read()

function setColumns(next: number) {
  if (next === current) return
  current = next
  try { window.localStorage.setItem(KEY, String(next)) } catch { /* ignore */ }
  listeners.forEach(listener => listener())
}

export function usePhotoGridColumns() {
  return useSyncExternalStore(
    listener => { listeners.add(listener); return () => { listeners.delete(listener) } },
    () => current,
    () => 3,
  )
}

// Attach to the grid. While pinching, the grid grows or shrinks live under the fingers;
// on release it springs to the nearest size (1, 3 or 5 across) and the photo under the
// fingers stays where it was, like the iPhone Photos app.
export function usePinchToResizeGrid<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const gesture = useRef<{ distance: number; originX: number; originY: number; anchorId: string | null; anchorTop: number; scale: number } | null>(null)
  const settling = useRef(false)

  const distance = (touches: TouchList) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY)
  const midpoint = (touches: TouchList) => ({ x: (touches[0].clientX + touches[1].clientX) / 2, y: (touches[0].clientY + touches[1].clientY) / 2 })

  const onStart = useCallback((e: TouchEvent) => {
    const node = ref.current
    if (e.touches.length !== 2 || !node || settling.current) return
    lastPinchAt = Date.now()
    const mid = midpoint(e.touches)
    const rect = node.getBoundingClientRect()
    const hit = document.elementFromPoint(mid.x, mid.y)?.closest("[data-photo-id]") as HTMLElement | null
    gesture.current = {
      distance: distance(e.touches), originX: mid.x - rect.left, originY: mid.y - rect.top,
      anchorId: hit?.dataset.photoId ?? null, anchorTop: hit?.getBoundingClientRect().top ?? 0, scale: 1,
    }
    node.style.transformOrigin = `${mid.x - rect.left}px ${mid.y - rect.top}px`
    node.style.transition = "none"
    node.style.willChange = "transform"
  }, [])

  const onMove = useCallback((e: TouchEvent) => {
    const node = ref.current, g = gesture.current
    if (!node || !g || e.touches.length !== 2) return
    e.preventDefault()
    lastPinchAt = Date.now()
    const raw = distance(e.touches) / g.distance
    // Follows the fingers, with a soft rubber band past the biggest and smallest sizes.
    const min = current / OPTIONS[OPTIONS.length - 1], max = current / OPTIONS[0]
    const scale = raw < min ? min - (min - raw) * 0.25 : raw > max ? max + (raw - max) * 0.25 : raw
    g.scale = scale
    node.style.transform = `scale(${scale})`
  }, [])

  const onEnd = useCallback((e: TouchEvent) => {
    const node = ref.current, g = gesture.current
    if (!node || !g || e.touches.length >= 2) return
    gesture.current = null
    lastPinchAt = Date.now()
    // The size the fingers were showing: tiles at this scale ≈ this many across.
    const shown = current / g.scale
    const target = OPTIONS.reduce((best, option) => Math.abs(option - shown) < Math.abs(best - shown) ? option : best, OPTIONS[0] as number)
    const targetScale = current / target
    settling.current = true
    node.style.transition = "transform 280ms cubic-bezier(.2,.9,.25,1.08)"
    node.style.transform = `scale(${targetScale})`
    let done = false
    const finish = () => {
      if (done) return
      done = true
      node.removeEventListener("transitionend", finish)
      node.style.transition = "none"
      node.style.transform = ""
      node.style.willChange = ""
      setColumns(target)
      // Keep the photo that was under the fingers in the same place on screen.
      requestAnimationFrame(() => {
        if (g.anchorId) {
          const anchor = node.querySelector(`[data-photo-id="${CSS.escape(g.anchorId)}"]`) as HTMLElement | null
          if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - g.anchorTop)
        }
        settling.current = false
      })
    }
    node.addEventListener("transitionend", finish)
    setTimeout(finish, 340)
  }, [])

  useEffect(() => {
    const node = ref.current
    if (!node) return
    node.addEventListener("touchstart", onStart, { passive: true })
    node.addEventListener("touchmove", onMove, { passive: false })
    node.addEventListener("touchend", onEnd, { passive: true })
    node.addEventListener("touchcancel", onEnd, { passive: true })
    return () => {
      node.removeEventListener("touchstart", onStart)
      node.removeEventListener("touchmove", onMove)
      node.removeEventListener("touchend", onEnd)
      node.removeEventListener("touchcancel", onEnd)
    }
  })

  return ref
}
