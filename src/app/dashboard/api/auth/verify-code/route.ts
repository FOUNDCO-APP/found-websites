import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/security/rateLimit"
import { getAllCompanies } from "@/lib/dashboard/getCompany"
import { createAdminClient } from "@/lib/supabase/admin"
import { getRestorableCompanies } from "@/lib/accountDeletion"

// Signs an owner in with the one-time code from their Found email, so the
// whole sign-in (and forgot-password) flow stays inside the app instead of
// bouncing out to Safari through the email link.
export async function POST(req: NextRequest) {
  try {
    const { email, code } = await req.json()
    const normalizedEmail = String(email ?? "").toLowerCase().trim()
    const token = String(code ?? "").replace(/\D/g, "")

    if (!normalizedEmail.includes("@") || token.length < 6 || token.length > 10) {
      return NextResponse.json({ error: "Enter the code from your email." }, { status: 400 })
    }

    const ipLimit = checkPublicRateLimit(req, { key: "login-code-ip", limit: 30, windowMs: 15 * 60 * 1000 })
    if (!ipLimit.allowed) return rateLimitResponse(ipLimit)

    const limit = checkPublicRateLimit(req, { key: `login-code:${normalizedEmail}`, limit: 8, windowMs: 15 * 60 * 1000 })
    if (!limit.allowed) return rateLimitResponse(limit)

    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              try { cookieStore.set(name, value, options) } catch {}
            })
          },
        },
      }
    )

    const { data, error } = await supabase.auth.verifyOtp({ email: normalizedEmail, token, type: "email" })
    if (error || !data.user) {
      return NextResponse.json(
        { error: "That code didn't work. Check it, or send a new one." },
        { status: 401 }
      )
    }

    const companies = await getAllCompanies(data.user.id, data.user.email ?? normalizedEmail)
    // An account set to be deleted can still sign in within 30 days to restore it.
    const restorable = companies.length === 0
      ? await getRestorableCompanies(createAdminClient(), data.user.id, (data.user.email ?? normalizedEmail).toLowerCase())
      : []
    if (companies.length === 0 && restorable.length === 0) {
      await supabase.auth.signOut()
      return NextResponse.json({ error: "No business found for this account." }, { status: 403 })
    }

    return NextResponse.json({ ok: true })
  } catch {
    console.error("[verify-code] request failed")
    return NextResponse.json({ error: "Couldn't connect. Please try again." }, { status: 500 })
  }
}
