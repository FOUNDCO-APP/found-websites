"use client"

// Remembers the dashboard tabs' data for this browser tab only, so opening a
// tab again (or for the first time, after it was pre-loaded) shows its content
// at once while a fresh copy loads quietly in the background.
//
// Memory only: nothing is written to the device. Every entry belongs to one
// account, business and role ("scope"); when the scope changes, all of it is
// dropped. Switching business reloads the page; signing out clears it.

type Entry = { value: unknown; at: number }

const entries = new Map<string, Entry>()
const inflight = new Map<string, Promise<unknown>>()
let scope: string | null = null
let generation = 0

const MAX_AGE_MS = 10 * 60 * 1000

function onClient() {
  return typeof window !== "undefined"
}

/** Ties the cache to one account and business. A different scope empties it. */
export function setTabCacheScope(next: string | null) {
  if (!onClient()) return
  if (next === scope) return
  scope = next
  generation++
  entries.clear()
  inflight.clear()
}

export function clearTabCache() {
  if (!onClient()) return
  generation++
  entries.clear()
  inflight.clear()
}

/** The remembered value, or undefined when there is none (always undefined on the server). */
export function readTabCache<T>(key: string): T | undefined {
  if (!onClient() || scope === null) return undefined
  const entry = entries.get(key)
  if (!entry) return undefined
  if (Date.now() - entry.at > MAX_AGE_MS) {
    entries.delete(key)
    return undefined
  }
  return entry.value as T
}

/** Drops one remembered value, e.g. after a change made elsewhere. */
export function forgetTabCache(key: string) {
  if (!onClient()) return
  entries.delete(key)
}

export function writeTabCache(key: string, value: unknown) {
  if (!onClient() || scope === null) return
  entries.set(key, { value, at: Date.now() })
}

/**
 * Runs a loader once at a time per key and remembers its result. A result that
 * arrives after the scope changed is thrown away, so one business's data can
 * never be remembered under another.
 */
export function loadTabData<T>(key: string, loader: () => Promise<T>): Promise<T> {
  if (!onClient()) return loader()
  const running = inflight.get(key) as Promise<T> | undefined
  if (running) return running
  const startedIn = generation
  const startedAt = Date.now()
  const promise = loader()
    .then(value => {
      // Don't let an older copy replace a change saved on a page meanwhile.
      const current = entries.get(key)
      if (startedIn === generation && (!current || current.at <= startedAt)) writeTabCache(key, value)
      return value
    })
    .finally(() => {
      if (inflight.get(key) === promise) inflight.delete(key)
    })
  inflight.set(key, promise)
  return promise
}

/** GET a dashboard JSON endpoint through the cache. Failed responses are not remembered. */
export function loadTabJson<T = Record<string, unknown>>(url: string): Promise<T> {
  return loadTabData<T>(url, async () => {
    const res = await fetch(url, { cache: "no-store" })
    if (!res.ok) throw new Error(`${url} ${res.status}`)
    return (await res.json()) as T
  })
}

/** Warms several endpoints in the background; failures are ignored. */
export function prefetchTabJson(urls: string[]) {
  if (!onClient() || scope === null) return
  for (const url of urls) {
    if (readTabCache(url) !== undefined) continue
    loadTabJson(url).catch(() => {})
  }
}
