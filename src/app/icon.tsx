import { ImageResponse } from "next/og"
import { headers } from "next/headers"
import { getCompanyBySlug } from "@/lib/company"

export const size = { width: 32, height: 32 }
export const contentType = "image/png"

// Found favicon: the Stacked F with no background, all Signal Green (darker
// middle block) so it shows in light and dark tabs. Drawn on the pixel grid.
// favicon.svg switches to a black (light tabs) or white (dark tabs) F instead.
const FOUND_FAVICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAWklEQVR42mNgGOmAEV3A6ELJf3wazhn0MBKjjpB+GGAa6BAYdcCoA0YdwEKuRvT8PBoFIy8NyM8LJ6oueJi0knE0CkYdMOqA4VkOEMrfo1Ew6oBRBwwZB4wCAFtWD7bFYtU8AAAAAElFTkSuQmCC"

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
    // Found's own sites (foundco.app, my., admin.): the Stacked F.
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
