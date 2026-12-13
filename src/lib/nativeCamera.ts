// Bridge to the native FoundCo camera (mobile/ios/App/App/FoundCameraPlugin.swift).
// Only present inside the FoundCo iPhone app; the website and PWA keep the web camera.
import type { PluginListenerHandle } from "@capacitor/core"

export type NativeCapturedFile = {
  path: string
  webPath?: string
  fileName: string
  mimeType: string
  size: number
  width?: number
  height?: number
}

export type NativeCapturedPhoto = NativeCapturedFile
export type NativeCapturedVideo = NativeCapturedFile & { duration?: number }

// switchTo is only sent by older app builds (before native video); newer builds record video themselves.
// review: the owner tapped the thumbnail and wants to see what was just taken (app builds after Dec 13).
export type NativeCameraResult = { count: number; switchTo?: "video"; review?: boolean }

type FoundCameraPlugin = {
  open(options: { destinationLabel?: string; videoCodec?: "hevc" | "h264" }): Promise<NativeCameraResult>
  readFile(options: { path: string }): Promise<{ data: string; mimeType: string }>
  readFileChunk(options: { path: string; offset: number; length: number }): Promise<{ data: string; offset: number; size: number; mimeType: string }>
  deleteFile(options: { path: string }): Promise<void>
  addListener(event: "photoCaptured", listener: (photo: NativeCapturedPhoto) => void): Promise<PluginListenerHandle>
  addListener(event: "videoCaptured", listener: (video: NativeCapturedVideo) => void): Promise<PluginListenerHandle>
  addListener(event: "cameraOpened", listener: () => void): Promise<PluginListenerHandle>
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

export type NativeCameraHandlers = {
  onPhoto: (photo: NativeCapturedPhoto) => void
  onVideo?: (video: NativeCapturedVideo) => void
  onOpened?: () => void
}

/** Opens the native camera. Each photo and video is reported as soon as it is saved on the iPhone. */
export async function openNativeCamera(
  options: { destinationLabel?: string; videoCodec?: "hevc" | "h264" },
  handlers: NativeCameraHandlers,
): Promise<NativeCameraResult> {
  const { cam } = await camera()
  const handles: PluginListenerHandle[] = []
  try {
    handles.push(await cam.addListener("photoCaptured", handlers.onPhoto))
    if (handlers.onVideo) handles.push(await cam.addListener("videoCaptured", handlers.onVideo))
    if (handlers.onOpened) handles.push(await cam.addListener("cameraOpened", handlers.onOpened))
    return await cam.open(options)
  } finally {
    await Promise.all(handles.map(handle => handle.remove().catch(() => undefined)))
  }
}

function base64ToBytes(data: string): Uint8Array {
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

const CHUNK_BYTES = 2 * 1024 * 1024

/** Reads a native capture as a Blob: direct file URL first, then through the bridge (in pieces for videos). */
export async function readNativeCapture(file: NativeCapturedFile): Promise<Blob> {
  const type = file.mimeType || "image/jpeg"
  if (file.webPath) {
    try {
      const response = await fetch(file.webPath)
      if (response.ok) {
        const blob = await response.blob()
        if (blob.size > 0 && (!file.size || blob.size === file.size)) return new Blob([blob], { type })
      }
    } catch { /* Fall back to the bridge below. */ }
  }
  const { cam } = await camera()
  if (type.startsWith("video/")) {
    // Videos can be tens of MB; one base64 string that size is too much for the bridge.
    const parts: Uint8Array[] = []
    let offset = 0
    let total = file.size || 0
    for (let guard = 0; guard < 1000; guard++) {
      const chunk = await cam.readFileChunk({ path: file.path, offset, length: CHUNK_BYTES })
      total = chunk.size || total
      const bytes = base64ToBytes(chunk.data)
      if (!bytes.length) break
      parts.push(bytes)
      offset += bytes.length
      if (total && offset >= total) break
    }
    if (!offset || (total && offset !== total)) throw new Error("The video could not be read completely.")
    return new Blob(parts as BlobPart[], { type })
  }
  const { data } = await cam.readFile({ path: file.path })
  return new Blob([base64ToBytes(data) as BlobPart], { type })
}

/** @deprecated Use readNativeCapture. */
export const readNativePhoto = readNativeCapture

/** Removes the temporary iPhone copy once FoundCo has its own saved copy. */
export async function deleteNativeCapture(file: NativeCapturedFile): Promise<void> {
  try { await (await camera()).cam.deleteFile({ path: file.path }) } catch { /* Temporary files are also cleared by iOS. */ }
}

/** @deprecated Use deleteNativeCapture. */
export const deleteNativePhoto = deleteNativeCapture
