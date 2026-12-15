import { ImageResponse } from "next/og"
import sharp from "sharp"
import { getCompanyBySlug, getCompanyByDomain } from "@/lib/company"
import { createAdminClient } from "@/lib/supabase/admin"
import { isVideoMedia } from "@/lib/mediaKind"
import { resolveStockPhoto } from "@/lib/stockPhotoLibrary"
import { isSecurityGuardIndustry } from "@/lib/industryDetection"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

type AlbumRow = {
  id: string
  name: string
  slug: string
  album_type?: string | null
}

function albumSlugFromName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60)
}

async function findAlbum(admin: ReturnType<typeof createAdminClient>, companyId: string, albumSlug: string): Promise<AlbumRow | null> {
  // OG previews do not need customer names or addresses, even for published albums.
  const select = "id, name, slug, album_type"

  const direct = await admin
    .from("photo_albums")
    .select(select)
    .eq("company_id", companyId)
    .or("show_on_website_gallery.eq.true,album_type.eq.job")
    .eq("slug", albumSlug)
    .maybeSingle<AlbumRow>()

  if (direct.error) return null
  if (direct.data) return direct.data as AlbumRow

  const matches = await admin
    .from("photo_albums")
    .select(select)
    .eq("company_id", companyId)
    .or("show_on_website_gallery.eq.true,album_type.eq.job")

  if (matches.error) return null
  const rows = (matches.data ?? []) as unknown as AlbumRow[]
  return rows.find(row => albumSlugFromName(row.name) === albumSlug) ?? null
}

// Phone photos are stored sideways with a "turn upright" tag (EXIF) that the
// card renderer ignores. Turn the photo upright and crop it to the card first.
async function uprightCover(url: string): Promise<string> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return url
    const jpeg = await sharp(Buffer.from(await res.arrayBuffer()), { failOn: "none" })
      .rotate()
      .resize(size.width, size.height, { fit: "cover" })
      .jpeg({ quality: 82 })
      .toBuffer()
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`
  } catch {
    return url
  }
}

function neutralPreview() {
  return new ImageResponse(
    <div style={{ width: 1200, height: 630, background: "#080A09", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, fontWeight: 800 }}>
      Found
    </div>,
    { ...size },
  )
}

export default async function AlbumOgImage({ params }: { params: Promise<{ slug: string; album: string }> }) {
  const { slug, album: albumSlug } = await params
  const company = slug.startsWith("__domain__")
    ? await getCompanyByDomain(slug.replace("__domain__", ""))
    : await getCompanyBySlug(slug)

  if (!company) return neutralPreview()

  const admin = createAdminClient()
  const album = await findAlbum(admin, company.id, albumSlug)
  if (!album) return neutralPreview()
  const logo = company.logo_white_url || company.logo_url

  const photosResult = await admin
      .from("company_photos")
      .select("url")
      .eq("company_id", company.id)
      .eq("album_id", album.id)
      .order("created_at", { ascending: true })
      .limit(5)
  const photos = photosResult.error ? [] : photosResult.data ?? []

  // OG images are always static - next/og can't render a video element, so
  // a video happening to be the first upload would silently break the
  // whole link preview. Skip forward to the first real still photo.
  // company_photos has no mime_type column - isVideoMedia falls back to
  // the URL's file extension.
  const stillPhoto = ((photos ?? []) as Array<{ url: string }>)
    .find(photo => photo.url && !isVideoMedia(photo.url))
  const cover = stillPhoto?.url ? await uprightCover(stillPhoto.url) : company.logo_url || undefined
  const stock = stillPhoto ? resolveStockPhoto(stillPhoto.url) : null
  const stockTitle = company.industry_category === "professional_services" && isSecurityGuardIndustry(company.sub_industry)
    ? "Illustrative Security Photography" : "Illustrative Photography"

  return new ImageResponse(
    <div
      style={{
        width: 1200,
        height: 630,
        position: "relative",
        display: "flex",
        overflow: "hidden",
        background: "#070908",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover}
          alt=""
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 1,
          }}
        />
      )}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 38%, rgba(0,0,0,0.08) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.24) 0%, rgba(0,0,0,0.04) 48%, rgba(0,0,0,0.36) 100%)" }} />

      <div style={{ position: "absolute", left: 74, top: 70, display: "flex", alignItems: "center" }}>
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" style={{ width: 560, maxHeight: 190, objectFit: "contain", objectPosition: "left center" }} />
        ) : (
          <div style={{ display: "flex", fontSize: 76, fontWeight: 900, letterSpacing: 5, textTransform: "uppercase", color: "white" }}>{company.name}</div>
        )}
      </div>
      {stock && <div style={{ position: "absolute", left: 74, right: 74, bottom: 56, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", fontSize: 40, lineHeight: 1.15, fontWeight: 800 }}>{stockTitle}</div>
        <div style={{ display: "flex", fontSize: 22, lineHeight: 1.35 }}>Illustrative stock, not our personnel, client properties or completed work.</div>
        <div style={{ display: "flex", fontSize: 18 }}>Photo: {stock.photographer} / {stock.source}</div>
      </div>}
    </div>,
    { ...size },
  )
}
