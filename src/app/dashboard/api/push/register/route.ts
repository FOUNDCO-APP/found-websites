import { NextResponse } from "next/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { getAuthUser } from "@/lib/auth/getAuthUser"

// The FoundCo app sends its iPhone push token here after the owner turns on
// alerts. The device is tied to the signed-in person, so it gets alerts for
// every business they own. DELETE turns alerts off for this phone.

function admin() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

function cleanToken(value: unknown): string | null {
  if (typeof value !== "string") return null
  const token = value.trim().toLowerCase()
  return /^[0-9a-f]{32,200}$/.test(token) ? token : null
}

export async function POST(req: Request) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 })
  let body: { token?: unknown }
  try { body = await req.json() } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }) }
  const token = cleanToken(body.token)
  if (!token) return NextResponse.json({ error: "Invalid token" }, { status: 400 })

  const { error } = await admin().from("push_devices").upsert({
    token,
    platform: "ios",
    user_id: user.id,
    user_email: user.email?.toLowerCase() ?? null,
    last_seen_at: new Date().toISOString(),
    disabled_at: null,
  }, { onConflict: "token" })
  if (error) return NextResponse.json({ error: "Could not save" }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 })
  let body: { token?: unknown }
  try { body = await req.json() } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }) }
  const token = cleanToken(body.token)
  if (!token) return NextResponse.json({ error: "Invalid token" }, { status: 400 })
  await admin().from("push_devices").update({ disabled_at: new Date().toISOString() }).eq("token", token).eq("user_id", user.id)
  return NextResponse.json({ ok: true })
}
