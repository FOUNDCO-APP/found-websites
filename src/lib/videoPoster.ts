"use client"

// Still pictures for videos, like the iPhone Photos grid: the grid shows a small picture,
// and the full video only loads when it is opened. The picture is taken from the video's
// first moments and saved next to it, once.

const MAX_EDGE = 480
const FRAME_TIMEOUT_MS = 12_000

function wait<T>(target: HTMLMediaElement, events: string[], ms: number): Promise<T | null> {
  return new Promise(resolve => {
    const done = (value: T | null) => {
      clearTimeout(timer)
      events.forEach(e => target.removeEventListener(e, onEvent))
      target.removeEventListener("error", onError)
      resolve(value)
    }
    const onEvent = () => done(true as T)
    const onError = () => done(null)
    const timer = setTimeout(() => done(null), ms)
    events.forEach(e => target.addEventListener(e, onEvent, { once: true }))
    target.addEventListener("error", onError, { once: true })
  })
}

/** Draws one early frame of a video (a Blob or a URL) into a small JPEG. Returns null if it can't. */
export async function captureVideoFrame(source: Blob | string): Promise<Blob | null> {
  if (typeof document === "undefined") return null
  const objectUrl = typeof source === "string" ? null : URL.createObjectURL(source)
  const video = document.createElement("video")
  video.muted = true
  video.playsInline = true
  video.setAttribute("playsinline", "")
  video.preload = "auto"
  if (!objectUrl) video.crossOrigin = "anonymous"
  video.src = objectUrl ?? (source as string)
  try {
    if (video.readyState < 2 && !await wait(video, ["loadeddata"], FRAME_TIMEOUT_MS)) return null
    const target = Math.min(0.15, Number.isFinite(video.duration) ? video.duration / 2 : 0.15)
    if (target > 0) {
      video.currentTime = target
      await wait(video, ["seeked"], 3000)
    }
    // Some iPhones only paint a frame once playback has started.
    if (!video.videoWidth) {
      try { await video.play(); video.pause() } catch { /* Not allowed: keep trying to draw below. */ }
    }
    const width = video.videoWidth
    const height = video.videoHeight
    if (!width || !height) return null
    const scale = Math.min(1, MAX_EDGE / Math.max(width, height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext("2d")
    if (!context) return null
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob | null>(resolve => canvas.toBlob(blob => resolve(blob), "image/jpeg", 0.8))
  } catch {
    return null
  } finally {
    video.removeAttribute("src")
    video.load()
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}

/** Saves a still picture for an uploaded video. Best effort: a missing picture never fails the upload. */
export async function saveVideoPoster(photoId: string, frame: Blob, photosEndpoint = "/api/photos"): Promise<string | null> {
  try {
    const form = new FormData()
    form.set("photo_id", photoId)
    form.set("file", frame, `${photoId}.jpg`)
    const response = await fetch(`${photosEndpoint}/poster`, { method: "POST", body: form, credentials: "same-origin" })
    if (!response.ok) return null
    const body = await response.json().catch(() => null) as { poster_url?: string } | null
    return body?.poster_url ?? null
  } catch {
    return null
  }
}

/** Makes and saves the still picture for one video. Returns the picture's URL, or null. */
export async function createVideoPoster(photoId: string, source: Blob | string, photosEndpoint?: string): Promise<string | null> {
  const frame = await captureVideoFrame(source)
  if (!frame || frame.size < 512) return null
  return saveVideoPoster(photoId, frame, photosEndpoint)
}
