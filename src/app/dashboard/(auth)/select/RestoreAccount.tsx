"use client"

import { useState } from "react"
import { restoreMyAccount } from "./restoreActions"
import { performSignOut } from "@/lib/auth/clientSignOut"

export default function RestoreAccount({ businesses, purgeOn }: { businesses: string[]; purgeOn: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function restore() {
    setBusy(true)
    setError("")
    const result = await restoreMyAccount()
    if (!result.ok) {
      setBusy(false)
      setError(result.error)
      return
    }
    window.location.href = "/select"
  }

  return (
    <div style={{ width: "100%", maxWidth: 440, margin: "0 auto" }}>
      <h1 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 300, color: "white", letterSpacing: "-0.02em" }}>
        Your account is set to be deleted.
      </h1>
      <p style={{ margin: "0 0 20px", fontSize: 15, lineHeight: 1.6, color: "rgba(255,255,255,0.6)" }}>
        {businesses.join(", ")} will be erased on {purgeOn}. Restore it to bring your site and everything in it back.
      </p>
      <p style={{ margin: "0 0 24px", fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,0.45)" }}>
        Your plan was canceled, so you&apos;ll restart it after restoring. If you used your own domain, reconnect it in Edit My Site.
      </p>
      {error && <p role="alert" style={{ margin: "0 0 16px", fontSize: 14, color: "#FF453A" }}>{error}</p>}
      <button
        type="button"
        onClick={restore}
        disabled={busy}
        style={{ width: "100%", padding: "16px 20px", borderRadius: 100, border: "none", backgroundColor: "#32D074", color: "#080A09", fontSize: 16, fontWeight: 800, cursor: "pointer", opacity: busy ? 0.5 : 1, fontFamily: "inherit" }}
      >
        {busy ? "Restoring…" : "Restore my account"}
      </button>
      <button
        type="button"
        onClick={async () => { await performSignOut(); window.location.href = "/login" }}
        style={{ width: "100%", marginTop: 12, padding: "14px 20px", background: "none", border: "none", color: "rgba(255,255,255,0.6)", fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}
      >
        Keep it deleted and sign out
      </button>
    </div>
  )
}
