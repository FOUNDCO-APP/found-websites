import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { headers } from "next/headers"
import Script from "next/script"
import { Analytics } from "@vercel/analytics/next"
import FoundPostHogProvider from "@/components/FoundPostHogProvider"
import VisitTracker from "@/components/VisitTracker"
import "./globals.css"

// Fonts are stored with the site (src/app/fonts, SIL Open Font License) instead of
// being downloaded from Google during each build, which made builds fail at random.
const inter = localFont({ src: "./fonts/inter-latin-wght-normal.woff2", variable: "--font-inter", weight: "100 900" })
const oswald = localFont({ src: "./fonts/oswald-latin-wght-normal.woff2", variable: "--font-oswald", weight: "200 700" })
const playfair = localFont({ src: "./fonts/playfair-display-latin-wght-normal.woff2", variable: "--font-playfair", weight: "400 900" })
const lato = localFont({
  src: [
    { path: "./fonts/lato-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/lato-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-lato",
})
const spaceGrotesk = localFont({ src: "./fonts/space-grotesk-latin-wght-normal.woff2", variable: "--font-space-grotesk", weight: "300 700" })
const dmSans = localFont({ src: "./fonts/dm-sans-latin-wght-normal.woff2", variable: "--font-dm-sans", weight: "100 1000" })
const merriweather = localFont({
  src: [
    { path: "./fonts/merriweather-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/merriweather-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-merriweather",
})
const sourceSans = localFont({ src: "./fonts/source-sans-3-latin-wght-normal.woff2", variable: "--font-source-sans", weight: "200 900" })

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#080A09",
  viewportFit: "cover",
}

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"
const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || "y0u9dw7ln4"

// Fallback for any root-domain page that doesn't set its own metadata (e.g.
// src/app/page.tsx sets richer page-specific metadata that overrides this).
export const metadata: Metadata = {
  title: { default: "Found — Get Found. Get Hired.", template: "%s — Found" },
  description: "Found builds your website, writes your copy, and picks your photos. Review your site, then activate when ready. Custom-domain setup can take longer.",
  metadataBase: new URL(`https://${ROOT_DOMAIN}`),
  icons: {
    icon: [
      { url: "/favicon.svg?v=7", type: "image/svg+xml" },
      { url: "/icons/found-favicon-16.png?v=7", sizes: "16x16", type: "image/png" },
      { url: "/icons/found-favicon-32.png?v=7", sizes: "32x32", type: "image/png" },
      { url: "/icons/found-favicon-48.png?v=7", sizes: "48x48", type: "image/png" },
    ],
    shortcut: "/favicon.ico?v=7",
    apple: "/apple-touch-icon.png?v=7",
  },
}


function rootSiteSchema(rootDomain: string) {
  const origin = `https://${rootDomain}`
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: "Found",
        url: origin,
        logo: `${origin}/icons/found-app-icon-v7-512.png`,
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name: "Found",
        url: origin,
        publisher: { "@id": `${origin}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${origin}/#software`,
        name: "Found",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, iOS, Android",
        url: origin,
        description: "Found builds websites and mobile business tools for local businesses, including leads, photos, online ordering, bookings, estimates, and payments.",
        offers: {
          "@type": "Offer",
          priceCurrency: "USD",
          price: "29",
          url: `${origin}/plans`,
        },
        publisher: { "@id": `${origin}/#organization` },
      },
    ],
  }
}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Set by middleware only for foundco.app / www.foundco.app requests - never
  // true for tenant sites (my.foundco.app, admin.foundco.app, or any
  // customer subdomain/custom domain). Keeps Found's own site analytics
  // separate from every tenant's traffic.
  const isRootSite = (await headers()).get("x-found-root-site") === "1"

  return (
    <html lang="en" className="h-full antialiased" style={{ backgroundColor: "#080A09" }}>
      <body className={[
        inter.variable,
        oswald.variable,
        playfair.variable,
        lato.variable,
        spaceGrotesk.variable,
        dmSans.variable,
        merriweather.variable,
        sourceSans.variable,
        inter.className,
        "min-h-full flex flex-col",
      ].join(" ")} style={{ backgroundColor: "#080A09" }}>
        {children}
        {isRootSite && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(rootSiteSchema(ROOT_DOMAIN)) }} />
        )}
        {isRootSite && <Analytics />}
        {isRootSite && <FoundPostHogProvider />}
        {isRootSite && <VisitTracker />}
        {isRootSite && CLARITY_PROJECT_ID && (
          <Script id="found-clarity" strategy="afterInteractive">
            {`
              (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "${CLARITY_PROJECT_ID}");
            `}
          </Script>
        )}
      </body>
    </html>
  )
}
