import { isLaunchTrialPeriod, LAUNCH_TRIAL_DAYS, STANDARD_TRIAL_DAYS } from "@/lib/freeTrial"

const SIGNAL_GREEN = "#32D074"

// Free-trial banner above plan cards. Holiday launch through Jan 16, 2027,
// then the standing 14-day trial.
export default function FreeTrialBanner({ className = "" }: { className?: string }) {
  const launch = isLaunchTrialPeriod()
  return (
    <div
      className={`mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl px-5 py-3.5 text-center ${className}`}
      style={{ backgroundColor: "rgba(50,208,116,0.10)", border: "1px solid rgba(50,208,116,0.35)" }}
    >
      {launch && <span className="text-xs font-black uppercase tracking-[0.16em]" style={{ color: SIGNAL_GREEN }}>Holiday launch</span>}
      <span className="text-base font-bold text-white md:text-lg">
        Try any plan free for {launch ? LAUNCH_TRIAL_DAYS : STANDARD_TRIAL_DAYS} days.
      </span>
      <span className="text-sm font-medium text-white/60">
        {launch ? "Sign up by Jan 16. $0 today." : "$0 today. Cancel anytime."}
      </span>
    </div>
  )
}
