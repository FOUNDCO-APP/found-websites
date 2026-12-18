import { NextResponse } from "next/server"
import { resolveDashboardIdentity } from "@/lib/auth/getAuthUser"
import { getCompany, requireOwnerAccess } from "@/lib/dashboard/getCompany"
import { decodeApplePayload, syncAppleSubscription } from "@/lib/server/appleIap"

// The FoundCo iPhone app calls this right after an Apple purchase or a
// Restore Purchases. Found looks the subscription up at Apple and turns the
// plan on for the business the owner is signed in to.

const MESSAGES: Record<string, string> = {
  not_configured: "Apple payments aren't set up yet. Text us and we'll help.",
  not_found: "We couldn't find that purchase with Apple yet. Wait a moment and tap Restore Purchases.",
  wrong_app: "That purchase isn't for FoundCo.",
  no_business: "We couldn't match that purchase to this business. Text us and we'll fix it.",
  other_business: "Your Apple subscription is already used by another business. To add a plan for this one, use foundco.app.",
  has_card_plan: "This business already has a plan.",
  sandbox_business: "Test purchases are available on designated FoundCo test businesses only.",
  environment_conflict: "This business already has a subscription from a different Apple environment.",
  apple_unavailable: "Apple is temporarily unavailable. Tap Restore Purchases to try again.",
  save_failed: "We couldn't save your plan. Tap Restore Purchases to try again.",
}

export async function POST(req: Request) {
  const identity = await resolveDashboardIdentity()
  if (!identity) return NextResponse.json({ error: "Sign in first" }, { status: 401 })
  const company = await getCompany(identity.userId, identity.userEmail)
  if (!company) return NextResponse.json({ error: "No business" }, { status: 404 })
  if (!(await requireOwnerAccess(identity.userId, identity.userEmail, company))) {
    return NextResponse.json({ error: "Only the owner can change the plan." }, { status: 403 })
  }

  let body: { jws?: unknown; transactionId?: unknown }
  try { body = await req.json() } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }) }
  const decoded = decodeApplePayload<{ transactionId?: string; environment?: string }>(body.jws)
  const transactionId = String(decoded?.transactionId ?? body.transactionId ?? "")
  if (!transactionId) return NextResponse.json({ error: MESSAGES.not_found }, { status: 400 })

  const result = await syncAppleSubscription(transactionId, {
    companyId: company.id,
    environment: decoded?.environment === "Sandbox" ? "Sandbox" : undefined,
  })
  if (!result.ok) return NextResponse.json({ error: MESSAGES[result.reason], reason: result.reason }, { status: 409 })
  return NextResponse.json({ ok: true, active: result.active, plan: result.plan })
}
