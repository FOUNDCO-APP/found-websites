"use client"
import { useActionState, useMemo, useState } from "react"
import FormThankYou, { readThankYouDetails, type ThankYouDetails } from "@/components/FormThankYou"
import { submitReservation } from "@/app/actions/leads"

const initialState = { success: false, error: "" }

export default function ReservationForm({
  companyId,
  primaryColor,
  showPartySize = true,
  companyPhone,
  businessName = "",
  nextLink = null,
}: {
  companyId: string
  primaryColor: string
  showPartySize?: boolean
  companyPhone?: string | null
  businessName?: string
  nextLink?: { href: string; label: string } | null
}) {
  const [state, formAction, pending] = useActionState(submitReservation, initialState)
  const formLoadedAt = useMemo(() => String(Date.now()), [])
  const [details, setDetails] = useState<ThankYouDetails | null>(null)

  const today = new Date().toISOString().split("T")[0]

  if (state.success) {
    return (
      <FormThankYou
        kind="reservation"
        accent={primaryColor}
        businessName={businessName}
        businessPhone={companyPhone}
        details={details}
        nextLink={nextLink ?? null}
      />
    )
  }

  return (
    <form action={formAction} onSubmit={(e) => setDetails(readThankYouDetails(e.currentTarget))} className="space-y-5">
      <input type="hidden" name="company_id" value={companyId} />
      <input type="hidden" name="form_loaded_at" value={formLoadedAt} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
            Full Name <span style={{ color: primaryColor }}>*</span>
          </label>
          <input name="name" type="text" required placeholder="Your name"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
            Phone <span style={{ color: primaryColor }}>*</span>
          </label>
          <input name="phone" type="tel" required placeholder="Your phone number"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
          Email <span style={{ color: primaryColor }}>*</span>
        </label>
        <input name="email" type="email" required placeholder="your@email.com"
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
            Date <span style={{ color: primaryColor }}>*</span>
          </label>
          <input name="date" type="date" required min={today}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
            Time <span style={{ color: primaryColor }}>*</span>
          </label>
          <input name="time" type="time" required
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2" />
        </div>
      </div>

      {showPartySize && (
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
            Party Size
          </label>
          <select name="party_size"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2">
            <option value="">Select party size...</option>
            {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={String(n)}>{n} {n === 1 ? "guest" : "guests"}</option>
            ))}
            <option value="20+">20+ guests (large party)</option>
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
          Special requests <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea name="notes" rows={3} placeholder="Allergies, celebrations, seating preferences..."
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 resize-none" />
      </div>

      {state.error && (
        <p className="text-sm font-medium text-red-600 bg-red-50 rounded-xl px-4 py-3">{state.error}</p>
      )}

      <button type="submit" disabled={pending}
        className="btn w-full text-white disabled:opacity-60"
        style={{ backgroundColor: primaryColor, borderColor: primaryColor }}>
        {pending ? "Sending..." : "Request Reservation"}
      </button>

      <p className="text-xs text-center text-gray-400">
        This is a reservation request — not an instant confirmation. We&apos;ll confirm as soon as possible.
      </p>
    </form>
  )
}
