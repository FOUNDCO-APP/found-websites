// Apple in-app subscriptions in the FoundCo iPhone app (FoundPurchasePlugin.swift).
// Does nothing on the website, the PWA, or app builds without the plugin.

export type ApplePlanProduct = {
  id: string
  name: string
  /** Apple's own price text, e.g. "$49.00". */
  price: string
  trialDays: number
  trialEligible: boolean
}

export type ApplePurchase = { productId: string; transactionId: string; originalTransactionId?: string; jws: string }

type PurchasePlugin = {
  products(options: { ids: string[] }): Promise<{ products: ApplePlanProduct[] }>
  purchase(options: { id: string; accountToken: string }): Promise<Partial<ApplePurchase> & { status: "purchased" | "pending" | "cancelled" }>
  restore(): Promise<{ purchases: ApplePurchase[] }>
  current(): Promise<{ purchases: ApplePurchase[] }>
  manage(): Promise<void>
  addListener(event: "transaction", handler: (data: ApplePurchase) => void): Promise<{ remove: () => void }>
}

export const APPLE_PLAN_PRODUCTS = {
  found: "app.foundco.starter.monthly",
  found_pro: "app.foundco.pro.monthly",
  found_business: "app.foundco.business.monthly",
} as const

// The plugin proxy answers to "then": never return it from an async function.
let box: { plugin: PurchasePlugin } | null = null

export function applePurchaseAvailable(): boolean {
  if (typeof window === "undefined") return false
  const headers = (window as unknown as { Capacitor?: { PluginHeaders?: { name: string }[] } }).Capacitor?.PluginHeaders
  return Array.isArray(headers) && headers.some(header => header.name === "FoundPurchase")
}

async function load(): Promise<{ plugin: PurchasePlugin } | null> {
  if (!applePurchaseAvailable()) return null
  if (box) return box
  try {
    const { registerPlugin } = await import("@capacitor/core")
    box = { plugin: registerPlugin<PurchasePlugin>("FoundPurchase") }
    return box
  } catch {
    return null
  }
}

export async function loadApplePlans(): Promise<ApplePlanProduct[] | null> {
  const loaded = await load()
  if (!loaded) return null
  try {
    const { products } = await loaded.plugin.products({ ids: Object.values(APPLE_PLAN_PRODUCTS) })
    return products
  } catch {
    return null
  }
}

/** Tells Found's server about an Apple purchase so the plan turns on. */
export async function confirmApplePurchase(purchase: { jws?: string; transactionId?: string }): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch("/api/apple/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jws: purchase.jws, transactionId: purchase.transactionId }),
    })
    const data = await response.json().catch(() => ({})) as { ok?: boolean; active?: boolean; error?: string }
    if (response.ok && data.ok && data.active === true) return { ok: true }
    return { ok: false, error: data.error || "We couldn't turn your plan on. Tap Restore Purchases to try again." }
  } catch {
    return { ok: false, error: "No connection. Tap Restore Purchases when you're back online." }
  }
}

export type BuyResult = { status: "active" } | { status: "pending" } | { status: "cancelled" } | { status: "error"; error: string }

export async function buyApplePlan(productId: string, companyId: string): Promise<BuyResult> {
  const loaded = await load()
  if (!loaded) return { status: "error", error: "Update FoundCo from the App Store to choose a plan here." }
  try {
    const result = await loaded.plugin.purchase({ id: productId, accountToken: companyId })
    if (result.status === "cancelled") return { status: "cancelled" }
    if (result.status === "pending") return { status: "pending" }
    const confirmed = await confirmApplePurchase(result)
    return confirmed.ok ? { status: "active" } : { status: "error", error: confirmed.error ?? "" }
  } catch (err) {
    const message = err instanceof Error && err.message ? err.message : "The purchase didn't go through."
    return { status: "error", error: message }
  }
}

export async function restoreApplePurchases(): Promise<{ status: "active" } | { status: "none" } | { status: "error"; error: string }> {
  const loaded = await load()
  if (!loaded) return { status: "none" }
  try {
    const { purchases } = await loaded.plugin.restore()
    if (!purchases.length) return { status: "none" }
    let lastError = ""
    for (const purchase of purchases) {
      const confirmed = await confirmApplePurchase(purchase)
      if (confirmed.ok) return { status: "active" }
      lastError = confirmed.error ?? ""
    }
    return { status: "error", error: lastError }
  } catch {
    return { status: "error", error: "Couldn't reach the App Store. Try again." }
  }
}

export async function openAppleManageSubscription(): Promise<boolean> {
  const loaded = await load()
  if (!loaded) return false
  try { await loaded.plugin.manage(); return true } catch { return false }
}

/** Renewals and purchases approved later (Ask to Buy). Returns an unsubscribe. */
export async function onAppleTransaction(handler: (purchase: ApplePurchase) => void): Promise<() => void> {
  const loaded = await load()
  if (!loaded) return () => {}
  try {
    const handle = await loaded.plugin.addListener("transaction", handler)
    return () => handle.remove()
  } catch {
    return () => {}
  }
}
