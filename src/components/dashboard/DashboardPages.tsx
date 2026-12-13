"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { GREEN } from "@/lib/dashboard/typography"
import { DASHBOARD_TOOL_GROUP_LABELS, DASHBOARD_TOOL_GROUP_ORDER, type DashboardTool, type DashboardToolGroup } from "@/lib/dashboard/toolPolicy"
import { DashboardToolIcon } from "@/components/dashboard/DashboardToolIcon"
import { useDockTabs } from "@/components/dashboard/useDockTabs"

type PageDef = DashboardTool

// One line under a row only when the name alone doesn't say what's inside
// (approved Dec 12, option C). Keyed by tool id, so it covers every industry:
// every other page shows its name only.
const MORE_HINTS: Partial<Record<string, string>> = {
  // Only Contacts keeps a line (Shawn, Dec 12): the other names say enough,
  // and shorter rows keep Organize Dock on screen on smaller iPhones.
  contacts: "Vendors, staff, and suppliers",
}

// More page, full width like iPhone Mail (approved Dec 12 mockup): bold
// section titles, edge-to-edge rows, one soft-white icon color. Organize Dock
// opens from "Edit Dock" in the top bar, like iOS's own More tab (approved Dec 12),
// so it is always one tap away on every phone size.
const ICON_COLOR = "rgba(255,255,255,0.8)"
const DIVIDER = "1px solid rgba(255,255,255,0.08)"

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}

function Row({ href, icon, label, hint, last, prefetch }: { href: string; icon: React.ReactNode; label: string; hint?: string; last: boolean; prefetch?: boolean }) {
  return (
    <Link href={href} prefetch={prefetch} style={{ textDecoration: "none", color: "white", display: "flex", alignItems: "center", gap: 14, paddingLeft: 20, minHeight: hint ? 62 : 52 }}>
      <span style={{ width: 24, height: 24, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</span>
      <span style={{ flex: 1, minWidth: 0, alignSelf: "stretch", display: "flex", alignItems: "center", gap: 12, paddingRight: 20, borderBottom: last ? "none" : DIVIDER }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 17, fontWeight: 500, letterSpacing: "-0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
          {hint && (
            <span style={{ display: "block", marginTop: 2, fontSize: 13, color: "rgba(255,255,255,0.5)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hint}</span>
          )}
        </span>
        <Chevron />
      </span>
    </Link>
  )
}

export default function DashboardPages(props: {
  companyName: string | null
  industry: string | null
  subIndustry?: string | null
  activeAddons: string[]
  plan?: string | null
  primaryIntent?: string | null
  formIntent?: string | null
}) {
  const pathname = usePathname()
  const prefix = pathname.startsWith("/dashboard") ? "/dashboard" : ""
  const { allPages, tabIds } = useDockTabs(props)

  // A page lives in one place (approved Dec 12): if it's in this business's
  // dock, it is not repeated here. tabIds follows the dock, including changes
  // made in Organize Dock, so this list updates by itself.
  const viewablePages = allPages.filter(p => p.id !== "home" && p.id !== "more" && !tabIds.includes(p.id))
  const groups = DASHBOARD_TOOL_GROUP_ORDER
    .map((group) => ({ group, pages: viewablePages.filter((page) => page.group === group) }))
    .filter((entry) => entry.pages.length > 0)

  return (
    <section style={{ margin: "0 -20px 20px" }}>
      {groups.map(({ group, pages }: { group: DashboardToolGroup; pages: PageDef[] }, groupIndex) => (
        <div key={group}>
          <h2 style={{ margin: groupIndex === 0 ? "8px 0 4px" : "22px 0 4px", padding: "0 20px", fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", color: "white" }}>
            {DASHBOARD_TOOL_GROUP_LABELS[group]}
          </h2>
          {pages.map((page, i) => (
            <Row
              key={page.id}
              href={`${prefix}${page.path}`}
              prefetch={page.id === "site" ? true : undefined}
              icon={<DashboardToolIcon tool={page} active={false} color={ICON_COLOR} weight={1.8} size={22} />}
              label={page.label}
              hint={MORE_HINTS[page.id]}
              last={i === pages.length - 1}
            />
          ))}
        </div>
      ))}
    </section>
  )
}

/** "Edit Dock" in the More top bar: opens Organize Dock (iOS More-tab pattern). */
export function EditDockButton() {
  const pathname = usePathname()
  const prefix = pathname.startsWith("/dashboard") ? "/dashboard" : ""
  return (
    <Link
      href={`${prefix}/more/dock`}
      prefetch={true}
      style={{ minWidth: 44, height: 44, display: "flex", alignItems: "center", padding: "0 8px", color: GREEN, fontSize: 17, fontWeight: 600, textDecoration: "none", whiteSpace: "nowrap" }}
    >
      Edit Dock
    </Link>
  )
}
