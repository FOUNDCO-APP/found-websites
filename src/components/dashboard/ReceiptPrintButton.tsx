"use client"

import { GREEN } from "@/lib/dashboard/typography"

export default function ReceiptPrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      style={{
        width: "100%",
        minHeight: 54,
        marginTop: 18,
        borderRadius: 16,
        border: `1px solid ${GREEN}`,
        backgroundColor: GREEN,
        color: "#080A09",
        fontSize: 17,
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      Print or save PDF
    </button>
  )
}
