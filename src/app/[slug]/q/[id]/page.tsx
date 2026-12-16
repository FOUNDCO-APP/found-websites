import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { getPublicSiteOrigin } from "@/lib/siteUrl"
import { getCompanyBySlug, getCompanyByDomain } from "@/lib/company"
import { createAdminClient } from "@/lib/supabase/admin"
import AcceptButton from "./AcceptButton"
import DeclineButton from "./DeclineButton"
import { getStripeConnectStatus } from "@/lib/stripe/connect"
import { formatPhoneDisplay } from "@/lib/formatPhone"
import { loadJobStory, measurementChips } from "@/lib/estimates/jobStory"

export const dynamic = "force-dynamic"

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n)
}

function contrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? "#000000" : "#ffffff"
}

// The link card a customer sees when the estimate is texted or emailed.
// The picture shows the business; the line under it names the estimate.
// No amount (cards get forwarded and saved), hidden from search engines.
function estimateCardTitle(raw: string | null | undefined): string {
  const name = (raw ?? "")
    .trim()
    .replace(/^estimate\b\s*(for|[-:–—])?\s*/i, "")
    .trim()
  if (!name) return "Your estimate"
  const short = name.length > 60 ? `${name.slice(0, 57).trimEnd()}...` : name
  return `Your estimate for ${short}`
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string; id: string }> }
): Promise<Metadata> {
  const { slug, id } = await params
  const company = slug.startsWith("__domain__")
    ? await getCompanyByDomain(slug.replace("__domain__", ""))
    : await getCompanyBySlug(slug)
  if (!company) return { robots: { index: false, follow: false } }

  const { data: estimate } = await createAdminClient()
    .from("estimates")
    .select("title")
    .eq("id", id)
    .eq("company_id", company.id)
    .maybeSingle()

  const config = company.website_config
  const origin = getPublicSiteOrigin(company.slug, config?.custom_domain)
  const version = config?.site_icon_generated_at || config?.updated_at
  const ogImageUrl = `${origin}/site-og${version ? `?v=${encodeURIComponent(version)}` : ""}`
  const title = estimateCardTitle(estimate?.title)
  const description = "Tap to view and approve"

  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: null },
    openGraph: {
      type: "website",
      siteName: company.name,
      title,
      description,
      images: [{ url: ogImageUrl, alt: company.name, width: 1200, height: 630, type: "image/png" }],
    },
    twitter: { card: "summary", title, description, images: [ogImageUrl] },
  }
}

