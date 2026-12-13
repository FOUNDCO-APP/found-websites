"use client"

import { useEffect, useState } from "react"
import { createVideoPoster } from "@/lib/videoPoster"

// Videos in photo grids show a still picture with a play badge, like the iPhone Photos grid.
// The full video only loads when it is opened. A video without a picture yet gets one made
// once (one at a time, in the background) and saved, so it never has to be made again.
const posterByUrl = new Map<string, string>()
const posterListeners = new Map<string, Set<(poster: string) => void>>()
const posterQueue: Array<{ id: string; url: string }> = []
const posterQueued = new Set<string>()
let posterWorking = false

function requestVideoPoster(id: string, url: string) {
  if (posterQueued.has(id) || posterByUrl.has(url)) return
  posterQueued.add(id)
  posterQueue.push({ id, url })
  void runPosterQueue()
}

async function runPosterQueue() {
  if (posterWorking) return
  posterWorking = true
  try {
    while (posterQueue.length) {
      const next = posterQueue.shift()!
      const poster = await createVideoPoster(next.id, next.url).catch(() => null)
      if (!poster) continue
      posterByUrl.set(next.url, poster)
      posterListeners.get(next.url)?.forEach(listener => listener(poster))
    }
  } finally {
    posterWorking = false
  }
}

export default function VideoPreviewTile({ src, poster, photoId }: { src: string; poster?: string | null; photoId?: string }) {
  const [madePoster, setMadePoster] = useState<string | null>(() => posterByUrl.get(src) ?? null)
  const [failed, setFailed] = useState(false)
  const shown = !failed ? (poster || madePoster) : null

  useEffect(() => {
    if (poster) { posterByUrl.set(src, poster); return }
    const listeners = posterListeners.get(src) ?? new Set<(value: string) => void>()
    const listener = (value: string) => setMadePoster(value)
    listeners.add(listener)
    posterListeners.set(src, listeners)
    if (photoId) requestVideoPoster(photoId, src)
    return () => { listeners.delete(listener) }
  }, [src, poster, photoId])

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: "radial-gradient(circle at 50% 35%, rgba(45,210,117,0.18), rgba(11,17,13,0.92) 58%, #070907 100%)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {shown && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      )}
      <div style={{ position: "absolute", inset: 0, background: shown ? "linear-gradient(to top, rgba(0,0,0,0.18), transparent 55%)" : "linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0))", pointerEvents: "none" }} />
      <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: 42, height: 42, borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.58)", border: "1px solid rgba(255,255,255,0.16)", display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
      </div>
    </div>
  )
}
