// Bridge to the native FoundCo camera (mobile/ios/App/App/FoundCameraPlugin.swift).
// Only present inside the FoundCo iPhone app; the website and PWA keep the web camera.
import type { PluginListenerHandle } from "@capacitor/core"

export type NativeCapturedPhoto = {
  path: string
  webPath?: string
  fileName: string
  mimeType: string
  size: number
  width?: number
  height?: number
}

export type NativeCameraResult = { count: number; switchTo?: "video" }

type FoundCameraPlugin = {
  open(options: { destinationLabel?: string }): Promise<NativeCameraResult>
  readFile(options: { path: string }): Promise<{ data: string; mimeType: string }>
  deleteFile(options: { path: string }): Promise<void>
  addListener(event: "photoCaptured", listener: (photo: NativeCapturedPhoto) => void): Promise<PluginListenerHandle>
}

// The plugin is a Capacitor proxy that answers to ANY property name, including "then".
// Returning it from an async function (or resolving a promise with it) makes JavaScript
// treat it as a promise and wait forever. So it is always handed back inside a box.
let plugin: FoundCameraPlugin | null = null

async function camera(): Promise<{ cam: FoundCameraPlugin }> {
  if (!plugin) {
    const { registerPlugin } = await import("@capacitor/core")
    plugin = registerPlugin<FoundCameraPlugin>("FoundCamera")
  }
  return { cam: plugin }
}

/** True only inside a FoundCo app build that includes the native camera. */
export function isNativeCameraAvailable(): boolean {
  if (typeof window === "undefined") return false
  const headers = (window as unknown as { Capacitor?: { PluginHeaders?: { name: string }[] } }).Capacitor?.PluginHeaders
  return Array.isArray(headers) && headers.some(header => header.name === "FoundCamera")
}

/** Opens the native camera. Each photo is reported through onPhoto as soon as it is saved on the iPhone. */
export async function openNativeCamera(
  options: { destinationLabel?: string },
  onPhoto: (photo: NativeCapturedPhoto) => void,
  onStep?: (step: string) => void,
): Promise<NativeCameraResult> {
  const { cam } = await camera()
  onStep?.("plugin ready")
  const handle = await cam.addListener("photoCaptured", onPhoto)
  onStep?.("listener ready")
  try {
    onStep?.("open sent")
    return await cam.open(options)
  } finally {
    await handle.remove()
  }
}

/** Temporary diagnostic: a harmless round trip to the native camera plugin. */
export async function pingNativeCamera(): Promise<void> {
  await (await camera()).cam.deleteFile({ path: "" })
}

/** Reads a native capture as a Blob: direct file URL first, base64 through the bridge as a fallback. */
export async function readNativePhoto(photo: NativeCapturedPhoto): Promise<Blob> {
  const type = photo.mimeType || "image/jpeg"
  if (photo.webPath) {
    try {
      const response = await fetch(photo.webPath)
      if (response.ok) {
        const blob = await response.blob()
        if (blob.size > 0 && (!photo.size || blob.size === photo.size)) return new Blob([blob], { type })
      }
    } catch { /* Fall back to the bridge below. */ }
  }
  const { data } = await (await camera()).cam.readFile({ path: photo.path })
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type })
}

/** Removes the temporary iPhone copy once FoundCo has its own saved copy. */
export async function deleteNativePhoto(photo: NativeCapturedPhoto): Promise<void> {
  try { await (await camera()).cam.deleteFile({ path: photo.path }) } catch { /* Temporary files are also cleared by iOS. */ }
}
