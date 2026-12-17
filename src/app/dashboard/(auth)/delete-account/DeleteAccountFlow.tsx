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

type Done = { scope: "business" | "account"; companies: string[]; purgeAfter: string }

export default function DeleteAccountFlow({
  email,
  target,
  businessNotFound,
  businesses,
  teams,
  graceDays,
}: {
  email: string | null
  /** Set when deleting ONE business. Null means the whole account. */
  target: { id: string; name: string } | null
  businessNotFound: boolean
  businesses: string[]
  teams: string[]
  graceDays: number
}) {
  const [step, setStep] = useState<"review" | "confirm">("review")
  const [code, setCode] = useState("")
  const [typed, setTyped] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState<Done | null>(null)
  // Freeze what the person saw so the confirmation can't silently change.
  const [snapshot] = useState(() => ({ target, count: businesses.length }))
  const isBusiness = !!snapshot.target
  const ownsBusinesses = businesses.length > 0
  const confirmWord = !isBusiness && snapshot.count >= 2 ? String(snapshot.count) : "DELETE"
  const typedOk = typed.trim().toUpperCase() === confirmWord
  const codeOk = code.replace(/\D/g, "").length >= 6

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
    const result = await confirmAccountDeletion({
      code,
      typed,
      scope: snapshot.target ? { kind: "business", businessId: snapshot.target.id } : { kind: "account" },
      expectedCount: snapshot.target ? undefined : snapshot.count,
    })
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setDone({ scope: result.scope, companies: result.companies, purgeAfter: result.purgeAfter })
  }

  if (done) {
    const until = new Date(done.purgeAfter).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    const business = done.scope === "business"
    return (
      <div style={{ paddingTop: 32, textAlign: "center" }}>
        <h1 style={{ margin: "0 0 12px", ...TYPE.title, color: "white" }}>
          {business ? `${done.companies[0]} is deleted.` : "Your account is deleted."}
        </h1>
        <p style={{ margin: "0 0 28px", ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
          {business
            ? `Its site is offline and its billing has stopped. Your other businesses are untouched. It will be erased on ${until}; restore it from Business Info before then.`
            : done.companies.length
              ? `Your sites are offline and billing has stopped. Everything will be erased on ${until}. Sign back in before then to restore it.`
              : "You've left every team and your login is deleted."}
        </p>
        <a href={business ? "/select" : "/login"} style={{ display: "inline-block", padding: "14px 28px", borderRadius: 100, backgroundColor: "rgba(255,255,255,0.08)", color: "white", textDecoration: "none", ...TYPE.subhead }}>
          {business ? "Back to Found" : "Done"}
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

  if (businessNotFound && step === "review") {
    return (
      <div style={{ paddingTop: 32 }}>
        <h1 style={{ margin: "0 0 12px", ...TYPE.title, color: "white" }}>Business not found</h1>
        <p style={{ margin: "0 0 24px", ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
          Only the owner can delete a business, and it may already be deleted.
        </p>
        <a href="/business-info" style={{ color: GREEN, textDecoration: "none", ...TYPE.subhead }}>Back to Business Info</a>
      </div>
    )
  }

  return (
    <div style={{ paddingTop: 20, display: "flex", flexDirection: "column", gap: 20 }}>
      {step === "review" && isBusiness && snapshot.target && (
        <>
          <div>
            <h1 style={{ margin: "0 0 8px", ...TYPE.title, color: "white" }}>Delete {snapshot.target.name}?</h1>
            <p style={{ margin: 0, ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
              Only this business. Your login{businesses.length > 1 ? ` and your other ${businesses.length - 1} ${businesses.length - 1 === 1 ? "business" : "businesses"}` : ""} stay exactly as they are.
            </p>
          </div>
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }}>
            <Point text="This website goes offline right away and its custom domain is disconnected." />
            <Point text="This business's Found plan is canceled. It won't be charged again." />
            <Point text="If you pay through your Apple ID, also cancel in iPhone Settings > your name > Subscriptions. Apple doesn't let us cancel that for you." />
            <Point text={`In ${graceDays} days, its photos, videos, leads, contacts, estimates and site are erased for good.`} />
            <Point text={`Changed your mind? Restore it from Business Info within ${graceDays} days.`} />
            <Point text="Payment records are kept for taxes." />
          </div>
          <BreakLine />
          <ErrorLine error={error} />
          <button type="button" onClick={startConfirm} disabled={busy} style={dangerButton(busy)}>
            {busy ? "Sending code…" : "Continue"}
          </button>
        </>
      )}

      {step === "review" && !isBusiness && (
        <>
          <div>
            <h1 style={{ margin: "0 0 8px", ...TYPE.title, color: "white" }}>Delete your whole account?</h1>
            <p style={{ margin: 0, ...TYPE.body, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
              Signed in as {email}. This removes your login{ownsBusinesses ? " and every business it owns" : ""}.
            </p>
          </div>

          {businesses.length >= 2 && (
            <div style={{ borderRadius: 14, padding: "16px 18px", backgroundColor: "rgba(255,69,58,0.1)", border: "1px solid rgba(255,69,58,0.35)" }}>
              <p style={{ margin: "0 0 6px", ...TYPE.headline, color: RED }}>
                You own {businesses.length} businesses. All {businesses.length} will be deleted.
              </p>
              <p style={{ margin: 0, ...TYPE.subhead, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
                Only want to remove one? Go back, switch to that business, and use Delete this business in Business Info.
              </p>
            </div>
          )}

          {ownsBusinesses && (
            <div style={card}>
              <p style={{ margin: "0 0 10px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                {businesses.length === 1 ? "This business will be deleted" : "These businesses will be deleted"}
              </p>
              {businesses.map((name, i) => (
                <p key={`${name}-${i}`} style={{ margin: "0 0 4px", ...TYPE.headline, color: "white" }}>{name}</p>
              ))}
            </div>
          )}

          {teams.length > 0 && (
            <div style={card}>
              <p style={{ margin: "0 0 10px", ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                You&apos;ll leave {teams.length === 1 ? "this team" : "these teams"}
              </p>
              {teams.map((name, i) => (
                <p key={`${name}-${i}`} style={{ margin: "0 0 4px", ...TYPE.subhead, color: "white" }}>{name}</p>
              ))}
              <p style={{ margin: "8px 0 0", ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
                Their businesses stay as they are. Photos you took for them stay with them.
              </p>
            </div>
          )}

          {ownsBusinesses ? (
            <div style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }}>
              <Point text="Every website goes offline right away and custom domains are disconnected." />
              <Point text="Every Found plan is canceled. You won't be charged again." />
              <Point text="If you pay through your Apple ID, also cancel in iPhone Settings > your name > Subscriptions. Apple doesn't let us cancel that for you." />
              <Point text={`In ${graceDays} days, all photos, videos, leads, contacts, estimates and sites are erased for good.`} />
              <Point text={`Changed your mind? Sign back in within ${graceDays} days and tap Restore.`} />
              <Point text="Payment records are kept for taxes." />
            </div>
          ) : (
            <div style={card}>
              <Point text="Your login is deleted right away." />
            </div>
          )}

          {ownsBusinesses && <BreakLine />}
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
            <span style={{ ...TYPE.caption, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
              {confirmWord === "DELETE"
                ? "Type DELETE to confirm"
                : `Type ${confirmWord}, the number of businesses that will be deleted`}
            </span>
            <input
              value={typed}
              onChange={e => setTyped(e.target.value)}
              inputMode={confirmWord === "DELETE" ? "text" : "numeric"}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder={confirmWord}
              style={input}
            />
          </label>
          <ErrorLine error={error} />
          <button
            type="button"
            onClick={finish}
            disabled={busy || !typedOk || !codeOk}
            style={dangerButton(busy || !typedOk || !codeOk)}
          >
            {busy
              ? "Deleting…"
              : isBusiness && snapshot.target
                ? `Delete ${snapshot.target.name}`
                : snapshot.count >= 2
                  ? `Delete all ${snapshot.count} businesses and my account`
                  : "Delete my account"}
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

function BreakLine() {
  return (
    <p style={{ margin: 0, ...TYPE.footnote, color: `rgba(255,255,255,${TEXT_OPACITY.tertiary})` }}>
      Just need a break?{" "}
      <a href="mailto:hello@foundco.app" style={{ color: GREEN, textDecoration: "none" }}>Contact us</a>
    </p>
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
