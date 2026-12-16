import { ImageResponse } from "next/og"
import { headers } from "next/headers"
import { getCompanyBySlug } from "@/lib/company"

export const size = { width: 32, height: 32 }
export const contentType = "image/png"

// Found favicon: the O from the FOUND wordmark with the mini green O inside,
// hand-drawn on the 32px pixel grid so edges stay sharp in browser tabs.
const FOUND_FAVICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAACOElEQVR42tVXPU/bUBQ913aC36uEygSrGyRUkv6BwNihS4aKoRNLpjCYKQz9HZmKFNS1A3Kk/IZkqeSh5UNMWcNUB6k2xI5vl7qKjWnqyMTqkZ5kv2u/c/zOu+/5EuYgpdyaMZsEboBoB0AZ+WAK5hsG9VWijuu64yhA0YUQ4oCBMxDW8Zxg3BHQ9Dzv/I8AIcQBE74AULEazIjxwfO8c5JSboUc3oBoHasE851Cyo6qaNpHInqLVYNoLWRMFQI3UBAI3IAuxYMuBSdbfX+PrZ7FjuPwsnAch62exfX9PU7j0KV4QFqgddRi3/c5L/i+z62jVqoIpH15nuTzItJmQkn6ctJuQ9O03P3WNA0n7fbjQFJR0vPBcMCvq7tPefhkq9ZqPBgOHq2J5HOkS8Hzgryfbkzgbq2K0Wi01FcbhoGri8tYn3gh45mwSEDyhaxYNF5mszfe17Bp1qHopVh/eO/jtjPED+si03hKVgFp5ACg6CVsmvXMM5RZQBr5v8RyE5A3MgsI7/2lYrkJuO0MU4miRZj5QCo6DRfOQOVVZWny7cp2dgsmk0ns/vT0EwzDWIr8rNv969ipZ4HVs/i5YPWs/+A4tm0b5rGJIAhyy/UgCGAem7BtO9WCQn/JSBf6NxC9KWQbZP6uMKhf1DbMoH7hhYniuu6YQE0AsxXSzwjUdF13rP5epdclrXQJ4B0IaysoTg+j4lSdS5Xrcrn8OWRMCfwSRBs5FqtTMF8xqKsSHXqe9zUK/ALFyCmCAVm/LwAAAABJRU5ErkJggg=="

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
    // Found's own sites (foundco.app, my., admin.): the O with the mini O.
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
