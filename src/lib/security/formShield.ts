import "server-only"
import { createHmac } from "node:crypto"
import { checkBotId } from "botid/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { clientIp } from "@/lib/security/rateLimit"

// Public form protection (approved Dec 15). Every website form runs through this
// before Found saves anything or sends any email, push or auto-reply.
//
// - "allow": a real visitor within normal limits. Save and notify as usual.
// - "hold":  probably a bot or a flood. Save it quietly to "Held as spam" (owners can
//            let it through), send nothing, and show the visitor a normal thank-you
//            so bots learn nothing.
// - "block": the same visitor hammering Found. Save nothing; ask them to wait.
//
// Two layers: Vercel BotID (invisible check that a real browser filled the form)
// and a shared count in the database that holds across every Vercel server.

export type FormKind = "lead" | "reservation" | "booking" | "subscribe"

export type ShieldVerdict = {
  verdict: "allow" | "hold" | "block"
  reasons: string[]
}

type HeaderBag = { get(name: string): string | null }

// Limits per hour unless noted. Real customers rarely send more than one or two.
const LIMITS = {
  ipPerBusinessHour: 3,  // same visitor, same business
  ipHour: 8,             // same visitor across every Found site
  ipHourBlock: 30,       // past this, stop saving anything from that visitor
  businessHour: 15,      // everything a single business receives
  businessDay: 60,
}

function ipHash(ip: string) {
  const secret = process.env.FORM_SHIELD_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "found-form-shield"
  return createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32)
}

async function botVerdict(): Promise<string | null> {
  // Only Vercel's live servers can run the check; locally it always says "human".
  if (process.env.NODE_ENV !== "production") return null
  try {
    const result = await checkBotId()
    if (result.isBot && !result.isVerifiedBot) return "failed invisible bot check"
    return null
  } catch (error) {
    // A broken check must never lose a real customer: count it, don't hold for it.
    console.error("[formShield] bot check error:", error instanceof Error ? error.message : error)
    return null
  }
}

export async function shieldPublicForm(
  headers: HeaderBag,
  { companyId, kind }: { companyId: string | null; kind: FormKind },
): Promise<ShieldVerdict> {
  const reasons: string[] = []

  const bot = await botVerdict()
  if (bot) reasons.push(bot)

  const ip = clientIp(headers)
  try {
    const admin = createAdminClient()
    const { data, error } = await admin.rpc("form_shield_hit", {
      p_company_id: companyId,
      p_ip_hash: ipHash(ip),
      p_kind: kind,
    })
    if (error) throw new Error(error.message)
    const counts = (Array.isArray(data) ? data[0] : data) as
      | { ip_company_hour: number; ip_hour: number; company_hour: number; company_day: number }
      | undefined
    if (counts) {
      if (counts.ip_hour > LIMITS.ipHourBlock) return { verdict: "block", reasons: ["visitor flooding forms"] }
      if (counts.ip_company_hour > LIMITS.ipPerBusinessHour) reasons.push("same visitor sent too many requests")
      if (counts.ip_hour > LIMITS.ipHour) reasons.push("same visitor filling many sites")
      if (counts.company_hour > LIMITS.businessHour) reasons.push("unusual burst of requests")
      if (counts.company_day > LIMITS.businessDay) reasons.push("unusual number of requests today")
    }
  } catch (error) {
    // Database hiccup: fall back to the per-server limit the caller still runs.
    console.error("[formShield] count error:", error instanceof Error ? error.message : error)
  }

  return { verdict: reasons.length ? "hold" : "allow", reasons }
}
