import { NextResponse } from "next/server"
import { decodeApplePayload, syncAppleSubscription } from "@/lib/server/appleIap"

// App Store Server Notifications (version 2). Apple calls this when a
// subscription renews, is canceled, fails to bill, is refunded or changes
// plan. The notice is only a nudge: Found reads which subscription it is
// about, then asks Apple directly for the real state. A made-up notice can
// only make Found re-check a real subscription.
// Set in App Store Connect > FoundCo > App Information, for both Production
// and Sandbox: https://foundco.app/api/apple/notifications

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  let body: { signedPayload?: unknown }
  try { body = await req.json() } catch { return NextResponse.json({ ok: true }) }
  const notice = decodeApplePayload<{ notificationType?: string; data?: { environment?: string; signedTransactionInfo?: string } }>(body.signedPayload)
  const transaction = decodeApplePayload<{ originalTransactionId?: string; transactionId?: string }>(notice?.data?.signedTransactionInfo)
  const transactionId = String(transaction?.originalTransactionId ?? transaction?.transactionId ?? "")
  if (!transactionId) return NextResponse.json({ ok: true })

  const result = await syncAppleSubscription(transactionId, {
    environment: notice?.data?.environment === "Sandbox" ? "Sandbox" : undefined,
  })
  if (!result.ok) {
    console.error("[apple notifications]", notice?.notificationType, result.reason)
    // Ask Apple to send it again only when the failure is on Found's side.
    if (result.reason === "save_failed" || result.reason === "not_configured" || result.reason === "apple_unavailable") {
      return NextResponse.json({ ok: false }, { status: 503 })
    }
  }
  return NextResponse.json({ ok: true })
}
