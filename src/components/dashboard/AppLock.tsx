"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { biometricKind, biometricPluginPresent, verifyOwner, type BiometricKind } from "@/lib/nativeBiometric"
import { appLockEnabled, clearUnlocked, isUnlocked, markUnlocked, RELOCK_AFTER_MS } from "@/lib/nativeAppLock"
import { performSignOut } from "@/lib/auth/clientSignOut"
import FoundWordmark from "@/components/FoundWordmark"

// Face ID lock for the FoundCo iPhone app (approved Dec 16, mockup
// https://claude.ai/artifact/9GoS16CrsCkqrjNtyb1Gmg). Locks on every fresh
// open and after 5 minutes in the background. While the app is in the
// background a black cover hides customer info from the app switcher.
// The website and the PWA never render anything here.

const GREEN = "#32D074"
const BLACK = "#080A09"

// The app's opening screen fades out (0.45 s) when the page finishes loading.
function afterPageLoaded(): Promise<void> {
  return new Promise((resolve) => {
    const settle = () => window.setTimeout(resolve, 600)
    if (document.readyState === "complete") settle()
    else window.addEventListener("load", settle, { once: true })
  })
}

function removeBootCover() {
  document.getElementById("found-lock-cover")?.remove()
}

export default function AppLock() {
  const [locked, setLocked] = useState(false)
  const [hiddenCover, setHiddenCover] = useState(false)
  const [kind, setKind] = useState<BiometricKind>("Face ID")
  const [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const active = useRef(false)
  const busyRef = useRef(false)
  const hiddenAt = useRef<number | null>(null)

  const unlock = useCallback(async () => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    const ok = await verifyOwner("Unlock FoundCo")
    busyRef.current = false
    setBusy(false)
    if (ok) {
      markUnlocked()
      setLocked(false)
    }
  }, [])

  useEffect(() => {
    ;(window as unknown as { __foundLockReady?: boolean }).__foundLockReady = true
    if (!biometricPluginPresent() || !appLockEnabled()) { removeBootCover(); return }
    let cancelled = false
    void (async () => {
      const found = await biometricKind()
      if (cancelled) return
      if (!found) { removeBootCover(); return } // no Face ID / Touch ID set up on this iPhone
      setKind(found)
      active.current = true
      if (isUnlocked()) { removeBootCover(); return }
      setLocked(true)
      removeBootCover()
      // Start Face ID only after the page has finished loading and the app's
      // opening screen has faded. Asking while the page was still loading kept
      // the opening screen up for its full 8-second safety limit (Dec 16).
      await afterPageLoaded()
      if (cancelled) return
      void unlock()
    })()
    return () => { cancelled = true }
  }, [unlock])

  useEffect(() => {
    function onVisibility() {
      if (!active.current || !appLockEnabled()) return
      if (document.visibilityState === "hidden") {
        if (busyRef.current) return // the Face ID sheet itself
        hiddenAt.current = Date.now()
        setHiddenCover(true)
        return
      }
      const away = hiddenAt.current ? Date.now() - hiddenAt.current : 0
      hiddenAt.current = null
      setHiddenCover(false)
      if (away >= RELOCK_AFTER_MS) {
        clearUnlocked()
        setLocked(true)
        void unlock()
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [unlock])

  async function signInWithPassword() {
    setLeaving(true)
    clearUnlocked()
    try { await performSignOut() } catch {}
    window.location.href = "/login?password=1"
  }

  if (!locked && !hiddenCover) return null

  if (!locked) {
    return <div aria-hidden style={{ position: "fixed", inset: 0, backgroundColor: BLACK, zIndex: 2147483000 }} />
  }

  return (
    <div
      role="dialog" aria-modal="true" aria-label="FoundCo is locked"
      style={{
        position: "fixed", inset: 0, zIndex: 2147483000, backgroundColor: BLACK, color: "white",
        fontFamily: "var(--font-inter, Inter, system-ui, sans-serif)", display: "flex", flexDirection: "column",
        alignItems: "center", boxSizing: "border-box",
        padding: "env(safe-area-inset-top, 0px) 28px calc(env(safe-area-inset-bottom, 0px) + 32px)",
        overflow: "hidden",
      }}
    >
      <div aria-hidden style={{ position: "absolute", left: "50%", top: "26%", width: 420, height: 420, marginLeft: -210, borderRadius: "50%", background: "radial-gradient(circle, rgba(50,208,116,0.14) 0%, rgba(50,208,116,0) 65%)", pointerEvents: "none" }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative", width: "100%" }}>
        <FoundWordmark height={30} color="white" />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, marginTop: 68 }}>
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {kind === "Touch ID"
              ? <><path d="M32 30v10" /><path d="M22 26a10 10 0 0 1 20 0v8" /><path d="M18 32v4a16 16 0 0 0 2.5 8.5" /><path d="M32 14a14 14 0 0 0-13.5 10.5" /><path d="M41 46a22 22 0 0 0 1-6" /></>
              : <><path d="M6 20V12a6 6 0 0 1 6-6h8" /><path d="M44 6h8a6 6 0 0 1 6 6v8" /><path d="M58 44v8a6 6 0 0 1-6 6h-8" /><path d="M20 58h-8a6 6 0 0 1-6-6v-8" /><path d="M22 24v5" /><path d="M42 24v5" /><path d="M32 24v12h-3" /><path d="M23 42c5 5 13 5 18 0" /></>}
          </svg>
          <p style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>FoundCo is locked</p>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: "rgba(255,255,255,0.62)", textAlign: "center", maxWidth: 260 }}>
            Your customers&apos; info stays private. {kind === "Touch ID" ? "Use your fingerprint to open." : "Look at your iPhone to open."}
          </p>
        </div>
      </div>
      <div style={{ width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 14, position: "relative" }}>
        <button
          type="button" onClick={() => void unlock()} disabled={busy || leaving}
          style={{ width: "100%", height: 54, border: "none", borderRadius: 16, backgroundColor: GREEN, color: BLACK, fontFamily: "inherit", fontSize: 17, fontWeight: 700, opacity: busy || leaving ? 0.7 : 1, cursor: "pointer" }}
        >
          Unlock with {kind}
        </button>
        <button
          type="button" onClick={() => void signInWithPassword()} disabled={leaving}
          style={{ width: "100%", height: 48, border: "none", backgroundColor: "transparent", color: "rgba(255,255,255,0.72)", fontFamily: "inherit", fontSize: 15, fontWeight: 500, cursor: "pointer" }}
        >
          {leaving ? "Signing out…" : "Sign in with password instead"}
        </button>
      </div>
    </div>
  )
}
