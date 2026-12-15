import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/security/rateLimit"
import { shieldPublicForm } from "@/lib/security/formShield"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      company_id, name, email, phone,
      birthday_month, birthday_day,
      anniversary_month, anniversary_day,
      pet_name, pet_birthday_month, pet_birthday_day,
    } = body

    if (!company_id || !name || (!email && !phone)) {
      return NextResponse.json({ error: "Name and at least one of email or phone are required." }, { status: 400 })
    }

    const limit = checkPublicRateLimit(req, { key: `subscribe:${company_id}`, limit: 8, windowMs: 10 * 60 * 1000 })
    if (!limit.allowed) return rateLimitResponse(limit)

    // Bots and floods get a normal-looking answer but are never added to the list.
    const shield = await shieldPublicForm(req.headers, { companyId: String(company_id), kind: "subscribe" })
    if (shield.verdict !== "allow") return NextResponse.json({ success: true })

    const admin = createAdminClient()

    // Check suppression list
    if (email) {
      const { data: suppressed } = await admin
        .from("contact_suppressions")
        .select("id")
        .eq("company_id", company_id)
        .eq("email", email.toLowerCase().trim())
        .maybeSingle()
      if (suppressed) {
        return NextResponse.json({ error: "This email has been unsubscribed." }, { status: 409 })
      }
    }

    const emailValue = email?.toLowerCase().trim() || null
    const phoneValue = phone?.trim() || null

    const contactData: Record<string, unknown> = {
      company_id,
      name: name.trim(),
      phone: phoneValue,
      email: emailValue,
      source: "subscribe_page",
      email_subscribed: true,
      sms_subscribed: true,
      updated_at: new Date().toISOString(),
    }
    if (birthday_month) contactData.birthday_month = Number(birthday_month)
    if (birthday_day) contactData.birthday_day = Number(birthday_day)
    if (anniversary_month) contactData.anniversary_month = Number(anniversary_month)
    if (anniversary_day) contactData.anniversary_day = Number(anniversary_day)
    if (pet_name) contactData.pet_name = pet_name.trim()
    if (pet_birthday_month) contactData.pet_birthday_month = Number(pet_birthday_month)
    if (pet_birthday_day) contactData.pet_birthday_day = Number(pet_birthday_day)

    if (emailValue) {
      const { data: existingRows, error: lookupError } = await admin
        .from("contacts")
        .select("id")
        .eq("company_id", company_id)
        .eq("email", emailValue)
        .limit(1)

      if (lookupError) {
        console.error("[subscribe] lookup error:", lookupError)
        return NextResponse.json({ error: "Could not save this signup." }, { status: 500 })
      }

      const existing = existingRows?.[0]
      const { error } = existing
        ? await admin.from("contacts").update(contactData).eq("id", existing.id)
        : await admin.from("contacts").insert(contactData)

      if (error) {
        console.error("[subscribe] save error:", error)
        return NextResponse.json({ error: "Could not save this signup." }, { status: 500 })
      }
    } else {
      const { error } = await admin.from("contacts").insert(contactData)
      if (error) {
        console.error("[subscribe] insert error:", error)
        return NextResponse.json({ error: "Could not save this signup." }, { status: 500 })
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("[subscribe] error:", err)
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
