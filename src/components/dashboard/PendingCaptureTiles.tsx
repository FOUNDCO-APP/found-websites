"use client"

import { useEffect, useState } from "react"
import type { DeviceCapture } from "@/lib/deviceUploadQueue"
import { captureVideoFrame } from "@/lib/videoPoster"

// New photos and videos show from the phone right away, like the iPhone
// Photos app, while they finish uploading in the background. The picture
// comes from the copy saved on this phone, so it never waits for the cloud.
export default function PendingCaptureTiles({ captures, gridColumns = "1fr 1fr" }: { captures: DeviceCapture[]; gridColumns?: string }) {
  if (!captures.length) return null
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.04em", color: "rgba(255,255,255,0.45)", marginBottom: 10 }}>
        Saving to your account
      </div>
      <div style={{ display: "grid", gridTemplateColumns: gridColumns, gap: 3 }}>
        {captures.map(capture => <PendingTile key={capture.id} capture={capture} />)}
      </div>
    </div>
  )
}

function PendingTile({ capture }: { capture: DeviceCapture }) {
  const isVideo = capture.mimeType.startsWith("video/")
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    let url: string | null = null
    let cancelled = false
    if (!isVideo) {
      url = URL.createObjectURL(capture.blob)
      setSrc(url)
    } else {
      void captureVideoFrame(capture.blob).then(frame => {
        if (cancelled || !frame) return
        url = URL.createObjectURL(frame)
        setSrc(url)
      }).catch(() => {})
    }
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url) }
  }, [capture.blob, isVideo])

  const attention = capture.state === "needs_attention"
  const percent = capture.uploadProgress && capture.uploadProgress.bytesTotal > 0
    ? Math.round((capture.uploadProgress.bytesUploaded / capture.uploadProgress.bytesTotal) * 100)
    : null
  const label = attention ? "Needs attention"
    : capture.state === "uploading" ? (percent !== null ? `Uploading ${percent}%` : "Uploading")
    : "Saved on phone"

  return (
    <div style={{ position: "relative", aspectRatio: "1", overflow: "hidden", backgroundColor: "#0b110d" }}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      )}
      {isVideo && (
        <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: 42, height: 42, borderRadius: "50%", backgroundColor: "rgba(0,0,0,0.58)", border: "1px solid rgba(255,255,255,0.16)", display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="white" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        </div>
      )}
      <div style={{ position: "absolute", left: 8, bottom: 8, padding: "4px 8px", borderRadius: 999, backgroundColor: attention ? "rgba(180,40,40,0.85)" : "rgba(0,0,0,0.65)", color: "white", fontSize: 11, fontWeight: 700 }}>
        {label}
      </div>
    </div>
  )
}
