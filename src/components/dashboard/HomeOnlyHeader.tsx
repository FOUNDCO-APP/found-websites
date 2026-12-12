"use client"

import { usePathname } from "next/navigation"

// The FOUND / business / gear bar belongs to Home only (approved Dec 12).
// It is decided from the page address, so it is never drawn for a frame on
// any other page (before, each page hid it after it had already appeared,
// which flashed the bar on every page change).
export default function HomeOnlyHeader({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isHome = pathname === "/" || pathname === "/dashboard" || pathname === "/dashboard/"
  return isHome ? <>{children}</> : null
}
