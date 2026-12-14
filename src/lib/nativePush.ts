// New-lead push notifications in the FoundCo iPhone app (FoundPushPlugin.swift).
// Does nothing on the website, the PWA, or app builds without the plugin.

type PushPlugin = {
  status(): Promise<{ permission: "granted" | "denied" | "prompt" }>
  register(): Promise<{ token: string }>
  takeOpenedPath(): Promise<{ path?: string }>
  addListener(event: "opened", handler: (data: { path?: string }) => void): Promise<{ remove: () => void }>
}

// The plugin proxy answers to "then": never return it from an async function.
let box: { plugin: PushPlugin } | null = null

export function pushAvailable(): boolean {
  if (typeof window === "undefined") return false
  const headers = (window as unknown as { Capacitor?: { PluginHeaders?: { name: string }[] } }).Capacitor?.PluginHeaders
  return Array.isArray(headers) && headers.some(header => header.name === "FoundPush")
}

async function load(): Promise<{ plugin: PushPlugin } | null> {
  if (!pushAvailable()) return null
  if (box) return box
  try {
    const { registerPlugin } = await import("@capacitor/core")
    box = { plugin: registerPlugin<PushPlugin>("FoundPush") }
    return box
  } catch {
    return null
  }
}

export type PushPermission = "granted" | "denied" | "prompt"

export async function pushPermission(): Promise<PushPermission | null> {
  const loaded = await load()
  if (!loaded) return null
  try {
    return (await loaded.plugin.status()).permission
  } catch {
    return null
  }
}

/** Ask (if needed), get this iPhone's token and save it for the signed-in owner. */
export async function turnOnPushAlerts(): Promise<{ ok: boolean; denied?: boolean }> {
  const loaded = await load()
  if (!loaded) return { ok: false }
  try {
    const { token } = await loaded.plugin.register()
    const res = await fetch("/api/push/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
    return { ok: res.ok }
  } catch (error) {
    const code = (error as { code?: string })?.code
    return { ok: false, denied: code === "DENIED" }
  }
}

/** Calls `open(path)` when the owner taps an alert (also one that opened the app). */
export async function listenForOpenedAlerts(open: (path: string) => void): Promise<() => void> {
  const loaded = await load()
  if (!loaded) return () => {}
  let remove = () => {}
  try {
    const handle = await loaded.plugin.addListener("opened", data => {
      if (data.path) open(data.path)
    })
    remove = () => handle.remove()
    const pending = await loaded.plugin.takeOpenedPath()
    if (pending.path) open(pending.path)
  } catch {
    // ignore: older app build
  }
  return remove
}
