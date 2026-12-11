"use client"

import { useEffect, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"

// The dock pre-loads Home so it opens instantly, which means a visit can show
// a copy from a few minutes ago. When Home is opened by tapping (not when the
// app first loads, which is already fresh) and its copy is more than a few
// seconds old, quietly fetch a new one. The page stays on screen while it
// updates, so there is no spinner.
const subscribe = () => () => {}
const FRESH_FOR_MS = 30_000

export default function RefreshOnRevisit({ renderedAt }: { renderedAt: number }) {
  const router = useRouter()
  // True only while this page is being hydrated from a full page load.
  const fromFullLoad = useSyncExternalStore(subscribe, () => false, () => true)
  useEffect(() => {
    if (!fromFullLoad && Date.now() - renderedAt > FRESH_FOR_MS) router.refresh()
    // Only on the first render of this visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
