import { ImageResponse } from "next/og"
import { headers } from "next/headers"
import { getCompanyBySlug } from "@/lib/company"

export const size = { width: 32, height: 32 }
export const contentType = "image/png"

// Found favicon: the O from the FOUND wordmark with the green dot (64px PNG).
const FOUND_FAVICON = "data:image/png;base64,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"

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"

export default async function Icon() {
  const headersList = await headers()
  const host = headersList.get("host") || ""

  let isTenant = false
  let primary = "#111111"
  let initial = "F"

  if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    const slug = host.replace(`.${ROOT_DOMAIN}`, "").replace("www.", "")
    const company = await getCompanyBySlug(slug)
    if (company) {
      isTenant = true
      primary = company.primary_color || "#111111"
      initial = company.name.charAt(0).toUpperCase()
    }
  }

  if (!isTenant) {
    // Found's own sites (foundco.app, my., admin.): the O-with-dot mark.
    return new ImageResponse(
      // eslint-disable-next-line @next/next/no-img-element
      <img src={FOUND_FAVICON} width={32} height={32} alt="" />,
      { ...size }
    )
  }

  return new ImageResponse(
    <div
      style={{
        width: 32,
        height: 32,
        background: primary,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 6,
      }}
    >
      <span style={{ color: "#ffffff", fontSize: 20, fontWeight: 900, lineHeight: 1 }}>
        {initial}
      </span>
    </div>,
    { ...size }
  )
}
