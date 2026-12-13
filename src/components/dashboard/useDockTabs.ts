"use client"

import { useEffect, useMemo, useState } from "react"
import { getAvailableDashboardTools, getDashboardToolStorageKey, getDefaultDashboardToolIds, type DashboardTool } from "@/lib/dashboard/toolPolicy"

export type DockTabsInput = {
  companyName: string | null
  industry: string | null
  subIndustry?: string | null
  activeAddons: string[]
  plan?: string | null
  primaryIntent?: string | null
  formIntent?: string | null
}

// The owner's bottom dock: Home first, up to three chosen pages, More last.
// Shared by the More page (which hides dock pages) and Organize Dock.
export function useDockTabs({ companyName, industry, subIndustry = null, activeAddons, plan = null, primaryIntent = null, formIntent = null }: DockTabsInput) {
  const addonKey = activeAddons.join("|")
  const storageKey = getDashboardToolStorageKey(companyName, industry, activeAddons, subIndustry)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allPages: DashboardTool[] = useMemo(() => getAvailableDashboardTools({ industry, subIndustry, activeAddons, plan, primaryIntent, formIntent }), [industry, subIndustry, addonKey, plan, primaryIntent, formIntent])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const defaultIds = useMemo(() => getDefaultDashboardToolIds({ industry, subIndustry, activeAddons, plan, primaryIntent, formIntent }), [industry, subIndustry, addonKey, plan, primaryIntent, formIntent])

  const [tabIds, setTabIds] = useState<string[]>(defaultIds)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey)
      if (!saved) { setTabIds(defaultIds); return }
      const ids = JSON.parse(saved) as string[]
      const allowed = new Set(allPages.map(p => p.id))
      const ordered = ids.filter(id => allowed.has(id))
      // HOME always first, MORE always last; keep the saved order of the rest.
      const middle = ordered.filter(id => id !== "home" && id !== "more").slice(0, 3)
      setTabIds(["home", ...middle, "more"])
    } catch {
      setTabIds(defaultIds)
    }
  }, [storageKey, allPages, defaultIds])

  function saveMiddle(middleIds: string[]) {
    const next = ["home", ...middleIds.filter(id => id !== "home" && id !== "more").slice(0, 3), "more"]
    setTabIds(next)
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event("found:dashboard-tabs-updated"))
  }

  const middleIds = tabIds.filter(id => id !== "home" && id !== "more")
  return { allPages, tabIds, middleIds, saveMiddle }
}
