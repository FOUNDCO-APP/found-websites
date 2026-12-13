"use client"

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react"

// Photos grid size, like the iPhone Photos app: pinch out for bigger squares,
// pinch in for smaller ones (1, 2, 3, 4, 5 or 7 across). Remembered on this phone.
const OPTIONS = [1, 2, 3, 4, 5, 7] as const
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

const SPRING = "cubic-bezier(.2,.9,.3,1)"

// Moves the grid to a new size while keeping every visible photo visually where it was,
// then glides each one to its new spot (so a size change never jumps).
function glideTo(node: HTMLElement, columns: number, containerScale: number, anchorId: string | null) {
  const viewport = window.innerHeight
  const before = new Map<HTMLElement, DOMRect>()
  node.querySelectorAll<HTMLElement>("[data-photo-id]").forEach(tile => {
    const rect = tile.getBoundingClientRect()
    if (rect.bottom > -viewport * 0.5 && rect.top < viewport * 1.5) before.set(tile, rect)
  })
  const anchor = anchorId ? node.querySelector<HTMLElement>(`[data-photo-id="${CSS.escape(anchorId)}"]`) : null
  const anchorBefore = anchor?.getBoundingClientRect()
  node.style.setProperty("--photo-cols", String(columns))
  node.style.transform = `scale(${containerScale})`
  setColumns(columns)
  // Keep the photo under the fingers in place.
  if (anchor && anchorBefore) window.scrollBy(0, anchor.getBoundingClientRect().top - anchorBefore.top)
  for (const [tile, from] of before) {
    const to = tile.getBoundingClientRect()
    if (!to.width) continue
    tile.style.transition = "none"
    tile.style.transformOrigin = "0 0"
    tile.style.transform = `translate(${(from.left - to.left) / containerScale}px, ${(from.top - to.top) / containerScale}px) scale(${from.width / to.width})`
  }
  void node.offsetWidth
  for (const tile of before.keys()) {
    tile.style.transition = `transform 280ms ${SPRING}`
    tile.style.transform = ""
    const clean = () => { tile.style.transition = ""; tile.style.transformOrigin = ""; tile.removeEventListener("transitionend", clean) }
    tile.addEventListener("transitionend", clean)
  }
}

// Attach to the grid. While pinching, the grid follows the fingers continuously, gliding
// through the sizes as the fingers pass them; on release it springs to rest with the photo
// under the fingers kept in place, like the iPhone Photos app.
export function usePinchToResizeGrid<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const gesture = useRef<{ distance: number; startColumns: number; effective: number; anchorId: string | null } | null>(null)

  const distance = (touches: TouchList) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY)
  const midpoint = (touches: TouchList) => ({ x: (touches[0].clientX + touches[1].clientX) / 2, y: (touches[0].clientY + touches[1].clientY) / 2 })

  const onStart = useCallback((e: TouchEvent) => {
    const node = ref.current
    if (e.touches.length !== 2 || !node) return
    lastPinchAt = Date.now()
    const mid = midpoint(e.touches)
    const rect = node.getBoundingClientRect()
    const hit = document.elementFromPoint(mid.x, mid.y)?.closest("[data-photo-id]") as HTMLElement | null
    gesture.current = { distance: distance(e.touches), startColumns: current, effective: current, anchorId: hit?.dataset.photoId ?? null }
    node.style.transformOrigin = `${mid.x - rect.left}px ${mid.y - rect.top}px`
    node.style.transition = "none"
    node.style.willChange = "transform"
  }, [])

  const onMove = useCallback((e: TouchEvent) => {
    const node = ref.current, g = gesture.current
    if (!node || !g || e.touches.length !== 2) return
    e.preventDefault()
    lastPinchAt = Date.now()
    const min = OPTIONS[0], max = OPTIONS[OPTIONS.length - 1]
    let effective = g.startColumns / (distance(e.touches) / g.distance)
    // Soft rubber band past the biggest and smallest sizes.
    if (effective < min) effective = min - (min - effective) * 0.3
    if (effective > max) effective = max + (effective - max) * 0.3
    g.effective = effective
    // Pass to the next size once the fingers are past the halfway point between sizes.
    const index = OPTIONS.indexOf(current as typeof OPTIONS[number])
    const smaller = OPTIONS[index + 1], bigger = OPTIONS[index - 1]
    if (smaller && effective > (current + smaller) / 2 + 0.08) glideTo(node, smaller, smaller / effective, g.anchorId)
    else if (bigger && effective < (current + bigger) / 2 - 0.08) glideTo(node, bigger, bigger / effective, g.anchorId)
    else node.style.transform = `scale(${current / effective})`
  }, [])

  const onEnd = useCallback((e: TouchEvent) => {
    const node = ref.current, g = gesture.current
    if (!node || !g || e.touches.length >= 2) return
    gesture.current = null
    lastPinchAt = Date.now()
    node.style.transition = `transform 320ms ${SPRING}`
    node.style.transform = "scale(1)"
    const finish = () => {
      node.removeEventListener("transitionend", finish)
      node.style.transition = ""
      node.style.transform = ""
      node.style.willChange = ""
    }
    node.addEventListener("transitionend", finish)
    setTimeout(finish, 380)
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
