// Light vibration taps inside the FoundCo iPhone app (Capacitor Haptics plugin,
// added in the app build after Dec 12). Does nothing on the website, the PWA,
// or older app builds that don't include the plugin.

type HapticsPlugin = {
  impact(options: { style: "LIGHT" | "MEDIUM" | "HEAVY" }): Promise<void>
  selectionStart(): Promise<void>
  selectionChanged(): Promise<void>
  selectionEnd(): Promise<void>
}

// Same rule as the native camera: the plugin is a proxy that answers to "then",
// so never return it from an async function or resolve a promise with it.
let plugin: HapticsPlugin | null = null
let loading = false

function available(): boolean {
  if (typeof window === "undefined") return false
  const headers = (window as unknown as { Capacitor?: { PluginHeaders?: { name: string }[] } }).Capacitor?.PluginHeaders
  return Array.isArray(headers) && headers.some(header => header.name === "Haptics")
}

function withPlugin(run: (h: HapticsPlugin) => Promise<void>) {
  if (!available()) return
  if (plugin) {
    run(plugin).catch(() => {})
    return
  }
  if (loading) return
  loading = true
  import("@capacitor/core")
    .then(({ registerPlugin }) => {
      plugin = registerPlugin<HapticsPlugin>("Haptics")
      run(plugin).catch(() => {})
    })
    .catch(() => {})
    .finally(() => { loading = false })
}

/** A light tap: picking something up, adding or removing. */
export function tapLight() {
  withPlugin(h => h.impact({ style: "LIGHT" }))
}

/** A firmer tap: dropping something into place. */
export function tapMedium() {
  withPlugin(h => h.impact({ style: "MEDIUM" }))
}

/** The small "tick" iPhone gives as a dragged item passes each spot. */
export function tickSelection() {
  withPlugin(h => h.selectionChanged())
}
