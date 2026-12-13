"use client"

import { useState } from "react"

// Videos in photo grids show a still picture with a play badge, like the iPhone Photos grid.
// The full video only loads when it is opened. A video without a picture yet gets one made
// on the server soon after upload (see src/lib/server/mediaPreviews.ts).
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function VideoPreviewTile({ src, poster, photoId }: { src: string; poster?: string | null; photoId?: string }) {
  const [failed, setFailed] = useState(false)
  const shown = !failed ? poster : null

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
