"use client"

import { useState } from "react"
import { TYPE, TEXT_OPACITY, GREEN } from "@/lib/dashboard/typography"
import { restoreDeletedBusiness } from "../../(auth)/select/restoreActions"

export default function RecentlyDeleted({ items }: { items: { id: string; name: string; until: string }[] }) {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState("")
  if (!items.length) return null

  async function restore(id: string) {
    setBusyId(id)
    setError("")
    const result = await restoreDeletedBusiness(id)
    if (!result.ok) {
      setBusyId(null)
      setError(result.error)
      return
    }
    window.location.reload()
  }

  return (
    <section style={{ marginBottom: 24 }}>
      <p style={{ margin: "0 0 8px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
        Recently deleted
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map(item => (
          <div key={item.id} style={{
            borderRadius: 14, backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)",
            padding: "13px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
          }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, ...TYPE.subhead, color: "white" }}>{item.name}</p>
              <p style={{ margin: "2px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Erased on {item.until}</p>
            </div>
            <button
              type="button"
              onClick={() => restore(item.id)}
              disabled={busyId !== null}
              style={{ flexShrink: 0, padding: "8px 14px", borderRadius: 100, border: "none", backgroundColor: GREEN, color: "#080A09", fontSize: 14, fontWeight: 700, cursor: "pointer", opacity: busyId && busyId !== item.id ? 0.5 : 1, fontFamily: "inherit" }}
            >
              {busyId === item.id ? "Restoring…" : "Restore"}
            </button>
          </div>
        ))}
      </div>
      {error && <p role="alert" style={{ margin: "8px 0 0", ...TYPE.footnote, color: "#FF453A" }}>{error}</p>}
    </section>
  )
}
