import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import Stripe from "stripe"
import { requireDashboardAccess } from "@/lib/auth/getAuthUser"
import { getCompany, requireOwnerAccess } from "@/lib/dashboard/getCompany"
import { TEXT_OPACITY, GREEN, BLACK } from "@/lib/dashboard/typography"
import ReceiptPrintButton from "@/components/dashboard/ReceiptPrintButton"
import { TabPageHeader, BackArrow } from "@/components/dashboard/InnerPageBar"
import FoundWordmark from "@/components/FoundWordmark"

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: amount % 100 === 0 ? 0 : 2,
  }).format(amount / 100)
}

function shortDate(value: number | null | undefined) {
  if (!value) return "Not recorded"
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value * 1000))
}

// Stripe's discount shape moved between API versions (coupon on the discount,
// or under source). Read the name defensively; fall back to "Discount".
function discountName(invoice: Stripe.Invoice): string {
  for (const d of (invoice.discounts ?? []) as unknown[]) {
    if (!d || typeof d !== "object") continue
    const rec = d as { coupon?: { name?: string | null } | null; source?: { coupon?: { name?: string | null } | string | null } | null }
    const name = rec.coupon?.name ?? (typeof rec.source?.coupon === "object" ? rec.source?.coupon?.name : null)
    if (name) return name
  }
  return "Discount"
}

function cleanStatus(status: string | null | undefined) {
  if (status === "paid") return "Paid"
  if (status === "open") return "Open"
  if (status === "void") return "Void"
  if (status === "draft") return "Draft"
  if (status === "uncollectible") return "Uncollectible"
  return "Status unknown"
}

export default async function FoundReceiptPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const user = await requireDashboardAccess()
  const company = await getCompany(user?.id ?? "", user?.email ?? "")
  if (!company) redirect(user ? "/select" : "/admin")
  if (!(await requireOwnerAccess(user?.id ?? "", user?.email ?? "", company))) redirect("/photos")
  if (!company.stripe_customer_id || !process.env.STRIPE_SECRET_KEY) notFound()

  const { invoiceId } = await params
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

  let invoice: Stripe.Invoice
  try {
    invoice = await stripe.invoices.retrieve(invoiceId, { expand: ["lines.data.price.product", "discounts"] })
  } catch {
    notFound()
  }

  const invoiceCustomer = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id
  if (invoiceCustomer !== company.stripe_customer_id) notFound()

  const amount = invoice.amount_paid
  const subtotal = invoice.subtotal
  const currency = invoice.currency || "usd"
  const receiptNumber = invoice.number || invoice.id
  const rows = invoice.lines.data.length > 0 ? invoice.lines.data : []

  const discount = (invoice.total_discount_amounts ?? []).reduce((sum, d) => sum + (d.amount ?? 0), 0)
  const tax = Math.max(0, invoice.total - subtotal + discount)
  const label = { margin: "0 0 2px", fontSize: 12, color: "rgba(8,10,9,0.58)" } as const
  const value = { margin: 0, fontSize: 15, fontWeight: 700, color: BLACK, overflowWrap: "anywhere" as const }
  const paid = invoice.status === "paid"

  return (
    <main style={{ padding: "0 20px 60px" }}>
      <div className="receipt-no-print">
        <TabPageHeader
          bleed={20}
          gutter={20}
          title="Receipt"
          leading={<Link href="/billing" aria-label="Back to Plan and Billing" style={{ width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", color: GREEN }}><BackArrow /></Link>}
        />
      </div>

      <section className="found-receipt" style={{ marginTop: 16, borderRadius: 22, padding: 22, backgroundColor: "#FAFAF8", color: BLACK, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div>
            <FoundWordmark height={13} color={BLACK} style={{ marginBottom: 8 }} />
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: BLACK }}>Billing receipt</h1>
          </div>
          <span style={{ height: 26, padding: "0 10px", borderRadius: 13, backgroundColor: paid ? "#DDF5E7" : "#F2ECDD", color: paid ? "#12783C" : "#7A5A12", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", whiteSpace: "nowrap" }}>{cleanStatus(invoice.status)}</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
          <div><p style={label}>Billed to</p><p style={value}>{company.name}</p></div>
          <div><p style={label}>Paid on</p><p style={value}>{shortDate(invoice.status_transitions.paid_at)}</p></div>
          <div><p style={label}>Receipt</p><p style={value}>{receiptNumber}</p></div>
          <div><p style={label}>Invoice date</p><p style={value}>{shortDate(invoice.created)}</p></div>
        </div>

        <div style={{ height: 1, backgroundColor: "rgba(8,10,9,0.12)" }} />

        {rows.map((line) => (
          <div key={line.id} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: BLACK }}>{line.description || "Found plan"}</p>
              <p style={{ margin: "2px 0 0", fontSize: 13, color: "rgba(8,10,9,0.58)" }}>{line.period?.start ? `${shortDate(line.period.start)} – ${shortDate(line.period.end)}` : "Found subscription"}</p>
            </div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: BLACK, flexShrink: 0 }}>{formatMoney(line.amount, currency)}</p>
          </div>
        ))}

        {discount > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15, color: "#12783C" }}>
            <span>Discount · {discountName(invoice)}</span>
            <span style={{ fontWeight: 700 }}>−{formatMoney(discount, currency)}</span>
          </div>
        )}
        {tax > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15, color: "rgba(8,10,9,0.7)" }}>
            <span>Tax</span>
            <span style={{ fontWeight: 700 }}>{formatMoney(tax, currency)}</span>
          </div>
        )}

        <div style={{ height: 1, backgroundColor: "rgba(8,10,9,0.12)" }} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontSize: 17, fontWeight: 800 }}>Total paid</span>
          <span style={{ fontSize: 28, fontWeight: 800 }}>{formatMoney(amount, currency)}</span>
        </div>
        {invoice.amount_remaining > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15, color: "#7A5A12" }}>
            <span>Still due</span>
            <span style={{ fontWeight: 700 }}>{formatMoney(invoice.amount_remaining, currency)}</span>
          </div>
        )}
      </section>

      <div className="receipt-no-print">
        <ReceiptPrintButton />
      </div>

      <p className="receipt-no-print" style={{ margin: "16px 0 0", textAlign: "center", fontSize: 14, lineHeight: 1.5, color: `rgba(255,255,255,${TEXT_OPACITY.secondary})` }}>
        Questions about this receipt?{" "}
        <a href={`sms:+15202226308?body=${encodeURIComponent(`Hi Found, I have a question about receipt ${receiptNumber} for ${company.name}.`)}`} style={{ color: GREEN, textDecoration: "none", fontWeight: 600 }}>Text us</a>
      </p>
      <style>{`
        @page {
          size: Letter;
          margin: 0.55in;
        }
        @media print {
          html,
          body {
            background: white !important;
            color: #080A09 !important;
            min-height: auto !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          body * {
            visibility: hidden !important;
          }
          .found-receipt,
          .found-receipt * {
            visibility: visible !important;
          }
          main {
            background: white !important;
            padding: 0 !important;
          }
          .found-receipt {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            max-width: none !important;
            background: white !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            padding: 0 !important;
          }
          .receipt-no-print,
          .receipt-no-print * {
            display: none !important;
            visibility: hidden !important;
          }
        }
      `}</style>
    </main>
  )
}
