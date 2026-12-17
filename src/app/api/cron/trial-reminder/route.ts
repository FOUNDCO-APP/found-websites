import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import Stripe from "stripe"
import { sendTrialEndingEmailOnce } from "@/lib/activationEmails"

// Daily: email owners on a Found free trial about 3 days before the first
// charge. Only companies that started the standard free trial
// (free_trial_days set at activation) - never admin-arranged deferrals.
export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Missing Stripe key" }, { status: 500 })

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  const now = Date.now()

  const { data: companies, error } = await supabase
    .from("companies")
    .select("id, name, slug, email, stripe_customer_id, trial_ends_at")
    .is("retired_at", null)
    .eq("subscription_status", "trialing")
    .not("free_trial_days", "is", null)
    .is("free_trial_reminder_sent_at", null)
    .not("stripe_customer_id", "is", null)
    .gt("trial_ends_at", new Date(now).toISOString())
    .lte("trial_ends_at", new Date(now + 3.5 * 24 * 60 * 60 * 1000).toISOString())
    .limit(50)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let sent = 0
  const skipped: Record<string, number> = {}
  for (const company of companies ?? []) {
    const result = await (async () => {
      const subs = await stripe.subscriptions.list({ customer: company.stripe_customer_id as string, status: "trialing", limit: 5 })
      const sub = subs.data.find((s) => s.metadata?.company_id === company.id) ?? subs.data[0]
      if (!sub) return { sent: false, reason: "no_trialing_subscription" }
      return sendTrialEndingEmailOnce(supabase as any, company, sub as any)
    })().catch((err) => {
      console.error("[cron/trial-reminder] error:", err)
      return { sent: false, reason: "error" }
    })
    if (result.sent) sent++
    else skipped[result.reason ?? "unknown"] = (skipped[result.reason ?? "unknown"] ?? 0) + 1
  }

  return NextResponse.json({ ok: true, checked: companies?.length ?? 0, sent, skipped })
}
