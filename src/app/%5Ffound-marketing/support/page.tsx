import type { Metadata } from "next"
import Link from "next/link"
import MarketingInfoPage from "@/components/MarketingInfoPage"

export const metadata: Metadata = {
  title: "Support | Found",
  description: "Get help with your Found website, the FoundCo iPhone app, billing, cancellation, content export, and deleting your account.",
  alternates: { canonical: "https://foundco.app/support" },
}

const MAIL = "mailto:hello@foundco.app"
const link = "text-[#32D074] underline break-all"

export default function SupportPage() {
  return (
    <MarketingInfoPage title="Support" description="Help with your Found website, the FoundCo app, or your account.">
      <section>
        <h2 className="text-2xl font-normal text-white mb-4">Contact support</h2>
        <p>Email <a href={MAIL} className={link}>hello@foundco.app</a> or text <a href="sms:+15202226308" className={link}>(520) 222-6308</a> with your business name and what you need help with. A real person answers.</p>
        <p className="mt-4">Use the email address on your account. Never send passwords or full card numbers.</p>
      </section>
      <section>
        <h2 className="text-2xl font-normal text-white mb-4">The FoundCo iPhone app</h2>
        <p>Sign in with the same email and password you use at my.foundco.app. Everything you see in the app is the same account and the same data.</p>
        <p className="mt-4">The app asks for camera, microphone, photos, and notifications only when you use those features. You can change any of them in iPhone Settings, then FoundCo.</p>
      </section>
      <section>
        <h2 className="text-2xl font-normal text-white mb-4">Plans, billing, and cancelling</h2>
        <p>Plans are bought and managed on the web. Sign in at <a href="https://my.foundco.app/billing" className={link}>my.foundco.app</a> and open Plan &amp; Billing to see your plan, update your card, and view receipts. To cancel, text or email us and we&apos;ll take care of it, no runaround.</p>
        <p className="mt-4">See the <Link href="/terms#section-3" className="text-[#32D074] underline">Terms of Service</Link> for billing details.</p>
      </section>
      <section>
        <h2 className="text-2xl font-normal text-white mb-4">Delete your account</h2>
        <p>You can delete your account yourself, in the FoundCo app or at my.foundco.app:</p>
        <ol className="mt-4 list-decimal pl-6 space-y-2">
          <li>Tap the gear icon at the top of Home.</li>
          <li>Tap <strong className="text-white">Delete my whole account</strong> at the bottom of the Account page.</li>
          <li>Enter the code we email you to confirm.</li>
        </ol>
        <p className="mt-4">Your site goes offline right away and your Found subscription is canceled. You have 30 days to change your mind: sign back in and tap Restore. After 30 days your data is permanently deleted, except payment records the law requires us to keep. To delete just one business, open Business Info and tap Delete.</p>
        <p className="mt-4">Prefer us to do it? Email <a href={MAIL} className={link}>hello@foundco.app</a>. See our <Link href="/privacy#section-8" className="text-[#32D074] underline">Privacy Policy</Link> for details.</p>
      </section>
      <section>
        <h2 className="text-2xl font-normal text-white mb-4">Get a copy of your content</h2>
        <p>Email <a href={MAIL} className={link}>hello@foundco.app</a> and we&apos;ll send you an export of your website content, photos, and leads.</p>
      </section>
    </MarketingInfoPage>
  )
}