export default async function EstimateClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { slug, id } = await params
  // The owner's "Review & send" preview: nothing is marked as viewed and no buttons work.
  const isPreview = (await searchParams).preview === "1"

  const company = slug.startsWith("__domain__")
    ? await getCompanyByDomain(slug.replace("__domain__", ""))
    : await getCompanyBySlug(slug)

  if (!company) notFound()

  const admin = createAdminClient()
  const { data: estimate } = await admin
    .from("estimates")
    .select("*, estimate_line_items(id, sort_order, description, detail, quantity, unit, unit_price, category)")
    .eq("id", id)
    .eq("company_id", company.id)
    .single()

  if (!estimate) notFound()

  // Mark as viewed if it's been sent but not yet viewed/accepted
  if (estimate.status === "sent" && !isPreview) {
    const now = new Date().toISOString()
    await admin.from("estimates").update({ status: "viewed", viewed_at: now, updated_at: now }).eq("id", id)
    const resendKey = process.env.RESEND_API_KEY
    if (resendKey && company.email) {
      const clientName = estimate.client_first_name
        ? `${estimate.client_first_name} ${estimate.client_last_name ?? ""}`.trim()
        : (estimate.client_name ?? "Your client")
      const color = company.primary_color ?? "#30D158"
      const ownerLink = `https://my.${process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"}/estimates?estimate=${id}`
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: `Found <hello@foundco.app>`,
          to: [company.email],
          subject: `${clientName} just opened your estimate`,
          html: `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 0"><tr><td align="center">
<table width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background:white;border-radius:16px;overflow:hidden;border:1px solid #eee">
  <tr><td style="padding:32px 32px 24px;border-bottom:1px solid #f0f0f0">
    <div style="font-size:13px;color:#999;margin-bottom:8px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase">Estimate Activity</div>
    <h1 style="margin:0 0 6px;color:#111;font-size:22px;font-weight:700;letter-spacing:-0.02em">${clientName} opened your estimate</h1>
    <p style="margin:0;color:#666;font-size:14px">They viewed it${estimate.property_address ? ` for ${estimate.property_address}` : ""}. This is your moment to follow up.</p>
  </td></tr>
  <tr><td style="padding:24px 32px">
    <p style="margin:0 0 20px;color:#444;font-size:15px;line-height:1.6">If they haven't accepted yet, a quick text or call right now could be the difference. Strike while it's fresh.</p>
    <a href="${ownerLink}" style="display:inline-block;background:${color};color:white;font-size:15px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:12px">View Estimate in Dashboard</a>
  </td></tr>
  <tr><td style="padding:16px 32px;border-top:1px solid #f0f0f0;text-align:center">
    <p style="margin:0;color:#bbb;font-size:12px">Found · Your business, always on.</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`,
        }),
      }).catch(() => {})
    }
  }

  const items = [...(estimate.estimate_line_items ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const color = company.primary_color ?? "#30D158"
  const stripeConnect = await getStripeConnectStatus(company.stripe_connect_account_id)
  const payableStripeAccountId = stripeConnect.ready ? company.stripe_connect_account_id : null
  const onColor = contrastColor(color)
  const isLight = onColor === "#000000"
  const companyDisplayName = (() => {
    const n = company.name
    if (!n) return n
    if (n === n.toLowerCase() && !n.includes(" ")) return n.charAt(0).toUpperCase() + n.slice(1)
    return n
  })()

  const estimateNumber = estimate.estimate_number
    ? String(estimate.estimate_number).padStart(4, "0")
    : id.slice(-8).toUpperCase()

  const isAccepted = estimate.status === "accepted"
  const isDeclined = estimate.status === "declined"
  const paymentStatus = estimate.payment_status ?? (estimate.deposit_paid_at ? "deposit_paid" : "unpaid")
  const isPaid = paymentStatus === "paid" || Boolean(estimate.paid_at)
  const paidAmount = isPaid ? Number(estimate.total ?? 0) : estimate.deposit_paid_at ? Number(estimate.deposit_amount ?? 0) : 0
  const balanceDue = Math.max(Number(estimate.total ?? 0) - paidAmount, 0)
  const isAcceptedUnpaid = isAccepted && !isPaid && balanceDue > 0
  let isExpired = estimate.status === "expired"

  if (!isPreview && !isAccepted && !isDeclined && !isExpired && estimate.valid_until && new Date(estimate.valid_until) < new Date()) {
    isExpired = true
    await admin.from("estimates").update({ status: "expired", updated_at: new Date().toISOString() }).eq("id", id)
  }

  const isClosed = (isAccepted && isPaid) || isDeclined || isExpired

  const clientDisplayName = estimate.client_company
    ? estimate.client_company
    : (estimate.client_first_name && estimate.client_last_name)
      ? `${estimate.client_first_name} ${estimate.client_last_name}`
      : estimate.client_name ?? ""

  // Brand hero: the business color, deepened toward black so white text always reads.
  const heroText = isLight ? "#111111" : "#ffffff"
  const heroSoft = isLight ? "rgba(0,0,0,0.62)" : "rgba(255,255,255,0.78)"
  const heroFaint = isLight ? "rgba(0,0,0,0.45)" : "rgba(255,255,255,0.58)"
  const heroBackground = isLight
    ? `linear-gradient(160deg, ${color} 0%, ${color} 55%, #ffffff 160%)`
    : `linear-gradient(160deg, ${color} 0%, ${color} 45%, #0b0c0b 150%)`
  const heroLogoUrl = !isLight && company.logo_white_url ? company.logo_white_url : isLight ? company.logo_url : null

  const projectName = String(estimate.title ?? "")
    .trim()
    .replace(/^estimate\b\s*(for|[-:–—])?\s*/i, "")
    .trim()
  const heading = projectName ? `Your ${projectName}` : "Your estimate"
  const shortDate = new Date(estimate.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })
  const shortValid = estimate.valid_until
    ? new Date(estimate.valid_until).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : null
  const heroMeta = [
    clientDisplayName ? `Estimate for ${clientDisplayName}` : `Estimate #${estimateNumber}`,
    shortDate,
    shortValid && !isClosed ? `Good until ${shortValid}` : null,
  ].filter(Boolean).join(" · ")

  const scope = typeof estimate.scope === "string" ? estimate.scope.trim() : ""
  const chips = measurementChips(estimate.measurements)
  const story = estimate.job_id && estimate.show_photos !== false
    ? await loadJobStory(admin, company.id, estimate.job_id, 9)
    : null
  const photos = story?.photos ?? []
  const showTotalsCard = !payableStripeAccountId || isPaid || isDeclined || isExpired || isPreview
  const ownerFirstName = (estimate.client_first_name || clientDisplayName || "").split(" ")[0]

  const sectionLabel: React.CSSProperties = { fontSize: 13, fontWeight: 700, color: "#8A8A84", margin: "0 4px 10px" }
  const card: React.CSSProperties = { background: "white", borderRadius: 20, border: "1px solid #E7E7E2", overflow: "hidden" }

  return (
    <>
      <meta name="format-detection" content="telephone=no, address=no, email=no" />
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
          -webkit-font-smoothing: antialiased;
          background: #F2F2EF;
        }
        a { color: inherit; text-decoration: none; }
        .eq-photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
        .eq-photos a:first-child { grid-column: span 2; grid-row: span 2; }
        @media (min-width: 600px) { .eq-hero-inner { padding-top: 56px !important; } }
      `}</style>

      <div style={{ minHeight: "100dvh", background: "#F2F2EF" }}>

        {/* ── HERO ── */}
        <div style={{ background: heroBackground, color: heroText }}>
          <div className="eq-hero-inner" style={{ maxWidth: 600, margin: "0 auto", padding: "calc(env(safe-area-inset-top, 0px) + 30px) 24px 34px" }}>
            {heroLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heroLogoUrl} alt={companyDisplayName ?? ""} style={{ height: 34, maxWidth: 170, objectFit: "contain", objectPosition: "left center", display: "block" }} />
            ) : (
              <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "0.02em", color: heroSoft }}>{companyDisplayName}</div>
            )}

            <div style={{ marginTop: 34, fontSize: 13, fontWeight: 700, color: heroFaint }}>
              Estimate #{estimateNumber}
              {isAccepted && <span style={{ marginLeft: 8, color: heroText }}>· ✓ Accepted</span>}
              {isDeclined && <span style={{ marginLeft: 8 }}>· Declined</span>}
              {isExpired && <span style={{ marginLeft: 8 }}>· Expired</span>}
            </div>
            <h1 style={{ marginTop: 6, fontSize: "clamp(32px, 9vw, 44px)", fontWeight: 850, letterSpacing: "-0.035em", lineHeight: 1.05, overflowWrap: "anywhere" }}>{heading}</h1>
            <div style={{ marginTop: 10, fontSize: 15, color: heroSoft, lineHeight: 1.45 }}>{heroMeta}</div>
            {estimate.property_address && (
              <div style={{ marginTop: 4, fontSize: 14, color: heroFaint, lineHeight: 1.45 }}>{estimate.property_address}</div>
            )}

            <div style={{ marginTop: 24, display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 40, fontWeight: 850, letterSpacing: "-0.04em", lineHeight: 1 }}>{fmt(Number(estimate.total ?? 0))}</span>
              <span style={{ fontSize: 14, color: heroFaint }}>{Number(estimate.tax_rate) > 0 ? "total with tax" : "total"}</span>
            </div>
          </div>
        </div>

        {/* ── CONTENT ── */}
        <div style={{ maxWidth: 600, margin: "0 auto", padding: "22px 16px max(140px, calc(env(safe-area-inset-bottom, 0px) + 96px))" }}>

          {isDeclined && (
            <div style={{ ...card, border: "1.5px solid rgba(255,69,58,0.25)", padding: "16px 20px", marginBottom: 16, textAlign: "center", fontSize: 14, fontWeight: 700, color: "#FF453A" }}>Estimate declined</div>
          )}
          {isExpired && (
            <div style={{ ...card, padding: "16px 20px", marginBottom: 16, textAlign: "center", fontSize: 14, fontWeight: 600, color: "#999" }}>This estimate has expired</div>
          )}

          {/* About this job */}
          {(scope || chips.length > 0) && (
            <div style={{ ...card, padding: "20px 20px 18px", marginBottom: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: isLight ? "#55554F" : color, marginBottom: 8 }}>About this job</div>
              {scope && <div style={{ fontSize: 16, color: "#2A2A28", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{scope}</div>}
              {chips.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: scope ? 14 : 0 }}>
                  {chips.map((c, i) => (
                    <span key={i} style={{ background: "#F2F2EF", color: "#3A3A37", fontSize: 13, fontWeight: 650, padding: "7px 11px", borderRadius: 999 }}>{c}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Photos */}
          {photos.length > 0 && (
            <div className="eq-photos" style={{ marginBottom: 14, borderRadius: 20, overflow: "hidden" }}>
              {photos.slice(0, 7).map(p => (
                <a key={p.id} href={isPreview ? undefined : p.url} target="_blank" rel="noopener noreferrer" style={{ display: "block", aspectRatio: "1", background: "#E4E4DF" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.thumb} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                </a>
              ))}
            </div>
          )}

          {/* The work */}
          {items.length > 0 && (
            <>
              <div style={{ ...sectionLabel, marginTop: 22 }}>The work</div>
              <div style={{ ...card, marginBottom: 14 }}>
                {items.map((item, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, padding: "16px 20px", borderTop: i ? "1px solid #F0F0EB" : "none" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: "#111", lineHeight: 1.3 }}>{item.description}</div>
                      {item.detail && <div style={{ fontSize: 14, color: "#5E5E5A", lineHeight: 1.5, marginTop: 4, whiteSpace: "pre-wrap" }}>{item.detail}</div>}
                      {Number(item.quantity) !== 1 && (
                        <div style={{ fontSize: 13, color: "#9A9A95", marginTop: 4 }}>
                          {item.quantity}{item.unit ? ` ${item.unit}` : ""} × {fmt(item.unit_price)}
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#111", flexShrink: 0 }}>{fmt(item.quantity * item.unit_price)}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Totals */}
          {showTotalsCard && (
            <div style={{ ...card, padding: "18px 20px", marginBottom: 22 }}>
              {estimate.tax_rate > 0 && (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                    <span style={{ fontSize: 14, color: "#888" }}>Subtotal</span>
                    <span style={{ fontSize: 14, color: "#444", fontWeight: 600 }}>{fmt(estimate.subtotal)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid #F0F0EB" }}>
                    <span style={{ fontSize: 14, color: "#888" }}>Tax ({(estimate.tax_rate * 100).toFixed(2).replace(/\.?0+$/, "")}%)</span>
                    <span style={{ fontSize: 14, color: "#444", fontWeight: 600 }}>{fmt(estimate.tax_amount)}</span>
                  </div>
                </>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: "#111" }}>{estimate.tax_rate > 0 ? "Total with tax" : "Total"}</span>
                <span style={{ fontSize: 28, fontWeight: 850, color: "#111", letterSpacing: "-0.03em" }}>{fmt(estimate.total)}</span>
              </div>
              {estimate.deposit_paid_at && estimate.deposit_amount && (
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, padding: "10px 14px", background: "#F0FBF4", borderRadius: 10 }}>
                  <span style={{ fontSize: 13, color: "#16803C", fontWeight: 600 }}>Deposit paid</span>
                  <span style={{ fontSize: 13, color: "#16803C", fontWeight: 700 }}>{fmt(estimate.deposit_amount)}</span>
                </div>
              )}
            </div>
          )}

          {/* Accept */}
          {isPreview && !isDeclined && !isExpired && !isPaid && (
            <div style={{ marginBottom: 28 }}>
              <div style={{ width: "100%", minHeight: 58, borderRadius: 16, background: color, color: onColor, fontSize: 17, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {isAcceptedUnpaid ? "Pay balance" : "Accept estimate"}
              </div>
              <div style={{ textAlign: "center", fontSize: 12, color: "#9A9A95", marginTop: 8 }}>
                {ownerFirstName ? `${ownerFirstName} taps this to accept.` : "Your customer taps this to accept."}
              </div>
            </div>
          )}
          {!isPreview && !isDeclined && !isExpired && !isPaid && (
            <div style={{ marginBottom: 28 }}>
              <AcceptButton
                estimateId={id}
                color={color}
                stripeAccountId={payableStripeAccountId}
                total={estimate.total}
                subtotal={estimate.subtotal}
                taxAmount={estimate.tax_amount}
                taxRate={estimate.tax_rate}
                depositPct={(estimate.deposit_pct as number) ?? 50}
                companyName={company.name}
                logoUrl={company.logo_url}
                acceptedAlready={isAcceptedUnpaid}
                paidAmount={paidAmount}
                balanceDue={balanceDue}
              />
              {!isAccepted && <DeclineButton estimateId={id} companyName={companyDisplayName ?? company.name} />}
            </div>
          )}

          {/* Download PDF */}
          {!isPreview && (
            <a
              href={`/q/${id}/print`}
              target="_blank"
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                width: "100%", padding: "14px 20px", borderRadius: 14,
                border: "1.5px solid #D8D8D2",
                color: "#555", background: "transparent",
                fontSize: 14, fontWeight: 650, cursor: "pointer", marginBottom: 32,
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Download PDF
            </a>
          )}

          {/* Footer */}
          <div style={{ textAlign: "center", color: "#AAA", fontSize: 13, lineHeight: 1.9 }}>
            <div style={{ fontWeight: 700, color: "#777", marginBottom: 2 }}>{companyDisplayName}</div>
            {(company.city || company.state) && <div>{[company.city, company.state].filter(Boolean).join(", ")}</div>}
            {company.phone && <div>{formatPhoneDisplay(company.phone)}</div>}
            {company.email && <div>{company.email}</div>}
          </div>

        </div>
      </div>
    </>
  )
}
