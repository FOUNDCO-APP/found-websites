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

// Changes the grid to a new size with a quick crossfade, like the iPhone Photos app: a
// still copy of the old arrangement fades out on top while the new one fades in under it,
// so nothing flies around. The photo under the fingers stays in the same place.
function crossfadeTo(node: HTMLElement, columns: number, containerScale: number, anchorId: string | null) {
  const rect = node.getBoundingClientRect()
  const oldScale = rect.width / node.offsetWidth || 1
  const ghost = node.cloneNode(true) as HTMLElement
  ghost.querySelectorAll("[data-photo-id]").forEach(tile => tile.removeAttribute("data-photo-id"))
  ghost.removeAttribute("id")
  Object.assign(ghost.style, {
    position: "fixed", left: `${rect.left}px`, top: `${rect.top}px`, width: `${node.offsetWidth}px`, margin: "0",
    transformOrigin: "0 0", transform: `scale(${oldScale})`, transition: "none", pointerEvents: "none", zIndex: "1",
  })
  ghost.setAttribute("aria-hidden", "true")

  const anchor = anchorId ? node.querySelector<HTMLElement>(`[data-photo-id="${CSS.escape(anchorId)}"]`) : null
  const anchorBefore = anchor?.getBoundingClientRect()
  node.style.setProperty("--photo-cols", String(columns))
  node.style.transform = `scale(${containerScale})`
  setColumns(columns)
  if (anchor && anchorBefore) window.scrollBy(0, anchor.getBoundingClientRect().top - anchorBefore.top)

  document.body.appendChild(ghost)
  node.style.opacity = "0"
  void node.offsetWidth
  node.style.transition = "opacity 200ms ease"
  node.style.opacity = "1"
  ghost.style.transition = "opacity 200ms ease"
  ghost.style.opacity = "0"
  setTimeout(() => {
    ghost.remove()
    if (gestureActive) node.style.transition = "none"
  }, 220)
}
let gestureActive = false

// Attach to the grid. While pinching, the grid follows the fingers continuously, gliding
// through the sizes (a quick crossfade) as the fingers pass them; on release it springs to rest with the photo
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
    gestureActive = true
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
    if (smaller && effective > (current + smaller) / 2 + 0.15) crossfadeTo(node, smaller, smaller / effective, g.anchorId)
    else if (bigger && effective < (current + bigger) / 2 - 0.15) crossfadeTo(node, bigger, bigger / effective, g.anchorId)
    else node.style.transform = `scale(${current / effective})`
  }, [])

  const onEnd = useCallback((e: TouchEvent) => {
    const node = ref.current, g = gesture.current
    if (!node || !g || e.touches.length >= 2) return
    gesture.current = null
    gestureActive = false
    lastPinchAt = Date.now()
    node.style.transition = `transform 320ms ${SPRING}, opacity 200ms ease`
    node.style.transform = "scale(1)"
    const finish = () => {
      node.removeEventListener("transitionend", finish)
      node.style.transition = ""
      node.style.transform = ""
      node.style.opacity = ""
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
