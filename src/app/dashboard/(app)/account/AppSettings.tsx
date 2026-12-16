"use client"

import { useEffect, useState } from "react"
import { biometricKind, forgetSavedLogin, hasSavedLogin, rememberDeclined, saveLogin, type BiometricKind } from "@/lib/nativeBiometric"
import { pushAvailable, pushPermission, turnOffPushAlerts, turnOnPushAlerts, pushTurnedOff, type PushPermission } from "@/lib/nativePush"
import { appLockEnabled, setAppLockEnabled, markUnlocked } from "@/lib/nativeAppLock"
import { TYPE, TEXT_OPACITY, GREEN } from "@/lib/dashboard/typography"

// "App settings" on the Account page (approved Dec 15). Only inside the
// FoundCo iPhone app: the website and the PWA render nothing here.
// - Require Face ID to open (Dec 16): on by default; see AppLock.
// - Face ID sign-in: off forgets the saved login on this iPhone; on asks for
//   the password once (checked with the server), then saves it in the Keychain.
// - New lead alerts: on asks the iPhone; off stops alerts on this iPhone.
//   If the iPhone already said no, explain where to turn it on.

const groupStyle: React.CSSProperties = {
  borderRadius: 16, backgroundColor: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.06)", overflow: "hidden",
}

function Switch({ on, label, disabled, onChange }: { on: boolean; label: string; disabled?: boolean; onChange: () => void }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled}
      onClick={onChange}
      style={{
        width: 51, height: 31, borderRadius: 16, border: "none", padding: 0, flexShrink: 0, position: "relative",
        backgroundColor: on ? GREEN : "rgba(120,120,128,0.36)", cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1, transition: "background-color 0.2s",
      }}
    >
      <span style={{
        position: "absolute", top: 2, left: on ? 22 : 2, width: 27, height: 27, borderRadius: "50%",
        backgroundColor: "white", boxShadow: "0 2px 4px rgba(0,0,0,0.25)", transition: "left 0.2s",
      }} />
    </button>
  )
}

function IconTile({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, backgroundColor: "rgba(50,208,116,0.14)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
    </div>
  )
}

function Row({ icon, title, sub, control }: { icon: React.ReactNode; title: string; sub: string; control: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", minHeight: 64, boxSizing: "border-box" }}>
      <IconTile>{icon}</IconTile>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, ...TYPE.subhead, fontWeight: 600, color: "white" }}>{title}</p>
        <p style={{ margin: "2px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>{sub}</p>
      </div>
      {control}
    </div>
  )
}

