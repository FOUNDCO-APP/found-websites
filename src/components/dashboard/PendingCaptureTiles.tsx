"use client"

import { useEffect, useState } from "react"
import type { DeviceCapture } from "@/lib/deviceUploadQueue"
import { captureVideoFrame } from "@/lib/videoPoster"
import { usePhotoGridColumns } from "@/lib/dashboard/usePhotoGridColumns"

// New photos and videos show from the phone right away, like the iPhone Photos
// app, while they finish saving to the account in the background. No status text:
// they simply appear, and quietly join the regular grid once saved.
export default function PendingCaptureTiles({ captures }: { captures: DeviceCapture[] }) {
  const columns = usePhotoGridColumns()
  if (!captures.length) return null
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 2, marginBottom: 2 }}>
      {captures.map(capture => <PendingTile key={capture.id} capture={capture} />)}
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

  return (
    <div style={{ position: "relative", aspectRatio: "1", overflow: "hidden", backgroundColor: "#151816" }}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      )}
      {isVideo && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="white" aria-hidden="true" style={{ position: "absolute", right: 6, bottom: 6, filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" }}><path d="M7 4.5v15l12.5-7.5z" /></svg>
      )}
    </div>
  )
}
