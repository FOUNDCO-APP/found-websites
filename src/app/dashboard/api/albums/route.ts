import { resolveDashboardIdentity } from "@/lib/auth/getAuthUser"
import { getCompany, requireOwnerAccess } from "@/lib/dashboard/getCompany"
import { recordCustomerActivity } from "@/lib/customerActivity"
import { normalizeAddressText } from "@/lib/addressNormalization"
import { createAdminClient } from "@/lib/supabase/admin"
import { NextResponse } from "next/server"
import { StockPhotoPlacementError } from "@/lib/stockPhotoPlacement"
import { assertStockAlbumPublication } from "@/lib/stockPhotoPublication"

function toSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60)
}

async function uniqueAlbumSlug(admin: ReturnType<typeof createAdminClient>, companyId: string, name: string, exceptId?: string) {
  const base = toSlug(name) || "album"
  const { data: existing } = await admin
    .from("photo_albums")
    .select("id, slug")
    .eq("company_id", companyId)
    .like("slug", `${base}%`)

  const taken = new Set(
    (existing ?? [])
      .filter(row => row.id !== exceptId)
      .map(row => row.slug)
  )

  if (!taken.has(base)) return base

  let index = 2
  while (taken.has(`${base}-${index}`)) index += 1
  return `${base}-${index}`
}

type AlbumRow = {
  id: string
  name: string
  slug: string
  album_type?: string | null
  customer_name?: string | null
  customer_phone?: string | null
  customer_email?: string | null
  service_address?: string | null
  cover_photo_id?: string | null
  notes?: string | null
  notes_overview?: string | null
  notes_materials?: string | null
  notes_measurements?: string | null
  notes_labor?: string | null
  notes_follow_up?: string | null
  show_address_public?: boolean | null
  show_on_website_gallery?: boolean | null
  created_at: string
}

export async function GET() {
  const identity = await resolveDashboardIdentity()
  if (!identity) return NextResponse.json({ albums: [] }, { status: 401 })
  const company = await getCompany(identity.userId, identity.userEmail)
  if (!company) return NextResponse.json({ albums: [] })

  const admin = createAdminClient()
  const structuredSelect = "id, name, slug, album_type, customer_name, customer_phone, customer_email, service_address, cover_photo_id, notes, notes_overview, notes_materials, notes_measurements, notes_labor, notes_follow_up, show_address_public, show_on_website_gallery, created_at"
  const legacySelect = "id, name, slug, album_type, customer_name, customer_phone, customer_email, service_address, cover_photo_id, notes, show_address_public, created_at"
  let { data, error }: { data: AlbumRow[] | null; error: { message: string } | null } = await admin
    .from("photo_albums")
    .select(structuredSelect)
    .eq("company_id", company.id)
    .order("created_at", { ascending: false })

  if (error) {
    const fallback = await admin
      .from("photo_albums")
      .select(legacySelect)
      .eq("company_id", company.id)
      .order("created_at", { ascending: false })
    data = fallback.data
  }

  const albumIds = (data ?? []).map((a: { id: string }) => a.id)
  let latestMap: Record<string, string> = {}
  let coverPhotoMap: Record<string, string> = {}
  if (albumIds.length > 0) {
    const { data: recent } = await admin
      .from("company_photos")
      .select("album_id, url")
      .eq("company_id", company.id)
      .in("album_id", albumIds)
      .order("created_at", { ascending: false })
      .limit(albumIds.length * 2)
    for (const c of (recent ?? [])) {
      if (c.album_id && !latestMap[c.album_id]) latestMap[c.album_id] = c.url
    }

    const coverPhotoIds = (data ?? [])
      .map((a: AlbumRow) => a.cover_photo_id)
      .filter((id): id is string => !!id)
    if (coverPhotoIds.length > 0) {
      const { data: covers } = await admin
        .from("company_photos")
        .select("id, url")
        .in("id", coverPhotoIds)
      for (const c of (covers ?? [])) coverPhotoMap[c.id] = c.url
    }
  }

  // Prefer the owner's explicitly chosen cover photo; fall back to the most
  // recently uploaded photo in the album when no cover has been set yet.
  const albums = (data ?? []).map((a: AlbumRow) => ({
    ...a,
    cover_url: (a.cover_photo_id && coverPhotoMap[a.cover_photo_id]) || latestMap[a.id] || null,
  }))

  return NextResponse.json({ albums })
}

