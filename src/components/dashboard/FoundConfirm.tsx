"use client"

// FoundCo's own small confirmation pop-up. Used instead of the browser/iPhone
// system dialog (window.confirm), so quick yes/no questions stay on brand.
// Tasks get full-screen pages; only short confirmations use this.

import { useCallback, useEffect, useRef, useState } from "react"
import { TYPE, TEXT_OPACITY, GREEN as SIGNAL_GREEN, BLACK as FOUND_BLACK } from "@/lib/dashboard/typography"

type ConfirmOptions = {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void }

export function useFoundConfirm() {
  const [pending, setPending] = useState<Pending | null>(null)

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>(resolve => {
      setPending({ ...options, resolve })
    })
  }, [])

  const close = useCallback((ok: boolean) => {
    setPending(prev => {
      prev?.resolve(ok)
      return null
    })
  }, [])

  const element = pending ? <FoundConfirmDialog {...pending} onClose={close} /> : null
  return { confirm, confirmElement: element }
}

function FoundConfirmDialog({ title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", destructive, onClose }: ConfirmOptions & { onClose: (ok: boolean) => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(false) }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <>
      <div onClick={() => onClose(false)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.72)", zIndex: 150, backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }} />
      <div role="alertdialog" aria-modal="true" aria-label={title} style={{ position: "fixed", left: 20, right: 20, top: "50%", transform: "translateY(-50%)", maxWidth: 420, margin: "0 auto", zIndex: 151, borderRadius: 24, backgroundColor: "#161616", border: "1px solid rgba(255,255,255,0.1)", padding: "26px 22px", boxShadow: "0 24px 70px rgba(0,0,0,0.5)" }}>
        <p style={{ margin: "0 0 8px", ...TYPE.headline, color: "white", lineHeight: 1.3 }}>{title}</p>
        {message && (
          <p style={{ margin: "0 0 22px", ...TYPE.subhead, fontWeight: 400, lineHeight: 1.5, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>{message}</p>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: message ? 0 : 18 }}>
          <button onClick={() => onClose(true)} style={{
            padding: "15px 0", borderRadius: 14, border: "none", cursor: "pointer", ...TYPE.subhead, fontWeight: 800,
            backgroundColor: destructive ? "rgba(255,70,70,0.16)" : SIGNAL_GREEN,
            color: destructive ? "#FF6B6B" : FOUND_BLACK,
          }}>
            {confirmLabel}
          </button>
          <button ref={cancelRef} onClick={() => onClose(false)} style={{ padding: "15px 0", borderRadius: 14, border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "transparent", color: "rgba(255,255,255,0.75)", cursor: "pointer", ...TYPE.subhead, fontWeight: 700 }}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </>
  )
}
