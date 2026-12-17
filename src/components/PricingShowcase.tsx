"use client"

import Link from "next/link"
import type { FoundPlanKey } from "@/lib/foundPlans"
import { isLaunchTrialPeriod, LAUNCH_TRIAL_DAYS, STANDARD_TRIAL_DAYS } from "@/lib/freeTrial"

// Jony-led pricing section (approved Dec 16, 2026): the free trial is the
// headline, Pro sits in the spotlight, a FoundCo phone shows what you get.
// Used on /plans and the home page pricing section.

const GREEN = "#32D074"
const BLACK = "#080A09"

const PLANS: Array<{ key: FoundPlanKey; name: string; line: string; price: number; features: string[]; featured?: boolean }> = [
  {
    key: "found",
    name: "Found Starter",
    line: "Your website, done for you.",
    price: 29,
    features: ["Five-page website, written for you", "We keep it running. You never touch the tech.", "Photos and videos from your phone", "Leads straight to your phone"],
  },
  {
    key: "found_pro",
    name: "Found Pro",
    line: "Follow up with every lead. Automatically.",
    price: 49,
    features: ["Everything in Starter", "Automatic follow-up emails", "Client list and job history", "Pick one extra: booking, estimates or online orders"],
    featured: true,
  },
  {
    key: "found_business",
    name: "Found Business",
    line: "Run the whole business.",
    price: 79,
    features: ["Everything in Pro", "Estimates and online payments", "Booking calendar", "Online orders and email marketing"],
  },
]

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" className="mt-[3px] shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="rgba(50,208,116,.15)" />
      <path d="M7.5 12.5l3 3 6-6.5" stroke={GREEN} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function PricingShowcase({
  headingLevel = "h2",
  startHrefBase,
  onStart,
  compareHref,
  compareLabel = "Compare every feature",
}: {
  headingLevel?: "h1" | "h2"
  // Plans page links each button to `${startHrefBase}${planKey}`; the home
  // page opens its signup drawer through onStart instead.
  startHrefBase?: string
  onStart?: (plan: FoundPlanKey) => void
  compareHref?: string
  compareLabel?: string
}) {
  const launch = isLaunchTrialPeriod()
  const days = launch ? LAUNCH_TRIAL_DAYS : STANDARD_TRIAL_DAYS
  const Heading = headingLevel

  return (
    <section className="relative overflow-hidden px-6 pb-20 pt-16 md:px-10 md:pb-28 md:pt-24" style={{ backgroundColor: BLACK }}>
      <style>{`
        @keyframes ps-rise { from { transform: translateY(24px); opacity: 0 } }
        @keyframes ps-drop { from { transform: translateY(-26px); opacity: 0 } }
        .ps-card { animation: ps-rise .8s ease-out both }
        .ps-alert { animation: ps-drop 1s cubic-bezier(.2,.9,.3,1.2) .6s both }
        @media (prefers-reduced-motion: reduce) { .ps-card, .ps-alert { animation: none } }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 h-[900px]"
        style={{ background: "radial-gradient(50% 45% at 50% 30%, rgba(50,208,116,.26), rgba(50,208,116,.06) 55%, transparent 75%)" }}
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="text-center">
          <span
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold"
            style={{ color: GREEN, backgroundColor: "rgba(50,208,116,.1)", border: "1px solid rgba(50,208,116,.3)" }}
          >
            <span className="h-[7px] w-[7px] rounded-full" style={{ backgroundColor: GREEN, boxShadow: `0 0 10px ${GREEN}` }} />
            {launch ? "Launch special · ends Jan 16" : "Free trial on every plan"}
          </span>
          <Heading className="mt-6 text-[clamp(56px,12vw,150px)] font-light leading-[0.95] tracking-[-0.04em] text-white">
            <span className="font-extrabold" style={{ color: GREEN }}>$0</span> for {days} days.
          </Heading>
          <p className="mt-3 text-[clamp(20px,2.4vw,28px)] font-light text-white">Any plan. Your site live today.</p>
          <p className="mt-3 text-base text-white/55">Card at signup. Nothing charged until your trial ends. Cancel anytime.</p>
        </div>

        <div className="mt-14 grid grid-cols-1 items-center gap-5 md:mt-20 md:grid-cols-[1fr_1.12fr_1fr]">
          {PLANS.map((plan, i) => {
            const featured = !!plan.featured
            const ctaClass = "block min-h-[44px] rounded-full py-4 text-center text-[15px] font-extrabold transition hover:opacity-90"
            const ctaStyle = featured
              ? { backgroundColor: GREEN, color: BLACK, boxShadow: "0 12px 30px -8px rgba(50,208,116,.6)" }
              : { border: "1px solid rgba(255,255,255,.18)", color: "white" }
            return (
              <article
                key={plan.key}
                className={`ps-card flex flex-col gap-[18px] rounded-[28px] ${featured ? "order-first px-8 pb-8 pt-9 md:order-none md:-my-4" : "px-7 pb-7 pt-7"}`}
                style={{
                  animationDelay: `${0.1 + i * 0.1}s`,
                  ...(featured
                    ? {
                        background: "linear-gradient(180deg,#112117,#0d140f 60%)",
                        border: "1px solid rgba(50,208,116,.55)",
                        boxShadow: "0 0 0 1px rgba(50,208,116,.15), 0 30px 80px -20px rgba(50,208,116,.35), 0 40px 90px rgba(0,0,0,.6)",
                      }
                    : { backgroundColor: "#101311", border: "1px solid rgba(255,255,255,.08)" }),
                }}
              >
                {featured && (
                  <span className="self-start rounded-full px-3 py-1 text-xs font-extrabold" style={{ backgroundColor: GREEN, color: BLACK }}>
                    Recommended
                  </span>
                )}
                <p className="text-[15px] font-semibold" style={{ color: featured ? GREEN : "rgba(255,255,255,.55)" }}>{plan.name}</p>
                <p className="text-xl font-semibold leading-tight tracking-[-0.01em] text-white">{plan.line}</p>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[clamp(52px,5vw,72px)] font-light leading-none tracking-[-0.04em] text-white">$0</span>
                  <span className="text-[15px] text-white/55">
                    for {days} days, then <b className="font-semibold text-white">${plan.price}/month</b>
                  </span>
                </div>
                <ul className="grid gap-[11px]">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-[15px] text-white/80">
                      <Check />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                {onStart ? (
                  <button type="button" onClick={() => onStart(plan.key)} className={ctaClass} style={ctaStyle}>
                    Start free
                  </button>
                ) : (
                  <Link href={`${startHrefBase ?? "/?start=1&plan="}${plan.key}`} className={ctaClass} style={ctaStyle}>
                    Start free
                  </Link>
                )}
                <p className="-mt-1.5 text-center text-[13px] text-white/35">No charge today</p>
              </article>
            )
          })}
        </div>

        {compareHref && (
          <p className="mt-10 text-center">
            <a href={compareHref} className="border-b border-white/10 pb-0.5 font-semibold text-white/55 hover:text-white">
              {compareLabel}
            </a>
          </p>
        )}

        {/* What you get: a FoundCo phone with a new lead arriving. */}
        <div className="relative mt-16 flex flex-col items-center md:mt-24">
          <div
            className="relative h-[600px] w-[290px] rounded-[52px] p-[11px]"
            style={{ background: "linear-gradient(145deg,#3a3d3b,#141615 40%,#2a2d2b)", boxShadow: "0 50px 120px rgba(0,0,0,.7), 0 0 0 1px rgba(255,255,255,.08)" }}
            aria-label="FoundCo app on an iPhone showing a new estimate request"
            role="img"
          >
            <div className="relative h-full overflow-hidden rounded-[42px] px-4 pb-4 pt-[58px]" style={{ backgroundColor: BLACK }}>
              <div className="absolute left-1/2 top-3 h-7 w-24 -translate-x-1/2 rounded-[20px] bg-black" />
              <div className="absolute left-[26px] right-[26px] top-4 flex justify-between text-[13px] font-semibold text-white">
                <span>9:41</span><span>100%</span>
              </div>
              <div className="ps-alert mb-[18px] flex gap-2.5 rounded-[20px] border border-white/10 p-3" style={{ backgroundColor: "rgba(40,44,41,.92)", boxShadow: "0 14px 30px rgba(0,0,0,.5)" }}>
                <div className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[9px] border border-white/10" style={{ backgroundColor: BLACK }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9" width="16" height="6" rx="3" fill="none" stroke={GREEN} strokeWidth="2" /></svg>
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-white">New estimate request</p>
                  <p className="text-xs leading-snug text-white/55">Maria G. wants a quote for a bonus room theater.</p>
                </div>
                <span className="ml-auto text-[11px] text-white/35">now</span>
              </div>
              <p className="mx-1 mb-3.5 mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-white">Good morning.</p>
              {[
                { k: "Requests", v: "3 new", hot: true },
                { k: "Estimates sent", v: "$9,565" },
                { k: "Site visits this week", v: "214" },
              ].map((tile) => (
                <div key={tile.k} className="mb-2.5 rounded-[18px] border p-3.5" style={{ backgroundColor: "#121513", borderColor: tile.hot ? "rgba(50,208,116,.4)" : "rgba(255,255,255,.08)" }}>
                  <p className="text-xs text-white/55">
                    {tile.hot && <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: GREEN }} />}
                    {tile.k}
                  </p>
                  <p className="text-[22px] font-semibold text-white">{tile.v}</p>
                </div>
              ))}
              <div className="absolute inset-x-3.5 bottom-3.5 flex h-14 items-center justify-around rounded-[28px] border border-white/10" style={{ backgroundColor: "rgba(30,33,31,.9)" }}>
                {[0, 1, 2, 3, 4].map((n) => (
                  <span key={n} className="h-[22px] w-[22px] rounded-[7px]" style={{ backgroundColor: n === 0 ? GREEN : "rgba(255,255,255,.18)" }} />
                ))}
              </div>
            </div>
          </div>
          <p className="mt-4 text-[13px] text-white/35">Sample data</p>
        </div>
      </div>
    </section>
  )
}