export async function POST(req: Request) {
  const identity = await resolveDashboardIdentity()
  if (!identity) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const company = await getCompany(identity.userId, identity.userEmail)
  if (!company) return NextResponse.json({ error: "No company" }, { status: 404 })
  if (!(await requireOwnerAccess(identity.userId, identity.userEmail, company))) {
    return NextResponse.json({ error: "Not available for your account" }, { status: 403 })
  }

  const { name, album_type, customer_name, customer_phone, customer_email, service_address, cover_photo_id, notes, notes_overview, notes_materials, notes_measurements, notes_labor, notes_follow_up, show_on_website_gallery } = await req.json()
  if (!name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 })

  const admin = createAdminClient()
  const slug = await uniqueAlbumSlug(admin, company.id, name)
  const isJobAlbum = album_type === "job"

  const insertPayload = {
    company_id: company.id,
    name: name.trim(),
    slug,
    album_type: isJobAlbum ? "job" : "album",
    customer_name: customer_name?.trim() || null,
    customer_phone: customer_phone?.trim() || null,
    customer_email: customer_email?.trim() || null,
    service_address: normalizeAddressText(service_address) || null,
    cover_photo_id: cover_photo_id || null,
    notes: notes?.trim() || null,
    notes_overview: notes_overview?.trim() || null,
    notes_materials: notes_materials?.trim() || null,
    notes_measurements: notes_measurements?.trim() || null,
    notes_labor: notes_labor?.trim() || null,
    notes_follow_up: notes_follow_up?.trim() || null,
    show_on_website_gallery: typeof show_on_website_gallery === "boolean" ? show_on_website_gallery : !isJobAlbum,
  }

  let insertResult: { data: AlbumRow | null; error: { message: string } | null } = await admin
    .from("photo_albums")
    .insert(insertPayload)
    .select()
    .single()

  if (insertResult.error?.message.includes("show_on_website_gallery") || insertResult.error?.message.includes("notes_overview")) {
    const { show_on_website_gallery: _unusedGallery, notes_overview: _unusedOverview, notes_materials: _unusedMaterials, notes_measurements: _unusedMeasurements, notes_labor: _unusedLabor, notes_follow_up: _unusedFollowUp, ...legacyPayload } = insertPayload
    insertResult = await admin
      .from("photo_albums")
      .insert(legacyPayload)
      .select()
      .single()
  }

  const { data, error } = insertResult
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await recordCustomerActivity({
    eventType: "photo_album_created",
    pathname: "/dashboard/photos",
    metadata: { album_id: data?.id, album_type: data?.album_type },
  })
  return NextResponse.json({ album: data })
}

