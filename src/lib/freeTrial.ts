// Standard free trial for new Found signups (approved Dec 16, 2026).
// Signups through Jan 16, 2027 (Arizona) get 30 days free (launch special);
// from Jan 17, 2027 every new signup gets 14 days free. Card is collected at
// signup and nothing is charged until the trial ends. Apple's in-app offer
// matches: 1 month free through Jan 16, then 2 weeks free from Jan 17.

// Arizona has no daylight saving: midnight Jan 17 2027 MST = 07:00 UTC.
export const LAUNCH_TRIAL_CUTOFF = new Date("2027-01-17T07:00:00.000Z")
export const LAUNCH_TRIAL_DAYS = 30
export const STANDARD_TRIAL_DAYS = 14

export function freeTrialDaysAt(now: Date = new Date()) {
  return now < LAUNCH_TRIAL_CUTOFF ? LAUNCH_TRIAL_DAYS : STANDARD_TRIAL_DAYS
}

export function freeTrialEndAt(now: Date = new Date()) {
  return new Date(now.getTime() + freeTrialDaysAt(now) * 24 * 60 * 60 * 1000)
}

export function isLaunchTrialPeriod(now: Date = new Date()) {
  return now < LAUNCH_TRIAL_CUTOFF
}

// Only a business that has never had a Found subscription gets the free
// trial. A canceled business coming back pays from day one.
export function isEligibleForFreeTrial(subscriptionStatus: string | null | undefined) {
  return !subscriptionStatus
}
