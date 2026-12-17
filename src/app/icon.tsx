import { ImageResponse } from "next/og"
import { headers } from "next/headers"
import { getCompanyBySlug } from "@/lib/company"

export const size = { width: 32, height: 32 }
export const contentType = "image/png"

// Found favicon: the Stacked F on a Signal Green tile (black blocks, white
// middle block), drawn on the 32px pixel grid so edges stay sharp in tabs.
const FOUND_FAVICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABUElEQVR42u2XvUoDURCFv7lu708T1DcQZHdNwOBzKJjGViQWhqgPoTEp1MomnXkSIRDNrmjeQEuJhYJC7lhIgoEYBZNdIXvKmeGew7kz3DvCF/g3hwsYW0Q1I4iLMM0ooDwrBIg2LLYSepWHbkp65GFxHeVCkBnGCEXbiOw03VKtJ8AP9zdFuSRCqJBruqWapFt78/bduReYjVQA+oSdWjb65mxHTf5pvcxhOlsG0SxxQSXrKHgypKa1dj4wvnSVH5r/rr7fBs0aQVJxGSBIyhAzEgGxC3D+esDA7p4oB67d44HxdHiQNGEiYEKm4LfdnlxBIuBfT0EdWB3Xa/cD6kYhiO1TDIHpCGcKLzGwv1o6p+bWLd2p2t2o+S02H3qVewMQ+OWqCjlF2xGsZG0V3Qj8crVvOwZwg8KiwRRQyQh4o13PNUSkgTUnzZWjx27qA7VjceB/cshNAAAAAElFTkSuQmCC"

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
