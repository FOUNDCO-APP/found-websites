"use client"

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react"

// Photos grid size, like the iPhone Photos app: pinch out for bigger squares,
// pinch in for smaller ones. Remembered on this phone.
const OPTIONS = [1, 3, 5] as const
const KEY = "found.photoGridColumns"
const listeners = new Set<() => void>()
let current = 3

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

// Attach to the grid's scroll area. Two-finger pinch steps the size once per gesture.
export function usePinchToResizeGrid<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const start = useRef<number | null>(null)
  const changed = useRef(false)

  const distance = (touches: TouchList) => {
    const [a, b] = [touches[0], touches[1]]
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }

  const onStart = useCallback((e: TouchEvent) => {
    if (e.touches.length === 2) { start.current = distance(e.touches); changed.current = false }
  }, [])
  const onMove = useCallback((e: TouchEvent) => {
    if (e.touches.length !== 2 || start.current === null) return
    e.preventDefault()
    if (changed.current) return
    const ratio = distance(e.touches) / start.current
    const index = OPTIONS.indexOf(current as typeof OPTIONS[number])
    if (ratio > 1.18 && index > 0) { setColumns(OPTIONS[index - 1]); changed.current = true }
    else if (ratio < 0.85 && index < OPTIONS.length - 1) { setColumns(OPTIONS[index + 1]); changed.current = true }
  }, [])
  const onEnd = useCallback((e: TouchEvent) => {
    if (e.touches.length < 2) start.current = null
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
