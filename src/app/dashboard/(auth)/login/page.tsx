"use client"

import React, { useState, useEffect, useRef, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import FoundWordmark from "@/components/FoundWordmark"
import { markUnlocked } from "@/lib/nativeAppLock"
import { biometricKind, declinedFor, forgetSavedLogin, hasSavedLogin, readSavedLogin, rememberDeclined, saveLogin, type BiometricKind } from "@/lib/nativeBiometric"

const GREEN = "#32D074"
const BLACK = "#080A09"

// password: email + password
// code:     email me a sign-in code
// reset:    forgot password - email me a code, then choose a new password
type Mode = "password" | "code" | "reset"

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}

const labelStyle: React.CSSProperties = {
  fontSize: 10, fontWeight: 900, color: "rgba(255,255,255,0.3)",
  letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 8,
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "16px 18px", borderRadius: 16,
  backgroundColor: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.1)",
  color: "white", fontSize: 16, outline: "none",
  boxSizing: "border-box",
  WebkitAppearance: "none",
}

const quietButton: React.CSSProperties = {
  background: "none", border: "none", cursor: "pointer",
  fontSize: 13, color: "rgba(255,255,255,0.35)", padding: 0,
}

function primaryButton(enabled: boolean): React.CSSProperties {
  return {
    width: "100%", padding: "17px 0", borderRadius: 100, border: "none",
    backgroundColor: enabled ? GREEN : "rgba(255,255,255,0.08)",
    color: enabled ? BLACK : "rgba(255,255,255,0.2)",
    fontSize: 11, fontWeight: 900,
    letterSpacing: "0.18em", textTransform: "uppercase",
    cursor: enabled ? "pointer" : "default",
    boxShadow: enabled ? `0 0 28px rgba(50,208,116,0.2)` : "none",
    transition: "all 0.15s ease",
  }
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  let data: { ok?: boolean; error?: unknown } = {}
  try { data = await res.json() } catch {}
  return { ok: res.ok && data?.ok === true, status: res.status, error: typeof data?.error === "string" ? data.error : "" }
}

