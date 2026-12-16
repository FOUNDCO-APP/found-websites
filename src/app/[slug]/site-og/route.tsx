import { ImageResponse } from "next/og"
import sharp from "sharp"
import { getCompanyBySlug, getCompanyByDomain } from "@/lib/company"

export const runtime = "nodejs"
const OG_SIZE = { width: 1200, height: 630 }
const LOGO_BOX = { width: 520, height: 150 }

async function fetchBuffer(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    return Buffer.from(await res.arrayBuffer())
  } catch {
    return null
  }
}

// Phone photos are stored sideways with a "turn upright" tag the card
// renderer ignores. Turn the photo upright and crop it to the card first.
async function preparePhoto(url: string): Promise<string> {
  const buf = await fetchBuffer(url)
  if (!buf) return url
  try {
    const jpeg = await sharp(buf, { failOn: "none" })
      .rotate()
      .resize(OG_SIZE.width, OG_SIZE.height, { fit: "cover" })
      .jpeg({ quality: 82 })
      .toBuffer()
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`
  } catch {
    return url
  }
}

// The white (dark-background) logo, trimmed of empty space and sized to fit
// the top-left corner. Returns its real size so it sits flush left.
async function prepareLogo(url: string): Promise<{ src: string; width: number; height: number } | null> {
  const buf = await fetchBuffer(url)
  if (!buf) return null
  try {
    const { data, info } = await sharp(buf, { failOn: "none" })
      .trim()
      .resize(LOGO_BOX.width, LOGO_BOX.height, { fit: "inside" })
      .png()
      .toBuffer({ resolveWithObject: true })
    return { src: `data:image/png;base64,${data.toString("base64")}`, width: info.width, height: info.height }
  } catch {
    return null
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const company = slug.startsWith("__domain__")
    ? await getCompanyByDomain(slug.replace("__domain__", ""))
    : await getCompanyBySlug(slug)

  const name = company?.name || "Found"
  const primary = company?.primary_color || "#1EAB46"
  const location = [company?.city, company?.state].filter(Boolean).join(", ")
  const config = company?.website_config
  // Long names step down so they fit on two lines at most.
  const nameSize = name.length > 28 ? 72 : name.length > 16 ? 92 : 120
  const photoUrl = config?.hero_image_url || config?.hero_images?.[0] || null

  // Only the logo made for dark backgrounds goes on the photo. A regular
  // (usually dark) logo would disappear, so those businesses get their name.
  const [photo, logo] = await Promise.all([
    photoUrl ? preparePhoto(photoUrl) : Promise.resolve(null),
    company?.logo_white_url ? prepareLogo(company.logo_white_url) : Promise.resolve(null),
  ])

  return new ImageResponse(
    <div
      style={{
        width: 1200,
        height: 630,
        display: "flex",
        position: "relative",
        background: `linear-gradient(135deg, #16181a 0%, #0a0b0b 100%)`,
        fontFamily: "sans-serif",
      }}
    >
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          width={1200}
          height={630}
          style={{ position: "absolute", inset: 0, width: 1200, height: 630, objectFit: "cover" }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          background: "linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.45) 50%, rgba(0,0,0,0.1) 100%)",
        }}
      />

      {logo ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logo.src}
            alt={name}
            width={logo.width}
            height={logo.height}
            style={{ position: "absolute", left: 72, top: 64, width: logo.width, height: logo.height }}
          />
          {location && (
            <div style={{ position: "absolute", left: 72, bottom: 60, display: "flex", fontSize: 34, fontWeight: 500, color: "#ffffff", opacity: 0.9 }}>
              {location}
            </div>
          )}
        </>
      ) : (
        <div style={{ position: "absolute", left: 72, right: 72, top: 64, display: "flex", flexDirection: "column" }}>
          <div style={{ width: 84, height: 8, background: primary, marginBottom: 30, borderRadius: 4 }} />
          <div style={{ fontSize: nameSize, fontWeight: 900, color: "#ffffff", lineHeight: 1, letterSpacing: "-2px" }}>
            {name}
          </div>
          {location && (
            <div style={{ fontSize: 40, fontWeight: 500, color: "#ffffff", opacity: 0.9, marginTop: 22 }}>
              {location}
            </div>
          )}
        </div>
      )}
    </div>,
    { ...OG_SIZE },
  )
}
