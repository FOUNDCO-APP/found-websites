"use client"

import React, { useState, useEffect, useRef, Suspense } from "react"
import { createClient } from "@/lib/supabase/client"
import { useSearchParams } from "next/navigation"
import FoundWordmark from "@/components/FoundWordmark"

const GREEN = "#32D074"
const BLACK = "#080A09"

async function withTimeout<T>(request: PromiseLike<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      request,
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Connection timed out")), 15000) }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

export default function SetPasswordPage() {
  return (
    <Suspense>
      <SetPasswordForm />
    </Suspense>
  )
}

function Requirement({ met, label }: { met: boolean; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: met ? GREEN : "rgba(255,255,255,0.45)", transition: "color 0.15s ease" }}>
      <span aria-hidden style={{
        width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        backgroundColor: met ? `${GREEN}22` : "transparent",
        border: `1px solid ${met ? GREEN : "rgba(255,255,255,0.2)"}`,
      }}>
        {met && (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        )}
      </span>
      <span>{label}</span>
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{met ? "done" : "not yet"}</span>
    </div>
  )
}

function SetPasswordForm() {
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState("")
  const [email, setEmail] = useState("")
  const [verified, setVerified] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const isReset = useSearchParams().get("reset") === "1"
  const passwordInput = useRef<HTMLInputElement>(null)
  const confirmInput = useRef<HTMLInputElement>(null)
  const longEnough = password.length >= 8
  const matches = confirm.length > 0 && password === confirm
  const canSubmit = !loading && password.length > 0 && confirm.length > 0

  // iPhone AutoFill / Passwords can put text in a box without telling the
  // page, so the checklist can lag behind what is on screen. Re-read the
  // boxes on focus/blur and always trust the boxes themselves on submit.
  function syncFromBoxes() {
    if (passwordInput.current) setPassword(passwordInput.current.value)
    if (confirmInput.current) setConfirm(confirmInput.current.value)
  }

  // Full page load, not an in-app jump: /select bounces through
  // /api/select-company to set the business, which only works on a real load.
  function goTo(path: string) {
    window.location.assign(path)
  }

  useEffect(() => {
    async function check() {
      try {
        const supabase = createClient()
        const { data: { user }, error: checkError } = await withTimeout(supabase.auth.getUser())
        if (checkError) throw checkError
        if (!user) { goTo("/login"); return }

        setEmail(user.email ?? "")
        setVerified(true)
      } catch {
        setError("Couldn't check your sign-in. Return to login and try again.")
      } finally {
        setChecking(false)
      }
    }
    check()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!verified) return
    const typed = passwordInput.current?.value ?? password
    const again = confirmInput.current?.value ?? confirm
    setPassword(typed)
    setConfirm(again)
    if (typed.length < 8) { setError("Use at least 8 characters."); return }
    if (typed !== again) { setError("These don't match yet. Check capital letters and spaces."); return }
    setLoading(true)
    setError("")
    try {
      const supabase = createClient()
      const { error: updateError } = await withTimeout(supabase.auth.updateUser({ password: typed }))
      if (updateError) { setError(updateError.message); return }
      await new Promise(r => setTimeout(r, 500))
      goTo("/select")
      return
    } catch {
      setError("Couldn't save your password. Please try again, or return to login.")
    } finally {
      setLoading(false)
    }
  }

  if (checking) {
    return (
      <div style={{ minHeight: "100dvh", backgroundColor: BLACK, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: GREEN, boxShadow: `0 0 12px ${GREEN}` }}/>
      </div>
    )
  }

  if (!verified) {
    return (
      <div style={{ minHeight: "100dvh", backgroundColor: BLACK, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 28px" }}>
        <FoundWordmark height={20} color="white" style={{ marginBottom: 48 }} />
        <h1 style={{ margin: "0 0 16px", fontSize: 34, fontWeight: 300, color: "white", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
          Sign in to continue.
        </h1>
        <p style={{ margin: "0 0 36px", fontSize: 15, color: "rgba(255,255,255,0.4)", lineHeight: 1.7 }}>
          {error || "Return to login to set your password."}
        </p>
        <button onClick={() => goTo("/login")} style={{
          width: "100%", padding: "17px 0", borderRadius: 100, border: "none",
          backgroundColor: GREEN, color: BLACK,
          fontSize: 11, fontWeight: 900, letterSpacing: "0.18em", textTransform: "uppercase",
          cursor: "pointer", boxShadow: `0 0 28px rgba(50,208,116,0.22)`,
        }}>
          Back to login
        </button>
      </div>
    )
  }

  return (
    <div style={{ minHeight: "100dvh", backgroundColor: BLACK, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 28px" }}>
      <FoundWordmark height={20} color="white" style={{ marginBottom: 48 }} />
      <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 900, color: GREEN, letterSpacing: "0.22em", textTransform: "uppercase" }}>
        {isReset ? "Reset password" : "One last thing"}
      </p>
      <h1 style={{ margin: "0 0 8px", fontSize: 34, fontWeight: 300, color: "white", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
        {isReset ? "Choose a new password." : "Set a password."}
      </h1>
      <p style={{ margin: "0 0 32px", fontSize: 14, color: "rgba(255,255,255,0.45)", lineHeight: 1.7 }}>
        {isReset
          ? "You're signed in. Pick a new password you'll use next time."
          : "So you can open Found anytime — no email needed. Your phone can save it for you."}
      </p>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 10, fontWeight: 900, color: "rgba(255,255,255,0.2)", letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 8 }}>Your email</div>
          <input type="email" name="username" value={email} readOnly autoComplete="username" tabIndex={-1} style={{ width: "100%", padding: "16px 18px", borderRadius: 16, backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.3)", fontSize: 16, boxSizing: "border-box" as const }} />
        </div>

        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 10, fontWeight: 900, color: "rgba(255,255,255,0.3)", letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 8 }}>New password</div>
          <div style={{ position: "relative" }}>
            <input type={showPassword ? "text" : "password"} ref={passwordInput} value={password} onChange={e => setPassword(e.target.value)} onInput={e => setPassword(e.currentTarget.value)} placeholder="At least 8 characters" autoFocus autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} onFocus={syncFromBoxes} onBlur={syncFromBoxes}
              style={{ width: "100%", padding: "16px 48px 16px 18px", borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)", border: `1px solid ${password.length >= 8 ? GREEN + "44" : "rgba(255,255,255,0.1)"}`, color: "white", fontSize: 16, outline: "none", boxSizing: "border-box" as const }} />
            <button type="button" onClick={() => setShowPassword(v => !v)} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.25)", padding: 4 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 10, fontWeight: 900, color: "rgba(255,255,255,0.3)", letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 8 }}>Confirm password</div>
          <input type={showPassword ? "text" : "password"} ref={confirmInput} value={confirm} onChange={e => setConfirm(e.target.value)} onInput={e => setConfirm(e.currentTarget.value)} placeholder="Same password again" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} onFocus={syncFromBoxes} onBlur={syncFromBoxes}
            style={{ width: "100%", padding: "16px 18px", borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)", border: `1px solid ${confirm && confirm === password ? GREEN + "44" : "rgba(255,255,255,0.1)"}`, color: "white", fontSize: 16, outline: "none", boxSizing: "border-box" as const }} />
        </div>

        <div aria-live="polite" style={{ position: "relative", display: "grid", gap: 8, marginBottom: 20 }}>
          <Requirement met={longEnough} label="At least 8 characters" />
          <Requirement met={matches} label="Both passwords match" />
        </div>

        {error && (
          <div style={{ marginBottom: 16, padding: "12px 16px", borderRadius: 12, backgroundColor: "rgba(255,70,70,0.1)", border: "1px solid rgba(255,70,70,0.2)" }}>
            <p style={{ margin: 0, fontSize: 13, color: "rgba(255,120,120,0.9)" }}>{error}</p>
          </div>
        )}

        <button type="submit" disabled={!canSubmit} style={{
          width: "100%", padding: "17px 0", borderRadius: 100, border: "none",
          backgroundColor: canSubmit ? GREEN : "rgba(255,255,255,0.08)",
          color: canSubmit ? BLACK : "rgba(255,255,255,0.2)",
          fontSize: 11, fontWeight: 900, letterSpacing: "0.18em", textTransform: "uppercase",
          cursor: canSubmit ? "pointer" : "default",
          boxShadow: canSubmit ? `0 0 28px rgba(50,208,116,0.22)` : "none",
        }}>
          {loading ? "Saving…" : isReset ? "Save New Password" : "Set My Password"}
        </button>
      </form>

      <button onClick={() => goTo("/select")} style={{ marginTop: 20, background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "rgba(255,255,255,0.2)", width: "100%", textAlign: "center" }}>
        {isReset ? "Keep my old password" : "Skip for now"}
      </button>
      {error && <button onClick={() => goTo("/login")} style={{ marginTop: 20, background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "rgba(255,255,255,0.2)", width: "100%", textAlign: "center" }}>Back to login</button>}
    </div>
  )
}
