"use client"

import { useEffect } from "react"
import { prefetchTabJson, setTabCacheScope } from "@/lib/dashboard/tabDataCache"

// Ties the remembered tab data to this account and business, then quietly
// pre-loads the data behind the main tabs once the current page has settled,
// so the first tap on each tab can open without a spinner.
export default function TabDataWarmup({ scope, urls }: { scope: string; urls: string[] }) {
  // Set during render so pages rendered in this same pass already read the
  // right scope. Idempotent: a repeated scope is a no-op.
  setTabCacheScope(scope)

  const urlKey = urls.join("|")
  useEffect(() => {
    setTabCacheScope(scope)
    const list = urlKey ? urlKey.split("|") : []
    if (!list.length) return
    const start = () => prefetchTabJson(list)
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(start, { timeout: 2500 })
      return () => w.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(start, 800)
    return () => window.clearTimeout(t)
  }, [scope, urlKey])

  return null
}