export async function PATCH(req: Request) {
  const identity = await resolveDashboardIdentity()
  if (!identity) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const company = await getCompany(identity.userId, identity.userEmail)
  if (!company) return NextResponse.json({ error: "No company" }, { status: 404 })
  if (!(await requireOwnerAccess(identity.userId, identity.userEmail, company))) {
    return NextResponse.json({ error: "Not available for your account" }, { status: 403 })
  }

  const body = await req.json()
  const { id, name, customer_name, customer_phone, customer_email, service_address, cover_photo_id, notes, notes_overview, notes_materials, notes_measurements, notes_labor, notes_follow_up, show_address_public, show_on_website_gallery } = body
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const admin = createAdminClient()
  const updates: Record<string, string | boolean | null> = {}

  if (typeof name === "string") {
    const nextName = name.trim()
    if (!nextName) return NextResponse.json({ error: "Name required" }, { status: 400 })
    updates.name = nextName
    updates.slug = await uniqueAlbumSlug(admin, company.id, nextName, id)
  }

  if ("customer_name" in body) updates.customer_name = typeof customer_name === "string" && customer_name.trim() ? customer_name.trim() : null
  if ("customer_phone" in body) updates.customer_phone = typeof customer_phone === "string" && customer_phone.trim() ? customer_phone.trim() : null
  if ("customer_email" in body) updates.customer_email = typeof customer_email === "string" && customer_email.trim() ? customer_email.trim() : null
  if ("service_address" in body) updates.service_address = normalizeAddressText(service_address) || null
  if ("cover_photo_id" in body) updates.cover_photo_id = typeof cover_photo_id === "string" && cover_photo_id.trim() ? cover_photo_id.trim() : null
  if ("notes" in body) updates.notes = typeof notes === "string" && notes.trim() ? notes.trim() : null
  if ("notes_overview" in body) updates.notes_overview = typeof notes_overview === "string" && notes_overview.trim() ? notes_overview.trim() : null
  if ("notes_materials" in body) updates.notes_materials = typeof notes_materials === "string" && notes_materials.trim() ? notes_materials.trim() : null
  if ("notes_measurements" in body) updates.notes_measurements = typeof notes_measurements === "string" && notes_measurements.trim() ? notes_measurements.trim() : null
  if ("notes_labor" in body) updates.notes_labor = typeof notes_labor === "string" && notes_labor.trim() ? notes_labor.trim() : null
  if ("notes_follow_up" in body) updates.notes_follow_up = typeof notes_follow_up === "string" && notes_follow_up.trim() ? notes_follow_up.trim() : null
  if ("show_address_public" in body) updates.show_address_public = !!show_address_public
  if ("show_on_website_gallery" in body) updates.show_on_website_gallery = !!show_on_website_gallery

  if (Object.keys(updates).length === 0) return NextResponse.json({ error: "No updates" }, { status: 400 })

  if (updates.show_on_website_gallery === true) {
    try { await assertStockAlbumPublication(admin, company.id, id) }
    catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "Could not verify the album photos." }, { status: error instanceof StockPhotoPlacementError ? 403 : 500 })
    }
  }

  const { data, error } = await admin
    .from("photo_albums")
    .update(updates)
    .eq("id", id)
    .eq("company_id", company.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await recordCustomerActivity({
    eventType: "photo_album_updated",
    pathname: "/dashboard/photos",
    metadata: { album_id: data?.id },
  })
  return NextResponse.json({ album: data })
}

export async function DELETE(req: Request) {
  const identity = await resolveDashboardIdentity()
  if (!identity) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const company = await getCompany(identity.userId, identity.userEmail)
  if (!company) return NextResponse.json({ error: "No company" }, { status: 404 })
  if (!(await requireOwnerAccess(identity.userId, identity.userEmail, company))) {
    return NextResponse.json({ error: "Not available for your account" }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "No id" }, { status: 400 })

  const admin = createAdminClient()
  // Deleting a project never deletes photos or estimates: move them out first
  // so they stay in the library, whatever the database's foreign-key rule is.
  const { error: photosError } = await admin.from("company_photos").update({ album_id: null }).eq("album_id", id).eq("company_id", company.id)
  if (photosError) return NextResponse.json({ error: "Couldn't move the photos out. Nothing was deleted." }, { status: 500 })
  const { error: estimatesError } = await admin.from("estimates").update({ job_id: null }).eq("job_id", id).eq("company_id", company.id)
  if (estimatesError) return NextResponse.json({ error: "Couldn't unlink the estimate. Nothing was deleted." }, { status: 500 })
  await admin.from("photo_albums").delete().eq("id", id).eq("company_id", company.id)

  await recordCustomerActivity({
    eventType: "photo_album_deleted",
    pathname: "/dashboard/photos",
    metadata: { album_id: id },
  })
  return NextResponse.json({ success: true })
}