export default function AppSettings({ email }: { email: string }) {
  const [ready, setReady] = useState(false)
  const [bio, setBio] = useState<BiometricKind | null>(null)
  const [bioOn, setBioOn] = useState(false)
  const [lockOn, setLockOn] = useState(true)
  const [askPassword, setAskPassword] = useState(false)
  const [password, setPassword] = useState("")
  const [bioBusy, setBioBusy] = useState(false)
  const [bioError, setBioError] = useState("")
  const [hasPush, setHasPush] = useState(false)
  const [permission, setPermission] = useState<PushPermission | null>(null)
  const [pushOn, setPushOn] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [pushError, setPushError] = useState("")

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const [kind, saved, perm] = await Promise.all([biometricKind(), hasSavedLogin(), pushPermission()])
      if (cancelled) return
      setBio(kind)
      setBioOn(saved)
      setLockOn(appLockEnabled())
      setHasPush(pushAvailable() && perm !== null)
      setPermission(perm)
      setPushOn(perm === "granted" && !pushTurnedOff())
      setReady(true)
    })()
    return () => { cancelled = true }
  }, [])

  if (!ready || (!bio && !hasPush)) return null

  async function toggleBio() {
    setBioError("")
    if (bioOn) {
      setBioBusy(true)
      await forgetSavedLogin()
      rememberDeclined(email)
      setBioOn(false)
      setBioBusy(false)
      return
    }
    setAskPassword(true)
  }

  async function confirmPassword(e: React.FormEvent) {
    e.preventDefault()
    if (!password) return
    setBioBusy(true)
    setBioError("")
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        setBioError(res.status === 429 ? "Too many tries. Wait a few minutes." : "That password didn't work.")
        return
      }
      if (await saveLogin(email, password)) {
        setBioOn(true)
        setAskPassword(false)
        setPassword("")
      } else {
        setBioError(`Couldn't turn on ${bio ?? "Face ID"}. Try again.`)
      }
    } catch {
      setBioError("No connection. Try again with signal.")
    } finally {
      setBioBusy(false)
    }
  }

  async function togglePush() {
    setPushError("")
    setPushBusy(true)
    if (pushOn) {
      await turnOffPushAlerts()
      setPushOn(false)
    } else {
      const result = await turnOnPushAlerts()
      if (result.ok) {
        setPushOn(true)
        setPermission("granted")
      } else if (result.denied) {
        setPermission("denied")
      } else {
        setPushError("Couldn't turn on alerts. Try again with signal.")
      }
    }
    setPushBusy(false)
  }

  const blocked = permission === "denied"
  const bioName = bio ?? "Face ID"

  return (
    <section>
      <h2 style={{ margin: "0 0 10px 4px", fontSize: 22, fontWeight: 800, color: "white", letterSpacing: "-0.01em" }}>App settings</h2>
      <div style={groupStyle}>
        {bio && (
          <>
            <Row
              icon={<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>}
              title={`Require ${bio} to open`}
              sub={lockOn ? "Locks FoundCo when you open it, and after 5 minutes away" : "Off. Anyone holding this iPhone can open FoundCo"}
              control={<Switch on={lockOn} label={`Require ${bio} to open`} onChange={() => {
                const next = !lockOn
                setAppLockEnabled(next)
                if (next) markUnlocked() // you're already in: lock starts next time
                setLockOn(next)
              }} />}
            />
            <div style={{ height: 1, backgroundColor: "rgba(255,255,255,0.06)", marginLeft: 66 }} />
            <Row
              icon={bio === "Touch ID"
                ? <><path d="M12 11v3" /><path d="M8.5 8.5a5 5 0 0 1 8.5 3.5v2" /><path d="M7 12v1.5a8 8 0 0 0 1.2 4.2" /><path d="M12 6a6.5 6.5 0 0 0-6.4 5.4" /><path d="M15.5 17.5a11 11 0 0 0 .5-3.5" /></>
                : <><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><path d="M9 9v1M15 9v1M12 9v4h-1M9.5 15.5a3.5 3.5 0 0 0 5 0" /></>}
              title={`${bioName} sign-in`}
              sub={bioOn
                ? `Open FoundCo with your ${bio === "Touch ID" ? "fingerprint" : "face"}`
                : "Off. Turn on to skip typing your password"}
              control={<Switch on={bioOn || askPassword} label={`${bioName} sign-in`} disabled={bioBusy} onChange={() => {
                if (askPassword) { setAskPassword(false); setPassword(""); setBioError("") } else void toggleBio()
              }} />}
            />
            {askPassword && (
              <form onSubmit={confirmPassword} style={{ padding: "0 16px 16px 66px", display: "flex", flexDirection: "column", gap: 8 }}>
                <label htmlFor="appsettings-password" style={{ ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
                  Enter your password once to turn on {bioName}.
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    id="appsettings-password" type="password" autoComplete="current-password" autoFocus
                    value={password} onChange={e => setPassword(e.target.value)}
                    autoCapitalize="off" autoCorrect="off" spellCheck={false}
                    style={{ flex: 1, minWidth: 0, height: 44, borderRadius: 12, border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.06)", color: "white", padding: "0 12px", fontSize: 16, fontFamily: "inherit" }}
                  />
                  <button type="submit" disabled={bioBusy || !password} style={{ height: 44, padding: "0 16px", borderRadius: 100, border: "none", backgroundColor: GREEN, color: "#080A09", fontWeight: 700, fontSize: 15, fontFamily: "inherit", opacity: bioBusy || !password ? 0.6 : 1, cursor: "pointer" }}>
                    {bioBusy ? "…" : "Turn on"}
                  </button>
                </div>
              </form>
            )}
            {bioError && <p role="alert" style={{ margin: "0 16px 12px 66px", ...TYPE.footnote, color: "#FF6B6B" }}>{bioError}</p>}
          </>
        )}
        {bio && hasPush && <div style={{ height: 1, backgroundColor: "rgba(255,255,255,0.06)", marginLeft: 66 }} />}
        {hasPush && (
          <>
            <Row
              icon={<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>}
              title="New lead alerts"
              sub={blocked ? "Turned off in iPhone Settings" : pushOn ? "Requests, orders and bookings" : "Off. Turn on to hear about new leads"}
              control={<Switch on={pushOn && !blocked} label="New lead alerts" disabled={pushBusy || blocked} onChange={() => void togglePush()} />}
            />
            {pushError && <p role="alert" style={{ margin: "0 16px 12px 66px", ...TYPE.footnote, color: "#FF6B6B" }}>{pushError}</p>}
          </>
        )}
      </div>
      <p style={{ margin: "10px 4px 0", ...TYPE.footnote, lineHeight: 1.45, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
        {blocked && hasPush
          ? <>To get alerts, open the iPhone&apos;s <b style={{ color: "white" }}>Settings</b> app, tap <b style={{ color: "white" }}>FoundCo</b>, then <b style={{ color: "white" }}>Notifications</b>, and turn on Allow Notifications.</>
          : "These settings are for this iPhone only."}
      </p>
    </section>
  )
}
