// True when the dashboard is running inside the FoundCo iPhone app (Capacitor).
// The app appends "FoundCoApp/<version>" to its user agent; see mobile/capacitor.config.json.
export function isFoundNativeApp(): boolean {
  if (typeof navigator === "undefined") return false
  return /\bFoundCoApp\//.test(navigator.userAgent)
}
