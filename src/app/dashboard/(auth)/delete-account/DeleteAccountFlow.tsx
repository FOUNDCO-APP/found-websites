"use client"

import { useState } from "react"
import { TYPE, TEXT_OPACITY, GREEN } from "@/lib/dashboard/typography"
import { sendDeletionCode, confirmAccountDeletion } from "./actions"

const RED = "#FF453A"

const card: React.CSSProperties = {
  borderRadius: 14,
  backgroundColor: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.06)",
  padding: "16px 18px",
}

const input: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.14)",
  backgroundColor: "rgba(255,255,255,0.06)",
  color: "white",
  padding: "14px 16px",
  fontSize: 17,
  outline: "none",
  fontFamily: "inherit",
}

export default function DeleteAccountFlow({
  email,
  businesses,
  teams,
  graceDays,
}: {
  email: string | null
  businesses: string[]
  teams: string[]
  graceDays: number
}) {
  const [step, setStep] = useState<"review" | "confirm" | "done">("review")
  const [code, setCode] = useState("")
  const [typed, setTyped] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [purgeAfter, setPurgeAfter] = useState("")
  const [deletedBusinesses, setDeletedBusinesses] = useState(0)
  const ownsBusinesses = businesses.length > 0

  async function startConfirm() {
    setBusy(true)
    setError("")
    const result = await sendDeletionCode()
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setStep("confirm")
  }

  async function finish() {
    setBusy(true)
    setError("")
    const result = await confirmAccountDeletion({ code, typed })
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setPurgeAfter(result.purgeAfter)
    setDeletedBusinesses(result.companies.length)
    setStep("done")
  }

  if (step === "done") {
    const until = new Date(purgeAfter).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    return (
      <div style={{ paddingTop: 32, textAlign: "center" }}>
        <h1 style={{ margin: "0 0 12px", ...TYPE.title, color: "white" }}>Your account is deleted.</h1>
        <p style={{ margin: "0 0 28px", ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
          {deletedBusinesses > 0
            ? `Your site is offline and billing has stopped. Everything will be erased on ${until}. Sign back in before then to restore it.`
            : "You've left every team and your login is deleted."}
        </p>
        <a href="/login" style={{ display: "inline-block", padding: "14px 28px", borderRadius: 100, backgroundColor: "rgba(255,255,255,0.08)", color: "white", textDecoration: "none", ...TYPE.subhead }}>
          Done
        </a>
      </div>
    )
  }

  if (!email) {
    return (
      <div style={{ paddingTop: 32 }}>
        <h1 style={{ margin: "0 0 12px", ...TYPE.title, color: "white" }}>Delete your account</h1>
        <p style={{ margin: "0 0 24px", ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
          Sign in first, then come back here. Only the person who owns the account can delete it.
        </p>
        <a href="/login" style={{ color: GREEN, textDecoration: "none", ...TYPE.subhead }}>Sign in</a>
      </div>
    )
  }

  return (
    <div style={{ paddingTop: 20, display: "flex", flexDirection: "column", gap: 20 }}>
      {step === "review" && (
        <>
          <div>
            <h1 style={{ margin: "0 0 8px", ...TYPE.title, color: "white" }}>Delete your account?</h1>
            <p style={{ margin: 0, ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
              Signed in as {email}.
            </p>
          </div>

          {ownsBusinesses && (
            <div style={card}>
              <p style={{ margin: "0 0 10px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                {businesses.length === 1 ? "This business will be deleted" : "These businesses will be deleted"}
              </p>
              {businesses.map(name => (
                <p key={name} style={{ margin: "0 0 4px", ...TYPE.headline, color: "white" }}>{name}</p>
              ))}
            </div>
          )}

          {teams.length > 0 && (
            <div style={card}>
              <p style={{ margin: "0 0 10px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                You&apos;ll leave {teams.length === 1 ? "this team" : "these teams"}
              </p>
              {teams.map(name => (
                <p key={name} style={{ margin: "0 0 4px", ...TYPE.subhead, color: "white" }}>{name}</p>
              ))}
              <p style={{ margin: "8px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                Their businesses stay as they are. Photos you took for them stay with them.
              </p>
            </div>
          )}

          {ownsBusinesses ? (
            <div style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }}>
              <Point text="Your website goes offline right away and your custom domain is disconnected." />
              <Point text="Your Found plan is canceled. You won't be charged again." />
              <Point text={`In ${graceDays} days, your photos, videos, leads, contacts, estimates and site are erased for good.`} />
              <Point text={`Changed your mind? Sign back in within ${graceDays} days and tap Restore.`} />
              <Point text="Payment records are kept for taxes." />
            </div>
          ) : (
            <div style={card}>
              <Point text="Your login is deleted right away." />
            </div>
          )}

          {ownsBusinesses && (
            <p style={{ margin: 0, ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
              Just need a break?{" "}
              <a href="mailto:hello@foundco.app" style={{ color: GREEN, textDecoration: "none" }}>Contact us</a>
            </p>
          )}

          <ErrorLine error={error} />
          <button type="button" onClick={startConfirm} disabled={busy} style={dangerButton(busy)}>
            {busy ? "Sending code…" : "Continue"}
          </button>
        </>
      )}

      {step === "confirm" && (
        <>
          <div>
            <h1 style={{ margin: "0 0 8px", ...TYPE.title, color: "white" }}>Confirm it&apos;s you.</h1>
            <p style={{ margin: 0, ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
              We emailed a code to {email}.
            </p>
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Code from your email</span>
            <input
              value={code}
              onChange={e => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              style={{ ...input, letterSpacing: "0.2em" }}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>Type DELETE to confirm</span>
            <input
              value={typed}
              onChange={e => setTyped(e.target.value)}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder="DELETE"
              style={input}
            />
          </label>
          <ErrorLine error={error} />
          <button
            type="button"
            onClick={finish}
            disabled={busy || typed.trim().toUpperCase() !== "DELETE" || code.replace(/\D/g, "").length < 6}
            style={dangerButton(busy || typed.trim().toUpperCase() !== "DELETE" || code.replace(/\D/g, "").length < 6)}
          >
            {busy ? "Deleting…" : "Delete my account"}
          </button>
          <button
            type="button"
            onClick={startConfirm}
            disabled={busy}
            style={{ background: "none", border: "none", color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, ...TYPE.subhead, cursor: "pointer" }}
          >
            Send a new code
          </button>
        </>
      )}
    </div>
  )
}

function Point({ text }: { text: string }) {
  return (
    <p style={{ margin: 0, ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})`, display: "flex", gap: 10 }}>
      <span aria-hidden style={{ color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>•</span>
      <span>{text}</span>
    </p>
  )
}

function ErrorLine({ error }: { error: string }) {
  if (!error) return null
  return <p role="alert" style={{ margin: 0, ...TYPE.footnote, color: RED }}>{error}</p>
}

function dangerButton(disabled: boolean): React.CSSProperties {
  return {
    width: "100%",
    padding: "16px 20px",
    borderRadius: 100,
    border: "none",
    backgroundColor: RED,
    color: "white",
    fontSize: 16,
    fontWeight: 700,
    cursor: disabled ? "default" : "pointer",
    opacity: disabled ? 0.45 : 1,
    fontFamily: "inherit",
  }
}
