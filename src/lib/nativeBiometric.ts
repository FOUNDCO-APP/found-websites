// Face ID / Touch ID sign-in inside the FoundCo iPhone app.
// Uses the NativeBiometric plugin already bundled in the app since Dec 11:
// the email and password are saved in the iPhone Keychain, locked so only
// Face ID or Touch ID can read them back. Does nothing on the website, the
// PWA, or an app build without the plugin.

type BiometricPlugin = {
  isAvailable(options?: { useFallback: boolean }): Promise<{ isAvailable: boolean; biometryType: number }>
  isCredentialsSaved(options: { server: string }): Promise<{ isSaved: boolean }>
  setCredentials(options: { username: string; password: string; server: string; accessControl?: number }): Promise<void>
  getSecureCredentials(options: { server: string; reason?: string; title?: string }): Promise<{ username: string; password: string }>
  deleteCredentials(options: { server: string }): Promise<void>
  verifyIdentity(options?: { reason?: string; title?: string; useFallback?: boolean }): Promise<void>
}

const SERVER = "my.foundco.app"
const BIOMETRY_ANY = 2 // keeps working if the owner adds a new face or finger
const DECLINED_KEY = "found_biometric_declined"

// The plugin is a proxy that answers to "then": keep it in a box, never
// return it from an async function or resolve a promise with it.
let box: { plugin: BiometricPlugin } | null = null

function present(): boolean {
  if (typeof window === "undefined") return false
  const headers = (window as unknown as { Capacitor?: { PluginHeaders?: { name: string }[] } }).Capacitor?.PluginHeaders
  return Array.isArray(headers) && headers.some(header => header.name === "NativeBiometric")
}

async function load(): Promise<{ plugin: BiometricPlugin } | null> {
  if (!present()) return null
  if (box) return box
  const { registerPlugin } = await import("@capacitor/core")
  box = { plugin: registerPlugin<BiometricPlugin>("NativeBiometric") }
  return box
}

export type BiometricKind = "Face ID" | "Touch ID"

/** "Face ID" or "Touch ID" when the iPhone can use it, otherwise null. */
export async function biometricKind(): Promise<BiometricKind | null> {
  try {
    const b = await load()
    if (!b) return null
    const result = await b.plugin.isAvailable({ useFallback: false })
    if (!result.isAvailable) return null
    return result.biometryType === 1 ? "Touch ID" : "Face ID"
  } catch {
    return null
  }
}

export async function hasSavedLogin(): Promise<boolean> {
  try {
    const b = await load()
    if (!b) return false
    return (await b.plugin.isCredentialsSaved({ server: SERVER })).isSaved
  } catch {
    return false
  }
}

/** Shows the Face ID / Touch ID check, then returns the saved login. Null if cancelled or missing. */
export async function readSavedLogin(): Promise<{ email: string; password: string } | null> {
  try {
    const b = await load()
    if (!b) return null
    const saved = await b.plugin.getSecureCredentials({ server: SERVER, reason: "Sign in to FoundCo", title: "Sign in to FoundCo" })
    if (!saved?.username || !saved?.password) return null
    return { email: saved.username, password: saved.password }
  } catch {
    return null
  }
}

/** Face ID / Touch ID check only (falls back to the iPhone passcode). True when it passed. */
export async function verifyOwner(reason: string): Promise<boolean> {
  try {
    const b = await load()
    if (!b) return false
    await b.plugin.verifyIdentity({ reason, title: reason, useFallback: true })
    return true
  } catch {
    return false
  }
}

/** True when the NativeBiometric plugin is in this app build (sync, no import). */
export function biometricPluginPresent(): boolean {
  return present()
}

export async function saveLogin(email: string, password: string): Promise<boolean> {
  try {
    const b = await load()
    if (!b) return false
    await b.plugin.setCredentials({ username: email, password, server: SERVER, accessControl: BIOMETRY_ANY })
    clearDeclined()
    return true
  } catch {
    return false
  }
}

export async function forgetSavedLogin(): Promise<void> {
  try {
    const b = await load()
    if (b) await b.plugin.deleteCredentials({ server: SERVER })
  } catch {}
}

/** The owner said "Not now" for this email: don't ask again on every sign-in. */
export function declinedFor(email: string): boolean {
  try { return localStorage.getItem(DECLINED_KEY) === email.trim().toLowerCase() } catch { return false }
}

export function rememberDeclined(email: string) {
  try { localStorage.setItem(DECLINED_KEY, email.trim().toLowerCase()) } catch {}
}

function clearDeclined() {
  try { localStorage.removeItem(DECLINED_KEY) } catch {}
}
