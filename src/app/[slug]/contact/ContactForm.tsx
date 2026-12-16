"use client"
import { useActionState, useMemo, useState } from "react"
import FormThankYou, { readThankYouDetails, type ThankYouDetails } from "@/components/FormThankYou"
import { submitLead } from "@/app/actions/leads"

const initialState = { success: false, error: "" }

const inputClass = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 bg-white"

export default function ContactForm({
  companyId,
  primaryColor,
  isSecurityGuard = false,
  businessName = "",
  businessPhone = null,
}: {
  companyId: string
  primaryColor: string
  isSecurityGuard?: boolean
  businessName?: string
  businessPhone?: string | null
}) {
  const [state, formAction, pending] = useActionState(submitLead, initialState)
  const formLoadedAt = useMemo(() => String(Date.now()), [])
  const [details, setDetails] = useState<ThankYouDetails | null>(null)

  if (state.success) {
    return (
      <FormThankYou
        kind="message"
        accent={primaryColor}
        businessName={businessName}
        businessPhone={businessPhone}
        details={details}
        nextLink={{ href: "/", label: "Back to home" }}
      />
    )
  }

  return (
    <form action={formAction} onSubmit={(e) => setDetails(readThankYouDetails(e.currentTarget))} className="space-y-4">
      <input type="hidden" name="company_id" value={companyId} />
      <input type="hidden" name="request_type" value="inquiry" />
      <input type="hidden" name="request_source" value="contact_form" />
      <input type="hidden" name="form_loaded_at" value={formLoadedAt} />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
            Name <span style={{ color: primaryColor }}>*</span>
          </label>
          <input name="name" type="text" required placeholder="Your name" className={inputClass} />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
            Phone <span style={{ color: primaryColor }}>*</span>
          </label>
          <input name="phone" type="tel" required placeholder="Your phone number" className={inputClass} />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
          Email <span style={{ color: primaryColor }}>*</span>
        </label>
        <input name="email" type="email" required placeholder="your@email.com" className={inputClass} />
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1.5" style={{ color: "#111111" }}>
          How can we help? <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea name="message" rows={4} placeholder="Tell us what's on your mind..."
          className={`${inputClass} resize-none`} style={{ lineHeight: "1.6" }} />
      </div>

      {state.error && (
        <p className="text-sm font-medium text-red-600 bg-red-50 rounded-xl px-4 py-3">{state.error}</p>
      )}

      <button type="submit" disabled={pending}
        className="btn w-full text-white disabled:opacity-60"
        style={{ backgroundColor: primaryColor, borderColor: primaryColor }}>
        {pending ? "Sending..." : "Send Message"}
      </button>

      <p className="text-xs text-center text-gray-400">
        {isSecurityGuard ? "Contact us to discuss your security needs." : "We respond within 1 business day — usually the same day."}
      </p>
    </form>
  )
}