function LoginForm() {
  const [mode, setMode] = useState<Mode>("password")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [codeSent, setCodeSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const codeInput = useRef<HTMLInputElement>(null)
  const searchParams = useSearchParams()
  // Face ID / Touch ID (FoundCo iPhone app only)
  const [bioKind, setBioKind] = useState<BiometricKind | null>(null)
  const [bioSaved, setBioSaved] = useState(false)
  const [offerSave, setOfferSave] = useState<{ email: string; password: string } | null>(null)
  const autoPrompted = useRef(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const kind = await biometricKind()
      if (cancelled || !kind) return
      const saved = await hasSavedLogin()
      if (cancelled) return
      setBioKind(kind)
      setBioSaved(saved)
      // Opening the app: go straight to Face ID once, like a banking app.
      if (saved && !autoPrompted.current && !searchParams.get("error") && !searchParams.get("password")) {
        autoPrompted.current = true
        void signInWithBiometric()
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function signInWithBiometric() {
    setError("")
    setLoading(true)
    const saved = await readSavedLogin()
    if (!saved) { setLoading(false); return } // cancelled
    try {
      const result = await postJson("/api/auth/login", { email: saved.email, password: saved.password })
      if (result.ok) { markUnlocked(); window.location.href = "/select"; return }
      if (result.status === 400 || result.status === 401) {
        await forgetSavedLogin()
        setBioSaved(false)
        setEmail(saved.email)
        setError(`Your password has changed. Sign in with the new one to turn ${bioKind ?? "Face ID"} back on.`)
      } else {
        setError(result.error || "Sign-in failed. Please try again.")
      }
    } catch {
      setError("Couldn't connect. Please try again.")
    }
    setLoading(false)
  }

  async function finishOffer(accept: boolean) {
    if (!offerSave) return
    setLoading(true)
    if (accept) await saveLogin(offerSave.email, offerSave.password)
    else rememberDeclined(offerSave.email)
    { markUnlocked(); window.location.href = "/select" }
  }

  useEffect(() => {
    const e = searchParams.get("error")
    if (e === "link_expired") {
      setMode("code")
      setError("That login link has expired. Enter your email to get a new code.")
    } else if (e === "no_company") setError("No business found for this account.")
    else if (e === "auth_failed") setError("Sign-in failed. Please try again.")
  }, [searchParams])

  useEffect(() => {
    if (codeSent) codeInput.current?.focus()
  }, [codeSent])

  function switchMode(next: Mode) {
    setMode(next)
    setCodeSent(false)
    setCode("")
    setError("")
    setNotice("")
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim()) return
    setLoading(true)
    setError("")
    try {
      const result = await postJson("/api/auth/login", { email: email.trim(), password })
      if (!result.ok) setError(result.error || "Sign-in failed. Please try again.")
      else if (bioKind && !bioSaved && !declinedFor(email)) {
        // Signed in: offer Face ID for next time before going in.
        setOfferSave({ email: email.trim(), password })
        return
      } else { markUnlocked(); window.location.href = "/select" }
    } catch {
      setError("Couldn't connect. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    setError("")
    setNotice("")
    try {
      const result = await postJson("/api/send-login", {
        email: email.trim(),
        purpose: mode === "reset" ? "reset" : "login",
      })
      if (!result.ok) {
        setError(result.error || "Couldn't send your code. Please try again.")
      } else {
        if (codeSent) setNotice("New code sent. Use the newest email.")
        setCode("")
        setCodeSent(true)
      }
    } catch {
      setError("Couldn't connect. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function verifyCode(e?: React.FormEvent, value = code) {
    e?.preventDefault()
    const digits = value.replace(/\D/g, "")
    if (digits.length < 6 || loading) return
    setLoading(true)
    setError("")
    setNotice("")
    try {
      const result = await postJson("/api/auth/verify-code", { email: email.trim(), code: digits })
      if (!result.ok) {
        setError(result.error || "That code didn't work. Check it, or send a new one.")
      } else {
        markUnlocked(); window.location.href = mode === "reset" ? "/auth/set-password?reset=1" : "/select"
        return
      }
    } catch {
      setError("Couldn't connect. Please try again.")
    }
    setLoading(false)
  }

  function onCodeChange(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 10)
    setCode(digits)
    if (error) setError("")
    // iPhone fills the whole code at once from Mail - sign in right away.
    if (digits.length === 6 && raw.replace(/\D/g, "").length === 6 && code.length < 5) {
      void verifyCode(undefined, digits)
    }
  }

  const errorBox = error ? (
    <div role="alert" style={{ marginBottom: 16, padding: "12px 16px", borderRadius: 12, backgroundColor: "rgba(255,70,70,0.1)", border: "1px solid rgba(255,70,70,0.2)" }}>
      <p style={{ margin: 0, fontSize: 13, color: "rgba(255,120,120,0.9)" }}>{error}</p>
    </div>
  ) : null

  const noticeBox = notice ? (
    <p style={{ margin: "0 0 16px", fontSize: 13, color: GREEN }}>{notice}</p>
  ) : null

  return (
    <div style={{
      minHeight: "100dvh",
      backgroundColor: BLACK,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      padding: "0 28px",
    }}>
      <div style={{ marginBottom: 48 }}>
        <FoundWordmark height={20} color="white" />
      </div>

      {offerSave && bioKind ? (
        // ── Offer Face ID / Touch ID for next time ───────────────────────
        <div>
          <div style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: "rgba(50,208,116,0.12)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 22 }}>
            <BiometricGlyph kind={bioKind} size={34} />
          </div>
          <h1 style={{ margin: "0 0 12px", fontSize: 30, fontWeight: 300, color: "white", letterSpacing: "-0.03em", lineHeight: 1.05 }}>
            Sign in with {bioKind} next time?
          </h1>
          <p style={{ margin: "0 0 30px", fontSize: 15, color: "rgba(255,255,255,0.5)", lineHeight: 1.6 }}>
            Your iPhone keeps your password locked. Only your {bioKind === "Touch ID" ? "fingerprint" : "face"} can open it, and Found never sees it.
          </p>
          <button type="button" disabled={loading} onClick={() => void finishOffer(true)} style={primaryButton(!loading)}>
            Use {bioKind}
          </button>
          <div style={{ marginTop: 22, textAlign: "center" }}>
            <button type="button" disabled={loading} onClick={() => void finishOffer(false)} style={quietButton}>Not now</button>
          </div>
        </div>
      ) : codeSent ? (
        // ── Enter the code ────────────────────────────────────────────────
        <div>
          <p style={{ margin: "0 0 6px", fontSize: 10, fontWeight: 900, color: GREEN, letterSpacing: "0.22em", textTransform: "uppercase" }}>
            {mode === "reset" ? "Reset password" : "Check your email"}
          </p>
          <h1 style={{ margin: "0 0 10px", fontSize: 34, fontWeight: 300, color: "white", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
            Enter your code.
          </h1>
          <p style={{ margin: "0 0 28px", fontSize: 15, color: "rgba(255,255,255,0.4)", lineHeight: 1.6 }}>
            If <strong style={{ color: "rgba(255,255,255,0.75)", fontWeight: 600 }}>{email.trim()}</strong> has a Found account, we just emailed it a code.
          </p>

          <form onSubmit={verifyCode}>
            <div style={labelStyle}>Code</div>
            <input
              ref={codeInput}
              value={code}
              onChange={e => onCodeChange(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              placeholder="••••••"
              aria-label="Code from your email"
              style={{
                ...inputStyle,
                marginBottom: 20,
                padding: "18px 18px",
                fontSize: 30, fontWeight: 600,
                letterSpacing: "0.4em", textAlign: "center",
                fontVariantNumeric: "tabular-nums",
                border: `1px solid ${code.length >= 6 ? GREEN + "55" : "rgba(255,255,255,0.1)"}`,
              }}
            />

            {errorBox}
            {noticeBox}

            <button type="submit" disabled={loading || code.length < 6} style={primaryButton(!loading && code.length >= 6)}>
              {loading ? "Checking…" : mode === "reset" ? "Continue" : "Sign In"}
            </button>
          </form>

          <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between" }}>
            <button type="button" onClick={() => { setCodeSent(false); setCode(""); setError(""); setNotice("") }} style={quietButton}>
              ← Change email
            </button>
            <button type="button" disabled={loading} onClick={() => void sendCode()} style={{ ...quietButton, color: "rgba(255,255,255,0.55)" }}>
              Send a new code
            </button>
          </div>
        </div>
      ) : (
        <>
          <div style={{ marginBottom: 32 }}>
            <p style={{ margin: "0 0 6px", fontSize: 10, fontWeight: 900, color: GREEN, letterSpacing: "0.22em", textTransform: "uppercase" }}>
              {mode === "reset" ? "Forgot password" : "Welcome back"}
            </p>
            <h1 style={{ margin: 0, fontSize: 34, fontWeight: 300, color: "white", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
              {mode === "password" ? "Sign in." : mode === "reset" ? "Reset your password." : "Get a code."}
            </h1>
            {mode !== "password" && (
              <p style={{ margin: "12px 0 0", fontSize: 15, color: "rgba(255,255,255,0.4)", lineHeight: 1.6 }}>
                {mode === "reset"
                  ? "We'll email you a code. Enter it here, then choose a new password."
                  : "We'll email you a code to sign in. No password needed."}
              </p>
            )}
          </div>

          {mode === "password" && bioKind && bioSaved && (
            <div style={{ marginBottom: 26 }}>
              <button
                type="button"
                disabled={loading}
                onClick={() => void signInWithBiometric()}
                style={{ ...primaryButton(!loading), display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}
              >
                <BiometricGlyph kind={bioKind} size={20} color={loading ? "rgba(255,255,255,0.2)" : BLACK} />
                {loading ? "Signing in…" : `Sign in with ${bioKind}`}
              </button>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 22 }}>
                <span style={{ flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.1)" }} />
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>or use your password</span>
                <span style={{ flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.1)" }} />
              </div>
            </div>
          )}

          <form onSubmit={mode === "password" ? handlePasswordLogin : sendCode}>
            <div style={{ marginBottom: 12 }}>
              <div style={labelStyle}>Email</div>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="username"
                autoCapitalize="none"
                required
                style={inputStyle}
              />
            </div>

            {mode === "password" ? (
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <div style={{ ...labelStyle, marginBottom: 0 }}>Password</div>
                  <button
                    type="button"
                    onClick={() => switchMode("reset")}
                    style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11, color: "rgba(255,255,255,0.4)", fontWeight: 700, padding: 0 }}
                  >
                    Forgot password?
                  </button>
                </div>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    style={{ ...inputStyle, padding: "16px 48px 16px 18px" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    style={{
                      position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)",
                      background: "none", border: "none", cursor: "pointer",
                      color: "rgba(255,255,255,0.25)", padding: 4,
                    }}
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ marginBottom: 20 }} />
            )}

            {errorBox}

            {(() => {
              const enabled = !loading && !!email.trim() && (mode !== "password" || !!password.trim())
              return (
                <button type="submit" disabled={!enabled} style={primaryButton(enabled)}>
                  {loading
                    ? (mode === "password" ? "Signing in…" : "Sending…")
                    : mode === "password" ? "Sign In" : "Email Me a Code"}
                </button>
              )
            })()}
          </form>

          <div style={{ marginTop: 24, textAlign: "center" }}>
            {mode === "password" ? (
              <button onClick={() => switchMode("code")} style={quietButton}>
                Sign in with an email code instead
              </button>
            ) : (
              <button onClick={() => switchMode("password")} style={quietButton}>
                ← Back to password
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function BiometricGlyph({ kind, size, color = "#32D074" }: { kind: BiometricKind; size: number; color?: string }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true }
  if (kind === "Touch ID") {
    return <svg {...p}><path d="M12 11v3a6 6 0 0 1-1 3.5"/><path d="M8 11a4 4 0 0 1 8 0v1.5a10 10 0 0 1-.8 4"/><path d="M5 9.5a7.5 7.5 0 0 1 14 2.5v.5"/><path d="M17.3 5A9.5 9.5 0 0 0 4 7"/></svg>
  }
  return <svg {...p}><path d="M4 8V6a2 2 0 0 1 2-2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M20 16v2a2 2 0 0 1-2 2h-2"/><path d="M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9v1.5"/><path d="M15 9v1.5"/><path d="M12 9v4h-1"/><path d="M9.5 16a3.5 3.5 0 0 0 5 0"/></svg>
}
