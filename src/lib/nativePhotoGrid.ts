// Bridge to Apple's native photo grid in the FoundCo iPhone app
// (mobile/ios/App/App/FoundPhotoGrid.swift). Only present in app builds after Dec 14;
// the website, PWA and older app builds keep the web grid.
import type { PluginListenerHandle } from "@capacitor/core"

export type NativeGridItem = {
  id: string
  thumb?: string | null
  full?: string | null
  localPath?: string | null
  video?: boolean
  favorite?: boolean
  pending?: boolean
}
export type NativeGridSection = { title: string; items: NativeGridItem[] }
export type NativeViewerItem = {
  id: string
  thumb?: string | null
  full?: string | null
  video?: string | null
  day?: string
  time?: string
  favorite?: boolean
  gallery?: boolean
  placeLabel?: string | null
  note?: string | null
}
export type NativeViewerMenuEntry = { id: string; label: string; icon: string }
type Rect = { x: number; y: number; width: number; height: number }

type FoundPhotoGridPlugin = {
  show(options: { frame: Rect; sections: NativeGridSection[]; columns?: number }): Promise<{ items?: number }>
  setInteractive(options: { enabled: boolean }): Promise<void>
  hide(): Promise<void>
  reveal(options: { id: string }): Promise<Partial<Rect>>
  setHidden(options: { id: string | null }): Promise<void>
  openViewer(options: { items: NativeViewerItem[]; index: number; actions: string[]; menu: NativeViewerMenuEntry[] }): Promise<void>
  updateViewer(options: { items: NativeViewerItem[] }): Promise<void>
  suspendViewer(options: { suspended: boolean }): Promise<void>
  closeViewer(): Promise<void>
  addListener(event: "viewerAction", listener: (data: { action: string; id: string }) => void): Promise<PluginListenerHandle>
  addListener(event: "viewerClosed", listener: (data: { id: string }) => void): Promise<PluginListenerHandle>
  addListener(event: "photoTapped", listener: (data: Rect & { id: string }) => void): Promise<PluginListenerHandle>
  addListener(event: "photoLongPressed", listener: (data: { id: string }) => void): Promise<PluginListenerHandle>
}

// The plugin is a Capacitor proxy that answers to any property, including "then", so it is
// never returned from an async function directly (see nativeCamera.ts).
let plugin: FoundPhotoGridPlugin | null = null
async function grid(): Promise<{ g: FoundPhotoGridPlugin }> {
  if (!plugin) {
    const { registerPlugin } = await import("@capacitor/core")
    plugin = registerPlugin<FoundPhotoGridPlugin>("FoundPhotoGrid")
  }
  return { g: plugin }
}

/** True only inside a FoundCo app build that has Apple's native photo grid. */
export function isNativePhotoGridAvailable(): boolean {
  if (typeof window === "undefined") return false
  const headers = (window as unknown as { Capacitor?: { PluginHeaders?: { name: string }[] } }).Capacitor?.PluginHeaders
  return Array.isArray(headers) && headers.some(header => header.name === "FoundPhotoGrid")
}

let active = false
const rects = new Map<string, Rect>()

/** True while the native grid is on screen (the viewer then flies photos back into it). */
export function nativeGridActive() {
  return active
}

/** Where a photo's square is on screen, as last reported by the grid. */
export function nativeGridRect(id: string): DOMRect | null {
  const r = rects.get(id)
  if (!r || typeof window === "undefined") return null
  if (r.y + r.height <= 0 || r.y >= window.innerHeight) return null
  return new DOMRect(r.x, r.y, r.width, r.height)
}

export function rememberNativeGridRect(id: string, rect: Rect) {
  rects.set(id, rect)
}

/** Shows the grid; throws if the app's grid couldn't take the photos (the page then falls back). */
export async function showNativeGrid(frame: Rect, sections: NativeGridSection[], columns?: number) {
  active = true
  const { g } = await grid()
  const result = await g.show({ frame, sections, columns })
  const sent = sections.reduce((total, section) => total + section.items.length, 0)
  if (sent > 0 && typeof result?.items === "number" && result.items === 0) {
    throw new Error("The photo grid received no photos.")
  }
}

export async function hideNativeGrid() {
  active = false
  rects.clear()
  const { g } = await grid()
  await g.hide()
}

export async function setNativeGridInteractive(enabled: boolean) {
  const { g } = await grid()
  await g.setInteractive({ enabled })
}

/** Scrolls the photo into view behind the viewer and remembers where its square is. */
export async function revealInNativeGrid(id: string) {
  if (!active) return
  const { g } = await grid()
  const r = await g.reveal({ id })
  if (typeof r.x === "number" && typeof r.y === "number" && typeof r.width === "number" && typeof r.height === "number") {
    rects.set(id, { x: r.x, y: r.y, width: r.width, height: r.height })
  }
}

export async function setNativeGridHiddenPhoto(id: string | null) {
  if (!active) return
  const { g } = await grid()
  await g.setHidden({ id })
}

export async function onNativeGridTap(listener: (data: Rect & { id: string }) => void) {
  const { g } = await grid()
  return g.addListener("photoTapped", listener)
}

export async function onNativeGridLongPress(listener: (data: { id: string }) => void) {
  const { g } = await grid()
  return g.addListener("photoLongPressed", listener)
}

// ── Apple's full-screen photo (FoundPhotoViewer.swift), opened from the native grid ──

export async function openNativeViewer(items: NativeViewerItem[], index: number, actions: string[], menu: NativeViewerMenuEntry[]) {
  const { g } = await grid()
  await g.openViewer({ items, index, actions, menu })
}

export async function updateNativeViewer(items: NativeViewerItem[]) {
  const { g } = await grid()
  await g.updateViewer({ items })
}

export async function suspendNativeViewer(suspended: boolean) {
  const { g } = await grid()
  await g.suspendViewer({ suspended })
}

export async function closeNativeViewer() {
  const { g } = await grid()
  await g.closeViewer()
}

export async function onNativeViewerAction(listener: (data: { action: string; id: string }) => void) {
  const { g } = await grid()
  return g.addListener("viewerAction", listener)
}

export async function onNativeViewerClosed(listener: (data: { id: string }) => void) {
  const { g } = await grid()
  return g.addListener("viewerClosed", listener)
}
