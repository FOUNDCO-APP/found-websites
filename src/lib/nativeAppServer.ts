import { headers } from "next/headers"

// Server-side twin of isFoundNativeApp(): true when the request comes from the
// FoundCo iPhone app (it appends "FoundCoApp/<version>" to its user agent).
export async function isFoundNativeAppRequest(): Promise<boolean> {
  const ua = (await headers()).get("user-agent") ?? ""
  return /\bFoundCoApp\//.test(ua)
}
