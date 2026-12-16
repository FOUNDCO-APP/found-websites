import { requireDashboardAddonAccess } from "@/lib/dashboard/entitlements"
import { recordCustomerActivity } from "@/lib/customerActivity"
import { normalizeAddressText } from "@/lib/addressNormalization"
import { NextResponse } from "next/server"

type Params = { params: Promise<{ id: string }> }

function calcTotals(items: { quantity: number; unit_price: number }[], taxRate: number) {
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const taxAmount = Math.round(subtotal * taxRate * 100) / 100
  return { subtotal: Math.round(subtotal * 100) / 100, taxAmount, total: Math.round((subtotal + taxAmount) * 100) / 100 }
}

export async function GET(req: Request, { params }: Params) {
  const { id } = await params
  const guard = await requireDashboardAddonAccess("quote_payments")
  if (!guard.ok) return guard.response
  const { admin, company } = guard
  const { data } = await admin
    .from("estimates")
    .select("*, estimate_line_items(id, sort_order, description, detail, quantity, unit, unit_price, category, ai_generated)")
    .eq("id", id)
    .eq("company_id", company.id)
    .single()

  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const sorted = { ...data, estimate_line_items: [...(data.estimate_line_items ?? [])].sort((a, b) => a.sort_order - b.sort_order) }
  return NextResponse.json({ estimate: sorted })
}

export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params
  const guard = await requireDashboardAddonAccess("quote_payments")
  if (!guard.ok) return guard.response
  const { company } = guard

  const body = await req.json()
  const { client_name, client_first_name, client_last_name, client_company, client_phone, client_email, title, property_address, status, payment_status, accepted_payment_choice, accepted_pay_later_at, payment_link_sent_at, line_items, add_line_item, expected_line_ids, tax_rate, sent_at, accepted_at, job_id, scope, measurements, show_photos } = body

  const { admin } = guard
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (client_name !== undefined) updates.client_name = client_name?.trim() || null
  if (client_first_name !== undefined) updates.client_first_name = client_first_name?.trim() || null
  if (client_last_name !== undefined) updates.client_last_name = client_last_name?.trim() || null
  if (client_company !== undefined) updates.client_company = client_company?.trim() || null
  if (client_phone !== undefined) updates.client_phone = client_phone?.trim() || null
  if (client_email !== undefined) updates.client_email = client_email?.trim() || null
  if (title !== undefined) updates.title = title?.trim() || null
  if (property_address !== undefined) updates.property_address = normalizeAddressText(property_address) || null
  if (status !== undefined) updates.status = status
  if (payment_status !== undefined) updates.payment_status = payment_status
  if (accepted_payment_choice !== undefined) updates.accepted_payment_choice = accepted_payment_choice
  if (accepted_pay_later_at !== undefined) updates.accepted_pay_later_at = accepted_pay_later_at
  if (payment_link_sent_at !== undefined) updates.payment_link_sent_at = payment_link_sent_at
  if (sent_at !== undefined) updates.sent_at = sent_at
  if (accepted_at !== undefined) updates.accepted_at = accepted_at
  if (job_id !== undefined) updates.job_id = job_id || null
  if (scope !== undefined) updates.scope = typeof scope === "string" ? scope.trim().slice(0, 4000) || null : null
  if (measurements !== undefined) updates.measurements = typeof measurements === "string" ? measurements.trim().slice(0, 1000) || null : null
  if (show_photos !== undefined) updates.show_photos = Boolean(show_photos)

  // The estimate must belong to this business before any line changes.
  const { data: owned } = await admin.from("estimates").select("id, tax_rate").eq("id", id).eq("company_id", company.id).maybeSingle()
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const toRow = (item: Record<string, unknown>, sortOrder: number) => ({
    description: String(item.description ?? ""),
    detail: item.detail ? String(item.detail).trim().slice(0, 1000) || null : null,
    quantity: Number(item.quantity ?? 1),
    unit: item.unit ? String(item.unit) : null,
    unit_price: Number(item.unit_price ?? 0),
    category: item.category ? String(item.category) : null,
    ai_generated: Boolean(item.ai_generated ?? false),
    sort_order: sortOrder,
    estimate_id: id,
  })

  const { data: currentRows, error: currentError } = await admin
    .from("estimate_line_items")
    .select("id, quantity, unit_price, sort_order")
    .eq("estimate_id", id)
  if (currentError) return NextResponse.json({ error: currentError.message }, { status: 500 })
  const current = currentRows ?? []
  let finalRows: { quantity: number; unit_price: number }[] = current
  let linesChanged = false

  if (add_line_item !== undefined && add_line_item !== null) {
    // Add one line to whatever is already saved; never replaces existing work.
    const nextOrder = current.reduce((max, r) => Math.max(max, Number(r.sort_order) || 0), -1) + 1
    const row = toRow(add_line_item as Record<string, unknown>, nextOrder)
    const { error: insertError } = await admin.from("estimate_line_items").insert(row)
    if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 })
    finalRows = [...current, row]
    linesChanged = true
  } else if (line_items !== undefined) {
    // Replacing the whole list is only allowed if the phone saw the lines that are saved now.
    const expected = Array.isArray(expected_line_ids) ? expected_line_ids.map(String).sort() : null
    const actual = current.map(r => String(r.id)).sort()
    if (!expected || expected.length !== actual.length || expected.some((v, i) => v !== actual[i])) {
      return NextResponse.json({ error: "This estimate changed. Close it and open it again.", code: "lines_changed" }, { status: 409 })
    }
    const rows = (line_items as Record<string, unknown>[]).map((item, i) => toRow(item, i))
    // Add the new lines first, then remove the old ones, so a failure never leaves the estimate empty.
    if (rows.length > 0) {
      const { error: insertError } = await admin.from("estimate_line_items").insert(rows)
      if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 })
    }
    if (actual.length > 0) {
      const { error: deleteError } = await admin.from("estimate_line_items").delete().in("id", actual)
      if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 500 })
    }
    finalRows = rows
    linesChanged = true
  }

  if (linesChanged || tax_rate !== undefined) {
    const taxRate = tax_rate !== undefined ? Number(tax_rate) : Number(owned.tax_rate) || 0
    const { subtotal, taxAmount, total } = calcTotals(finalRows, taxRate)
    updates.subtotal = subtotal
    updates.tax_rate = taxRate
    updates.tax_amount = taxAmount
    updates.total = total
  }

  const { data, error } = await admin.from("estimates").update(updates).eq("id", id).eq("company_id", company.id).select("*, estimate_line_items(id, sort_order, description, detail, quantity, unit, unit_price, category, ai_generated)").single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await recordCustomerActivity({
    eventType: "estimate_updated",
    pathname: "/dashboard/estimates",
    metadata: { estimate_id: id, status: data.status, line_items_updated: linesChanged },
  })
  const sortedLines = [...(data.estimate_line_items ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  return NextResponse.json({ estimate: { ...data, estimate_line_items: sortedLines } })
}

export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params
  const guard = await requireDashboardAddonAccess("quote_payments")
  if (!guard.ok) return guard.response
  const { admin, company } = guard
  await admin.from("estimates").delete().eq("id", id).eq("company_id", company.id)
  await recordCustomerActivity({
    eventType: "estimate_deleted",
    pathname: "/dashboard/estimates",
    metadata: { estimate_id: id },
  })
  return NextResponse.json({ success: true })
}
