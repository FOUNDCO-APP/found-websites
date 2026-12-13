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
  /** App builds after Dec 13: the file lives in the app's own folder until the cloud has it. */
  durable?: boolean
  companyId?: string
  accountId?: string
  albumId?: string | null
  createdAt?: number
}

export type NativeCapturedPhoto = NativeCapturedFile
export type NativeCapturedVideo = NativeCapturedFile & { duration?: number }

// scope tells the app which business a capture belongs to, so a capture saved with no signal
// can still be sent to the right place after the app restarts.
export type NativeCameraOptions = {
  destinationLabel?: string
  videoCodec?: "hevc" | "h264"
  companyId?: string
  accountId?: string
  albumId?: string | null
}

// switchTo is only sent by older app builds (before native video); newer builds record video themselves.
// review: the owner tapped the thumbnail and wants to see what was just taken (app builds after Dec 13).
export type NativeCameraResult = { count: number; switchTo?: "video"; review?: boolean }

type FoundCameraPlugin = {
  open(options: NativeCameraOptions): Promise<NativeCameraResult>
  listCaptures(): Promise<{ files: NativeCapturedFile[] }>
  uploadFile(options: { path: string; url: string; contentType: string }): Promise<{ status: number }>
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

function pluginHasMethod(method: string): boolean {
  if (typeof window === "undefined") return false
  const headers = (window as unknown as { Capacitor?: { PluginHeaders?: { name: string; methods?: { name: string }[] }[] } }).Capacitor?.PluginHeaders
  const plugin = Array.isArray(headers) ? headers.find(header => header.name === "FoundCamera") : undefined
  return !!plugin?.methods?.some(item => item.name === method)
}

/** True in app builds that can send files with iPhone's background upload. */
export function isNativeUploadAvailable(): boolean {
  return pluginHasMethod("uploadFile")
}

/** Sends a capture from the app's own folder. Keeps going if the app is closed. */
export async function uploadNativeCapture(path: string, url: string, contentType: string): Promise<{ status: number }> {
  try {
    return await (await camera()).cam.uploadFile({ path, url, contentType })
  } catch {
    return { status: 0 }
  }
}

/** Captures still in the app's own folder (saved with no signal, or not yet in the cloud). */
export async function listNativeCaptures(): Promise<NativeCapturedFile[]> {
  if (!pluginHasMethod("listCaptures")) return []
  try { return (await (await camera()).cam.listCaptures()).files ?? [] } catch { return [] }
}

export type NativeCameraHandlers = {
  onPhoto: (photo: NativeCapturedPhoto) => void
  onVideo?: (video: NativeCapturedVideo) => void
  onOpened?: () => void
}

/** Opens the native camera. Each photo and video is reported as soon as it is saved on the iPhone. */
export async function openNativeCamera(
  options: NativeCameraOptions,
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
export async function deleteNativeCapture(file: Pick<NativeCapturedFile, "path">): Promise<void> {
  try { await (await camera()).cam.deleteFile({ path: file.path }) } catch { /* Temporary files are also cleared by iOS. */ }
}

/** @deprecated Use deleteNativeCapture. */
export const deleteNativePhoto = deleteNativeCapture

/** The ID in a native capture's file name (photo-<id>.jpg / video-<id>.mov), used as its upload ID. */
export function nativeCaptureId(fileName: string): string | null {
  const match = /^(?:photo|video)-([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\./i.exec(fileName)
  return match ? match[1].toLowerCase() : null
}
