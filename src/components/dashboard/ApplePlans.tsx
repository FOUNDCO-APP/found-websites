"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { FOUND_PLAN_OPTIONS, type FoundPlanKey } from "@/lib/foundPlans"
import {
  APPLE_PLAN_PRODUCTS, applePurchaseAvailable, buyApplePlan, confirmApplePurchase, loadApplePlans,
  onAppleTransaction, openAppleManageSubscription, restoreApplePurchases, type ApplePlanProduct,
} from "@/lib/nativePurchase"

const GREEN = "#32D074"
const ORDER: FoundPlanKey[] = ["found_pro", "found_business", "found"]

/**
 * Choose your plan, inside the FoundCo iPhone app (Apple in-app purchase).
 * mode "choose": the business has no plan yet.
 * mode "apple": the plan is billed by Apple; the owner can switch or manage it.
 * mode "web": the plan is billed by card on foundco.app, or comped. No buying here.
 */
export default function ApplePlans({
  companyId, mode, currentPlan,
}: {
  companyId: string
  mode: "choose" | "apple" | "web"
  currentPlan: string
}) {
  const router = useRouter()
  const [available, setAvailable] = useState<boolean | null>(null)
  const [products, setProducts] = useState<ApplePlanProduct[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ kind: "ok" | "error" | "info"; text: string } | null>(null)

  const loadPlans = useCallback(async () => {
    setLoadFailed(false)
    const list = await loadApplePlans()
    if (list && list.length) setProducts(list)
    else setLoadFailed(true)
  }, [])

  useEffect(() => {
    const has = applePurchaseAvailable()
    setAvailable(has)
    if (!has || mode === "web") return
    void loadPlans()
    let stop = () => {}
    let gone = false
    // A renewal, or a purchase approved later, while this page is open.
    void onAppleTransaction(async purchase => {
      const result = await confirmApplePurchase(purchase)
      if (result.ok) router.refresh()
    }).then(off => { if (gone) off(); else stop = off })
    return () => { gone = true; stop() }
  }, [mode, loadPlans, router])

  // A success message is a moment, not a fixture: it fades after a few seconds.
  useEffect(() => {
    if (notice?.kind !== "ok") return
    const timer = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  if (available === null) return null

  if (!available || mode === "web") {
    return (
      <p id="plans" style={{ margin: "0 0 18px", textAlign: "center", fontSize: 14, lineHeight: 1.5, color: "rgba(255,255,255,0.6)" }}>
        {mode === "web" && available ? "Your plan is billed by card. Manage it on the web at foundco.app." : "Plans and add-ons are managed on the web at foundco.app."}
      </p>
    )
  }

  const buy = async (planKey: FoundPlanKey) => {
    if (busy) return
    setNotice(null)
    setBusy(planKey)
    const result = await buyApplePlan(APPLE_PLAN_PRODUCTS[planKey], companyId)
    setBusy(null)
    if (result.status === "active") {
      setNotice({ kind: "ok", text: mode === "apple" ? "Your plan is updated." : "You're in. Your site is live." })
      router.refresh()
    } else if (result.status === "pending") {
      setNotice({ kind: "info", text: "Waiting for approval. Your plan turns on as soon as it's approved." })
    } else if (result.status === "error") {
      setNotice({ kind: "error", text: result.error })
    }
  }

  const restore = async () => {
    if (busy) return
    setNotice(null)
    setBusy("restore")
    const result = await restoreApplePurchases()
    setBusy(null)
    if (result.status === "active") {
      setNotice({ kind: "ok", text: "Your plan is restored." })
      router.refresh()
    } else if (result.status === "none") {
      setNotice({ kind: "info", text: "No FoundCo plan was found on this Apple ID." })
    } else {
      setNotice({ kind: "error", text: result.error })
    }
  }

  const manage = async () => {
    const opened = await openAppleManageSubscription()
    if (!opened) setNotice({ kind: "info", text: "Open iPhone Settings, tap your name, then Subscriptions." })
  }

  const byId = new Map((products ?? []).map(product => [product.id, product]))
  const noticeColor = notice?.kind === "error" ? "#FF6B60" : notice?.kind === "ok" ? "#5FE095" : "rgba(255,255,255,0.8)"

  return (
    <section id="plans" style={{ marginBottom: 26, scrollMarginTop: 90 }}>
      <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800, letterSpacing: "-0.3px", color: "white" }}>
        {mode === "apple" ? "Other plans" : "Choose your plan"}
      </h2>
      {mode !== "apple" && (
        <p style={{ margin: "0 0 14px", fontSize: 15, lineHeight: 1.45, color: "rgba(255,255,255,0.7)" }}>
          Pick one to put your site live. Cancel anytime.
        </p>
      )}
      {mode === "apple" && <div style={{ height: 10 }} />}

      {notice && (
        <p role="status" style={{ margin: "0 0 14px", padding: "12px 14px", borderRadius: 12, backgroundColor: "rgba(255,255,255,0.06)", fontSize: 15, lineHeight: 1.4, fontWeight: 600, color: noticeColor }}>
          {notice.text}
        </p>
      )}

      {!products && !loadFailed && (
        <p style={{ margin: "0 0 14px", fontSize: 15, color: "rgba(255,255,255,0.6)" }}>Loading plans…</p>
      )}
      {loadFailed && (
        <div style={{ marginBottom: 14, padding: 16, borderRadius: 16, backgroundColor: "#121614" }}>
          <p style={{ margin: "0 0 12px", fontSize: 15, lineHeight: 1.45, color: "rgba(255,255,255,0.8)" }}>Plans couldn&apos;t load from the App Store. Check your connection and try again.</p>
          <button type="button" onClick={() => void loadPlans()} style={{ height: 44, padding: "0 18px", borderRadius: 22, border: `1px solid ${GREEN}`, background: "none", color: GREEN, fontSize: 15, fontWeight: 700 }}>Try again</button>
        </div>
      )}

      {products && (
        <div style={{ display: "grid", gap: 12 }}>
          {ORDER.map(planKey => {
            const product = byId.get(APPLE_PLAN_PRODUCTS[planKey])
            const option = FOUND_PLAN_OPTIONS.find(item => item.key === planKey)
            if (!product || !option) return null
            const isCurrent = mode === "apple" && currentPlan === planKey
            if (isCurrent) return null
            const trial = mode === "choose" && product.trialEligible && product.trialDays > 0
            const featured = planKey === "found_pro" && mode === "choose"
            const working = busy === planKey
            return (
              <div key={planKey} style={{
                borderRadius: 20, padding: 18,
                background: featured ? "linear-gradient(160deg, #15251C 0%, #0F1411 70%)" : "#121614",
                border: `1px solid ${featured ? "rgba(50,208,116,0.45)" : "rgba(255,255,255,0.08)"}`,
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <span style={{ fontSize: 19, fontWeight: 800, color: "white" }}>{option.name}</span>
                  {featured && <span style={{ fontSize: 12, fontWeight: 700, color: GREEN }}>Most popular</span>}
                </div>
                <p style={{ margin: "6px 0 12px", fontSize: 15, lineHeight: 1.45, color: "rgba(255,255,255,0.72)" }}>{option.shortLine}</p>
                <p style={{ margin: "0 0 14px", fontSize: 15, lineHeight: 1.4, color: "white" }}>
                  {trial
                    ? <><strong style={{ color: GREEN }}>{product.trialDays} days free</strong>, then {product.price} a month</>
                    : <><strong style={{ fontSize: 22 }}>{product.price}</strong> a month</>}
                </p>
                {(
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => void buy(planKey)}
                    style={{
                      width: "100%", height: 50, borderRadius: 25, border: featured ? "none" : `1px solid ${GREEN}`,
                      backgroundColor: featured ? GREEN : "transparent", color: featured ? "#04130A" : GREEN,
                      fontSize: 17, fontWeight: 800, opacity: busy && !working ? 0.5 : 1,
                    }}
                  >
                    {working ? "One moment…" : mode === "apple" ? `Switch to ${option.name.replace("Found ", "")}` : trial ? "Start free" : "Subscribe"}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div style={{ display: "grid", gap: 4, marginTop: 14 }}>
        {mode === "apple" && (
          <button type="button" onClick={() => void manage()} style={{ height: 44, background: "none", border: "none", color: GREEN, fontSize: 16, fontWeight: 700 }}>Manage or cancel subscription</button>
        )}
        <button type="button" disabled={!!busy} onClick={() => void restore()} style={{ height: 44, background: "none", border: "none", color: GREEN, fontSize: 16, fontWeight: 700 }}>
          {busy === "restore" ? "Checking…" : "Restore Purchases"}
        </button>
      </div>

      <p style={{ margin: "10px 0 0", fontSize: 13, lineHeight: 1.5, color: "rgba(255,255,255,0.55)", textAlign: "center" }}>
        Payment is charged to your Apple ID{mode === "choose" ? " when you confirm, or when your free trial ends" : ""}. Your plan renews every month at the price shown until you cancel. Cancel at least 24 hours before it renews, in iPhone Settings &gt; your name &gt; Subscriptions.
      </p>
      <p style={{ margin: "8px 0 0", fontSize: 13, textAlign: "center" }}>
        <a href="https://foundco.app/terms" target="_blank" rel="noreferrer" style={{ color: "rgba(255,255,255,0.75)", fontWeight: 600 }}>Terms of Use</a>
        <span style={{ color: "rgba(255,255,255,0.35)" }}> · </span>
        <a href="https://foundco.app/privacy" target="_blank" rel="noreferrer" style={{ color: "rgba(255,255,255,0.75)", fontWeight: 600 }}>Privacy Policy</a>
      </p>
    </section>
  )
}
