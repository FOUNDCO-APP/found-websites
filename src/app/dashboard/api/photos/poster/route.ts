import { resolveDashboardIdentity } from "@/lib/auth/getAuthUser"
import { getCompany } from "@/lib/dashboard/getCompany"
import { isVideoMedia } from "@/lib/mediaKind"
import { createAdminClient } from "@/lib/supabase/admin"
import { NextResponse } from "next/server"

const BUCKET = "company-assets"
const MAX_BYTES = 1024 * 1024
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Saves the still picture shown for a video in photo grids. Anyone who can upload to this
// business (owners and team members) can add one; it only ever replaces a video's own picture.
export async function POST(req: Request) {
  const identity = await resolveDashboardIdentity()
  if (!identity) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const company = await getCompany(identity.userId, identity.userEmail)
  if (!company) return NextResponse.json({ error: "No company" }, { status: 404 })

  const form = await req.formData().catch(() => null)
  const photoId = form?.get("photo_id")
  const file = form?.get("file")
  if (typeof photoId !== "string" || !UUID.test(photoId) || !(file instanceof Blob)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  if (file.size < 512 || file.size > MAX_BYTES || (file.type && file.type !== "image/jpeg")) {
    return NextResponse.json({ error: "Invalid picture" }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data: photo, error } = await admin.from("company_photos").select("id, url")
    .eq("id", photoId).eq("company_id", company.id).maybeSingle()
  if (error) return NextResponse.json({ error: "Could not save" }, { status: 503 })
  if (!photo || !isVideoMedia(photo.url)) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const path = `${company.id}/posters/${photoId}.jpg`
  const bucket = admin.storage.from(BUCKET)
  const { error: uploadError } = await bucket.upload(path, await file.arrayBuffer(), { contentType: "image/jpeg", upsert: true })
  if (uploadError) return NextResponse.json({ error: "Could not save" }, { status: 503 })
  // A version in the address so a replaced picture never shows the old cached one.
  const posterUrl = `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`
  const { error: updateError } = await admin.from("company_photos")
    .update({ poster_url: posterUrl, poster_path: path }).eq("id", photoId).eq("company_id", company.id)
  if (updateError) return NextResponse.json({ error: "Could not save" }, { status: 503 })
  return NextResponse.json({ poster_url: posterUrl })
}
