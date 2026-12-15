import type { Metadata } from "next"
import Link from "next/link"
import SiteNav from "@/components/SiteNav"

export const metadata: Metadata = {
  title: "Privacy Policy | Found",
  description: "Privacy Policy for Found (foundco.app and the FoundCo iPhone app) — what data we collect, how we use it, who we share it with, and your rights as a user.",
  openGraph: {
    title: "Privacy Policy | Found",
    description: "Privacy Policy for Found (foundco.app).",
    url: "https://foundco.app/privacy",
  },
}

const FOUND_BLACK = "#080A09"
const SIGNAL_GREEN = "#32D074"

const SECTIONS = [
  "Who We Are",
  "What Data We Collect",
  "The FoundCo iPhone App",
  "How We Use Your Data",
  "Who We Share Your Data With",
  "Your Lead and Contact Data",
  "Cookies and Analytics",
  "Deleting Your Account",
  "Data Retention",
  "Your Rights",
  "California Residents (CCPA)",
  "Children's Privacy",
  "Changes to This Policy",
  "Contact Us",
]

export default function PrivacyPage() {
  return (
    <div className="min-h-screen text-white" style={{ backgroundColor: FOUND_BLACK }}>

      <SiteNav />

      {/* Page header */}
      <section className="px-6 pt-36 pb-12 md:px-10 max-w-3xl mx-auto">
        <p className="text-sm font-semibold mb-4" style={{ color: SIGNAL_GREEN }}>
          Legal
        </p>
        <h1 className="text-4xl font-normal leading-tight md:text-6xl text-white mb-5">
          Privacy Policy
        </h1>
        <p className="text-sm font-medium text-white/40">
          Last updated: December 15, 2026
        </p>
        <p className="mt-6 text-base text-white/55 font-medium leading-8 max-w-2xl">
          We built Found for small business owners, and we know you don&apos;t have time to read a document written by lawyers for lawyers. This policy is plain language. It covers the Found website at foundco.app, the Found dashboard at my.foundco.app, and the FoundCo iPhone app. It tells you what data we collect, what we do with it, and what you can do about it.
        </p>
      </section>

      {/* Table of contents */}
      <section className="px-6 pb-10 md:px-10 max-w-3xl mx-auto">
        <div
          className="rounded-2xl p-7"
          style={{ backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          <p className="text-sm font-semibold mb-5" style={{ color: SIGNAL_GREEN }}>
            Contents
          </p>
          <ol className="space-y-2">
            {SECTIONS.map((title, i) => (
              <li key={i}>
                <a
                  href={`#section-${i + 1}`}
                  className="text-sm font-medium text-white/50 hover:text-white transition-colors"
                >
                  {i + 1}. {title}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Body */}
      <section className="px-6 pb-32 md:px-10 max-w-3xl mx-auto">
        <div className="space-y-16">

          {/* 1. Who We Are */}
          <div id="section-1">
            <SectionHeading number={1} title="Who We Are" />
            <Body>
              Found Co Apps LLC (&quot;Found,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;), an Arizona company, operates foundco.app, the Found dashboard at my.foundco.app, and the FoundCo iPhone app. We build professional websites for local small businesses and give them tools for leads, estimates, bookings, photos, and client communication.
            </Body>
            <Body>
              If you have questions about this Privacy Policy or how we handle your data, contact us at{" "}
              <a href="mailto:hello@foundco.app" className="transition-colors hover:text-white" style={{ color: SIGNAL_GREEN }}>hello@foundco.app</a>.
            </Body>
          </div>

          {/* 2. What Data We Collect */}
          <div id="section-2">
            <SectionHeading number={2} title="What Data We Collect" />
            <Subheading>Account and business data</Subheading>
            <Body>
              When you create a Found account, we collect your name, email address, phone number, and password (stored only in encrypted, hashed form), plus your business name, business type, address, city and state, and the details you give us to build your website: services, hours, logo, colors, and descriptions.
            </Body>
            <Subheading>Payment data</Subheading>
            <Body>
              We use Stripe to process payments for your Found plan, and Stripe Connect if you take payments from your own customers. Stripe collects card details directly. Found never sees or stores your full card number or security code; we keep only what Stripe gives us to show your plan, card brand and last four digits, and receipts.
            </Body>
            <Subheading>Photos, videos, and content</Subheading>
            <Body>
              Photos and videos you take with the Found camera or upload are stored in your account so you can use them on your website and in your jobs. You keep ownership of everything you upload.
            </Body>
            <Subheading>Lead, customer, and job data</Subheading>
            <Body>
              When someone fills out a form on your Found-powered website, their name, phone, email, message, and the details they enter (such as service, budget, or job address) are stored in your account. The same goes for customers, estimates, bookings, and orders you create. This data belongs to you; we store it on your behalf.
            </Body>
            <Subheading>Usage and device data</Subheading>
            <Body>
              We record which parts of the dashboard you use (for example, opening Requests or creating an estimate) so we can support you and improve Found. We also collect error reports when something breaks, which include the page, the error, and your browser or device type.
            </Body>
            <Subheading>Form protection</Subheading>
            <Body>
              To stop spam and bots, forms on Found websites run an invisible browser check, and we count submissions per visitor. The visitor&apos;s IP address is stored only as a one-way hash and deleted after two days.
            </Body>
            <Subheading>Location</Subheading>
            <Body>
              When you sign up on foundco.app, you can tap &quot;Use my current city.&quot; Your browser then asks for permission, and we use your location once to look up your city. We do not store your precise location.
            </Body>
          </div>

          {/* 3. The FoundCo iPhone App */}
          <div id="section-3">
            <SectionHeading number={3} title="The FoundCo iPhone App" />
            <Body>
              The FoundCo app is the Found dashboard for iPhone. It asks for these permissions only when you use the matching feature, and you can turn each one off in iPhone Settings at any time:
            </Body>
            <BulletList items={[
              "Camera and microphone: to take photos and record videos (with sound) for your jobs and website. Captures are saved in the app and uploaded to your account; they are not added to your personal photo library unless you choose to save them.",
              "Photo library: to pick existing photos to upload, or to save a photo from Found to your iPhone when you ask.",
              "Notifications: if you turn them on, your iPhone gives us a device token so we can alert you about new requests, bookings, and orders. We store the token with your account and stop using it if you turn notifications off or sign out.",
              "Face ID or Touch ID: if you turn on Face ID sign-in, your email and password are saved in your iPhone's Keychain, locked by Face ID or Touch ID. They never leave your phone, and Found never receives any face or fingerprint data.",
            ]} />
            <Body>
              Photos and videos you take in the app are kept on your phone until they finish uploading, so nothing is lost without signal. They are removed from the phone once your account has them.
            </Body>
          </div>

          {/* 4. How We Use Your Data */}
          <div id="section-4">
            <SectionHeading number={4} title="How We Use Your Data" />
            <Body>We use the data we collect to:</Body>
            <BulletList items={[
              "Build and run your Found website, dashboard, and app.",
              "Process your plan payments, and your customers' payments if you use Stripe Connect.",
              "Send you account emails, receipts, alerts, and support replies.",
              "Deliver leads, bookings, and orders from your website to you, and send the automatic replies you set up.",
              "Write and polish your website copy with AI, using only the business details you give us.",
              "Protect your forms and our service from spam, bots, and abuse.",
              "Fix problems and improve Found based on how it is used.",
              "Comply with our legal obligations.",
            ]} />
            <Body>
              We do not use your data for advertising. We do not sell your personal information, and we do not share it with data brokers.
            </Body>
          </div>

          {/* 5. Who We Share Your Data With */}
          <div id="section-5">
            <SectionHeading number={5} title="Who We Share Your Data With" />
            <Body>
              We share data only with the service providers we need to run Found, and only what each one needs:
            </Body>
            <BulletList items={[
              "Supabase: database, file storage, and sign-in. Your account, website content, photos, and leads are stored here.",
              "Vercel: hosting for foundco.app, the dashboard, and every Found website, plus bot protection for forms and visitor analytics on foundco.app.",
              "Stripe: payment processing and Stripe Connect payouts.",
              "Resend: email delivery for account emails, lead alerts, and automatic replies.",
              "Apple: delivery of push notifications to your iPhone.",
              "Sentry: error and crash reports so we can fix problems.",
              "Anthropic: AI that writes and polishes website copy from the business details you provide. It does not receive your customers' leads or contacts.",
              "Google: address and business-location lookups when you type an address.",
              "PostHog and Microsoft Clarity: analytics, including session recordings, for visitors to our own marketing site, foundco.app. They are not used in your dashboard, the app, or your customers' websites.",
            ]} />
            <Body>
              Each provider processes data only to deliver its service to us, under its own privacy terms.
            </Body>
            <Body>
              We may disclose data if required by law, a court order, or a government authority with jurisdiction over us. We will tell you about such a request when the law allows.
            </Body>
            <Body>
              If Found is acquired by or merged with another company, your data may be transferred to the new owner. We will notify you before that happens and explain your choices.
            </Body>
          </div>

          {/* 6. Your Lead and Contact Data */}
          <div id="section-6">
            <SectionHeading number={6} title="Your Lead and Contact Data" />
            <Body>
              When a consumer submits a form on your Found-powered website, they are giving their information to you, the business owner. Found stores that submission and delivers it to you, and uses it only for that delivery and the automatic reply you set up.
            </Body>
            <Body>
              If a consumer wants to know what data a Found-powered business has about them, they should contact that business directly. You are the one in charge of that customer relationship.
            </Body>
            <Body>
              If a consumer asks us to remove their data from a business&apos;s account, we will pass the request to the business owner and help with deletion if needed.
            </Body>
          </div>

          {/* 7. Cookies and Analytics */}
          <div id="section-7">
            <SectionHeading number={7} title="Cookies and Analytics" />
            <Body>
              We do not use advertising cookies or sell behavioral data to ad networks.
            </Body>
            <BulletList items={[
              "Dashboard and app: sign-in and session cookies to keep you logged in, and a cookie that remembers which business you are working on.",
              "foundco.app (our marketing site): Vercel Analytics, PostHog, and Microsoft Clarity measure visits and how people use the site, including session recordings, so we can improve it.",
              "Your Found-powered website: no tracking or advertising cookies, unless you add your own scripts. Forms run an invisible bot check.",
            ]} />
          </div>

          {/* 8. Deleting Your Account */}
          <div id="section-8">
            <SectionHeading number={8} title="Deleting Your Account" />
            <Body>
              You can delete your account yourself, in the FoundCo app or at my.foundco.app: tap the gear, then Account, then Delete my whole account. To delete just one business, open Business Info and tap Delete. You confirm with a code we email you.
            </Body>
            <BulletList items={[
              "Right away: your website goes offline, your Found subscription is canceled, any custom domain is disconnected, and team members lose access.",
              "For 30 days: you can change your mind. Sign back in and tap Restore.",
              "After 30 days: your photos, videos, leads, contacts, estimates, bookings, emails, and website content are permanently deleted. We keep only payment records, which tax law requires.",
            ]} />
            <Body>
              You can also email <a href="mailto:hello@foundco.app" className="transition-colors hover:text-white" style={{ color: SIGNAL_GREEN }}>hello@foundco.app</a> and we will do it for you.
            </Body>
          </div>

          {/* 9. Data Retention */}
          <div id="section-9">
            <SectionHeading number={9} title="Data Retention" />
            <Body>
              We keep your account data while your account is open. If you delete your account, we erase it after the 30-day restore window described above. You can delete individual leads, contacts, and photos from your dashboard at any time.
            </Body>
            <Body>
              We keep payment records (billing history and receipts) as required by law, generally for seven years. Error reports are kept only as long as our error-tracking service retains them. Form-protection data is kept for two days.
            </Body>
          </div>

          {/* 10. Your Rights */}
          <div id="section-10">
            <SectionHeading number={10} title="Your Rights" />
            <Body>
              You have the right to:
            </Body>
            <BulletList items={[
              "Access the personal data we hold about you.",
              "Correct any inaccurate data in your account.",
              "Delete your account and its data (except records the law requires us to keep).",
              "Get a copy of your content.",
              "Object to certain processing of your data.",
            ]} />
            <Body>
              To exercise any of these rights, email us at{" "}
              <a href="mailto:hello@foundco.app" className="transition-colors hover:text-white" style={{ color: SIGNAL_GREEN }}>hello@foundco.app</a>
              . We will respond within 30 days.
            </Body>
          </div>

          {/* 11. CCPA */}
          <div id="section-11">
            <SectionHeading number={11} title="California Residents (CCPA)" />
            <Body>
              If you are a California resident, the California Consumer Privacy Act (CCPA) gives you additional rights regarding your personal information.
            </Body>
            <Body>
              You have the right to:
            </Body>
            <BulletList items={[
              "Know what personal information we collect, use, and disclose.",
              "Delete personal information we have collected about you, subject to certain exceptions.",
              "Opt out of the sale of your personal information, though we do not sell personal information.",
              "Not be treated differently for exercising your CCPA rights.",
            ]} />
            <Body>
              Found does not sell personal information as defined under the CCPA, and does not share it for cross-context behavioral advertising.
            </Body>
            <Body>
              To exercise your CCPA rights, contact us at{" "}
              <a href="mailto:hello@foundco.app" className="transition-colors hover:text-white" style={{ color: SIGNAL_GREEN }}>hello@foundco.app</a>
              {" "}with the subject line &quot;CCPA Request.&quot;
            </Body>
          </div>

          {/* 12. Children */}
          <div id="section-12">
            <SectionHeading number={12} title="Children's Privacy" />
            <Body>
              Found is a business tool and is not directed at children under 13. We do not knowingly collect personal information from anyone under 13. If you believe we have, contact us at hello@foundco.app and we will delete it promptly.
            </Body>
          </div>

          {/* 13. Changes */}
          <div id="section-13">
            <SectionHeading number={13} title="Changes to This Policy" />
            <Body>
              We may update this Privacy Policy from time to time. When we do, we update the &quot;Last updated&quot; date at the top of this page. For material changes, we email the address on your account. Continuing to use Found after an update takes effect means you accept the revised policy.
            </Body>
          </div>

          {/* 14. Contact */}
          <div id="section-14">
            <SectionHeading number={14} title="Contact Us" />
            <Body>
              For any privacy-related questions or requests:
            </Body>
            <div
              className="mt-6 rounded-2xl p-7"
              style={{ backgroundColor: "rgba(50,208,116,0.05)", border: "1px solid rgba(50,208,116,0.15)" }}
            >
              <p className="text-sm font-black text-white mb-1">Found Co Apps LLC</p>
              <p className="text-sm text-white/55 mb-1">Tucson, Arizona, USA</p>
              <a
                href="mailto:hello@foundco.app"
                className="text-sm font-medium transition-colors hover:text-white"
                style={{ color: SIGNAL_GREEN }}
              >
                hello@foundco.app
              </a>
            </div>
          </div>

        </div>
      </section>

      {/* Footer strip */}
      <div
        className="px-6 py-10 md:px-10 text-center"
        style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
      >
        <p className="text-xs text-white/25 font-medium">
          &copy; {new Date().getFullYear()} Found Co Apps LLC. All rights reserved.{" "}
          <Link href="/terms" className="underline transition-colors hover:text-white/50" style={{ color: "rgba(255,255,255,0.25)" }}>
            Terms of Service
          </Link>
        </p>
        <nav aria-label="Footer" className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-3 text-xs text-white/40">
          <Link href="/support" className="underline hover:text-white/60">Support</Link>
          <Link href="/about" className="underline hover:text-white/60">About</Link>
          <Link href="/contact" className="underline hover:text-white/60">Contact</Link>
          <Link href="/plans" className="underline hover:text-white/60">Plans</Link>
        </nav>
      </div>

    </div>
  )
}

/* ── Sub-components ── */

function SectionHeading({ number, title }: { number: number; title: string }) {
  return (
    <div className="mb-5 flex items-baseline gap-3">
      <span className="text-xs font-black tabular-nums" style={{ color: SIGNAL_GREEN }}>
        {String(number).padStart(2, "0")}
      </span>
      <h2 className="text-2xl font-normal text-white md:text-3xl">{title}</h2>
    </div>
  )
}

function Subheading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mt-7 mb-3 text-base font-semibold text-white/80">
      {children}
    </h3>
  )
}

function Body({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 text-base font-medium leading-8 text-white/55">
      {children}
    </p>
  )
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-3 pl-1">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="mt-[11px] h-1 w-1 shrink-0 rounded-full" style={{ backgroundColor: SIGNAL_GREEN }} />
          <span className="text-base font-medium leading-8 text-white/55">{item}</span>
        </li>
      ))}
    </ul>
  )
}
