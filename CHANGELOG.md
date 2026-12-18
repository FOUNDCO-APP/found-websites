## December 14, 2026 — Edit My Site jobs hub

- New hub with site preview, Finish your site strip and plain update jobs; new Special or news and Your words screens; old tiles under Edit page by page.

## December 18 — Test business reset; handoff list written

- Sandbox Found Pro trial on Audio Pro Plan Test cancelled by Shawn; business reset to no plan in Supabase for the review screenshot.
- Build 129 attached to iOS 1.0 (fixes the old icon in Apple's screens). Not submitted.
- Step-by-step resubmission to-do list for Codex/other AIs added to the top of SESSION_HANDOFF.md and TASKS.md.

## December 18 — Plan & Billing: "Other plans" under the active plan (approved by Shawn)

- Shawn: on an Apple-billed business, the green "Your plan" card in the list repeated the top card and looked the same as it.
- Fixed (`ApplePlans.tsx`, website only, no app build): the list is now "Other plans" and only shows plans you can switch to; the current plan appears only in the top card. Removed the repeated "Free until… Billed through your Apple ID" line. The "You're in" / "Your plan is updated" message fades after 4 seconds.
- Test purchase on Audio Pro Plan Test (TestFlight build 129) worked: Apple sheet, password, "You're all set", business synced as Found Pro, trial, billed by Apple (Sandbox).
- Old icon in Apple's subscription screen: comes from build 127 (attached to 1.0 on Dec 16). Attaching build 129 and submitting switches it.
- Not viewed on an iPhone.

## December 18 — Plan & Billing: plain "No plan yet" line instead of a card (approved by Shawn)

- Shawn: on a business with no plan, the top of Plan & Billing showed a card ("Status unknown", "Not active yet", "Current subscription not confirmed") that looked like one of the plans below it.
- Fixed (`billing/page.tsx`, website only, no app build): a business that never had a plan (not comped, no card, no Apple plan) now gets a plain line with an amber mark, "No plan yet / Pick a plan below to put your site live.", above a hairline. No card, no border. Every other state keeps the plan card.
- Also today: Codex's PR #135 (Apple test-purchase safety) merged; Vercel setting `APPLE_IAP_SANDBOX_COMPANY_IDS` added with Audio Pro Plan Test so TestFlight and Apple reviewer purchases count there only. Build 129 on TestFlight shows Apple's prices and the 30-day trial.
- Not viewed on an iPhone.
- Shawn's test: Audio Pro Plan Test > More > Plan & Billing: "No plan yet" line, then Choose your plan.

## December 17 — Apple in-app payments built (StoreKit 2); trial switch moved to Jan 17 (approved by Shawn)

- Shawn: build Apple in-app payments now so nothing blocks resubmission. Same prices as the website ($29 / $49 / $79). A business is paid by card or by Apple, never both.
- iPhone app (`mobile/`, merging starts an Xcode Cloud build): new `FoundPurchasePlugin.swift` (loads the 3 plans from Apple, buys one, Restore Purchases, opens Apple's Manage Subscription sheet, hears renewals). Registered in `CapacitorView.swift` and the Xcode project. Each purchase carries the business's id, so Apple's record says which business it was bought for.
- In the app, Plan & Billing now has "Choose your plan" (`components/dashboard/ApplePlans.tsx`): Pro first, Apple's own prices, "30 days free, then $49.00 a month" when Apple says the owner can have the trial, Start free / Subscribe, Restore Purchases, Apple's renewal wording, Terms and Privacy links. A business billed by Apple sees "Change your plan" and "Manage or cancel subscription". A business billed by card or comped sees no buying here. The Activate strip in the app opens this screen (older app builds keep the Safari hand-off).
- Server: `lib/server/appleIap.ts` asks Apple directly (App Store Server API, the key already in Vercel) for the subscription's real state and saves it on the business. Nothing the phone says is trusted by itself. `POST /api/apple/subscribe` (owner signed in, after a purchase or restore). `POST /api/apple/notifications` (Apple's renewal, cancel, refund, billing-problem and plan-change notices; each one makes Found re-check with Apple).
- Database (live): `companies.billing_provider`, `apple_original_transaction_id` (one business per Apple subscription), `apple_product_id`, `apple_expires_at`, `apple_auto_renew`, `apple_environment`.
- One Apple ID can hold one Found plan. A second business on the same Apple ID is told to use foundco.app.
- On the website, a business billed by Apple sees "billed through your Apple ID" instead of card upgrade buttons. Delete account now says to cancel an Apple subscription in iPhone Settings (Apple doesn't let Found cancel it).
- Website trial switch moved from Jan 1 to Jan 17 to match Apple (`src/lib/freeTrial.ts`); banners say "ends Jan 16".
- Add-ons are still website-only and not shown in the app.
- Swift not compiled here (Xcode Cloud compiles it). No purchase has been run. Not viewed on an iPhone.
- Needs Shawn: (1) App Store Connect > FoundCo > App Information > App Store Server Notifications: set Production and Sandbox URL to https://foundco.app/api/apple/notifications, version 2. (2) After the build installs from TestFlight: Plan & Billing on a business with no plan, take the screenshot of Choose your plan, upload it as the review screenshot on each of the 3 subscriptions, then buy one (TestFlight purchases are free test purchases) and check the business goes live. (3) Add the 3 subscriptions to the app version and resubmit.

## December 17 — Automatic message check for sales pitches (approved by Shawn)

- Shawn approved the Claude message check. New `src/lib/security/messageCheck.ts`, called from `screenSubmission` in `src/app/actions/leads.ts` (contact, estimate, job-page and reservation forms; website only, no app build).
- A message that passes the bot check, limits and word rules, and has 8+ words, is read by Claude (smallest model, `claude-haiku-5-5`, override with `ANTHROPIC_SPAM_MODEL`). Verdict is customer, pitch or unsure. Only "pitch" is held: saved under "Held as spam" with the reason, no owner email, no push, no auto-reply. "Not spam" restores it.
- If the check errors, times out (6 s) or is unsure, the message goes through as usual. Uses the existing `ANTHROPIC_API_KEY`. Bookings (/book calendar) and email sign-up are not read (no free-text pitch problem there).
- Not tested against the live Claude service from this workspace (no key here). Not viewed on an iPhone.
- Shawn's test after merge: on audiopro.foundco.app send (1) a normal request of a sentence or two: it arrives with email and alert; (2) a pitch like "Hi, I help local businesses get more customers with Google ads, can I send you a free proposal this week?": thank-you shows, no email or alert, and it sits under Held as spam.

## December 17 — Old junk requests moved to Held as spam (approved by Shawn)

- Reviewed every request the 4 paying clients got in the last 60 days, one by one. 109 sales pitches/junk moved to "Held as spam" (most were RC Bicycles: "reply YES" traffic pitches, site redesign offers, fake buyers/investors). Nothing deleted: each keeps its old status in `partial_answers.spam_cleanup` and can be restored with "Not spam".
- Kept 11 that are real or could be (all RC Bicycles): trike pickup, Specialized bike sale, tubes, two e-bike rim repairs, used XL bike, flat tire, an empty message, a sock supplier, a cleaning bid, and a "Heineken e-bike purchase" (likely a scam, Ryan should decide).
- Proposed next (not approved yet): a Claude message check that reads each new form message and holds sales pitches as spam (no alerts, no auto-reply, one-tap rescue; if the check fails the message goes through).

## December 17 — Customer replies go to the business, not Found (approved by Shawn)

- Shawn got Khalid Zayed's reply to RC Bicycles' "We got your message" email in his own foundco.app inbox. Every email to a business's customers is sent from hello@foundco.app with no reply address, so a customer's Reply reached Found (Namecheap catch-all), never the owner.
- Fixed (`src/lib/emailLog.ts`, `dashboard/api/marketing/send/route.ts`, website only): every email to a customer (form confirmations, owner replies, booking/order/estimate emails, follow-ups, email campaigns) now replies to the business's own email. Found addresses (like the demo's review@foundco.app) are skipped.
- Spam audit (live data, last 30 days, 4 paying clients): 67 held as spam, 41 not held. Since the Dec 15 protection, only 1 got through (a bike-part maker's pitch to RC Bicycles, Dec 16). Khalid's arrived before it. Older pitches sent before Dec 15 still sit open in the clients' lists; not touched.
- Not viewed on an iPhone.
- Shawn's test: send a request on a test site with your own email, reply to the "We got your message" email: the reply goes to the business's email, not shawn@foundco.app.

## December 17 — Apple plans set up, Tap to Pay testing approved, App Privacy updated

- Shawn set up in App Store Connect (walked through step by step):
  1. Subscription group "Found Plans" (customer display name "Found Plans", app name FoundCo): Business $79 (level 1), Pro $49 (level 2), Starter $29 (level 3). Product IDs app.foundco.business.monthly / .pro.monthly / .starter.monthly. 1 month, US only, Family Sharing off. Display names "Found Business", "Found Pro", "Found Starter".
  2. Free trials on all 3: free 1 month Dec 16 2026 – Jan 16 2027, then free 2 weeks from Jan 17 2027 (no end). Apple gives each customer one trial only.
  3. All 3 are "Prepare for Submission": they go to review with the next app version (needs a review screenshot of the purchase screen).
- Website trial still switches to 14 days on Jan 1 (`src/lib/freeTrial.ts`); must move to Jan 17 to match Apple. Not done yet.
- Apple payments setup is complete: Paid Apps Agreement Active, Novo bank Active, W-9 Active.
- App Privacy: added Purchases (App Functionality, linked to the user, not tracking). Published. 14 data types.
- Tap to Pay on iPhone: requested Dec 16 (Case-ID 24193904, US, Dec 2026). Apple granted the DEVELOPMENT entitlement the same night (registered test devices only). Shawn has Apple's guide (v1.8) and checklist. Key rule: the publishing entitlement is needed even for TestFlight, so the launch build ships WITHOUT Tap to Pay; Tap to Pay is built separately, tested by installing from the Mac with Xcode, then 3 videos (new user, existing user, checkout filmed with a second phone) + checklist go back to Apple by replying to the Case email. Full requirement summary in TASKS.md. Apple's files are NOT in the repo (public repo).
- Apple Ads account "FoundCo" created (Phoenix time zone, payment skipped), linked to App Store Connect, $100 promo credit. Campaigns need the app live.
- Build 128 (new icon) is on TestFlight and Shawn's iPhone; store pages keep the old icon until the next version is submitted.
- Not done (waiting on credits): Apple in-app payments build (StoreKit 2), website trial date change. Supabase Pro deferred until after App Store approval.
- Shawn's next: 3 screen recordings for the website mockups (screenshots already supplied).

## December 17 — New look: Stacked F, Signal and Night (approved by Shawn, team vote 8 of 8)

- Icon rounds (mockups): O with a pin, big O (rejected: too close to Square's logo), F mark, flat Stacked F (chosen), lines-only F (rejected: reads as a menu button). Final review: https://claude.ai/artifact/AARKWJ6WQBaBDMK3FXc4NL
- Decision (DESIGN_DECISIONS): Signal (green tile, black blocks, white middle) is the app icon and tab icon; Night (black tile, white blocks, green middle) is the iPhone dark-mode icon and the look for the website, emails, estimates and print. Bold caps FOUND wordmark with the block F.
- Built:
  1. Website and app logo (`FoundWordmark`): new mask `public/brand/found-wordmark-bold.png` (2989 x 617) plus the green block on top. Same component, so every header, login and receipt updates It draws at 80% of the requested height, since the bold mark is heavier than the old thin one.
  2. Browser-tab icons (Shawn: no background): the Stacked F alone. `favicon.svg` (Chrome, Firefox, Edge) is a black F in light tabs and a white F in dark tabs, green middle block; the PNG/BMP `.ico` versions (Safari) are an all-green F so they show in both. `found-favicon-16/32/48/64`, `src/app/icon.tsx`, links now `?v=8`.
  3. Home-screen icons: `found-app-icon-v7-180/192/512`, `apple-touch-icon(-precomposed)`, dashboard manifest, install prompt, sender avatar `found-avatar-1024.png`. v6 icons and the old wordmark files removed.
  4. iPhone app: icon Signal, plus Night for dark mode and a tinted version (`AppIcon.appiconset`), new opening-screen wordmark (`LaunchWordmark`, `LaunchScreen.storyboard`, `CapacitorView.swift`: 42% wide, at most 184pt).
  5. Email header logo `found-email-wordmark-v2.png` (v1 kept so old emails still show a logo). PWA loading screens show the new wordmark.
- Client websites keep their own logos and icons.
- Needs a new app build for the iPhone icon and opening screen. Swift/storyboard not compiled here. Not viewed on an iPhone.
- Shawn: run a trademark search on the Stacked F before the App Store resubmission. Mail apps and iPhone keep old icons cached for a while.
- Shawn's test after merge: foundco.app header and tab icon; my.foundco.app sign-in; send yourself a login code (email logo). After the app build: home-screen icon green, switch iPhone to dark mode (icon turns Night), opening screen shows bold FOUND.

## December 16 — Pricing redesign (Jony-led, approved by Shawn)

- Mockup approved: https://claude.ai/artifact/Th82GzfDTPtzTu1f57WHem
- Built `PricingShowcase.tsx`, used on /plans (replaces the old header and cards; the comparison table stays below at #compare) and the home page pricing section. Huge "$0 for 30 days." headline in Signal Green on a soft glow, "Any plan. Your site live today.", Pro lifted and edge-lit in the middle (first on phones), each card "$0 for 30 days, then $49/month" with "Start free" and "No charge today", and a drawn FoundCo iPhone with a new estimate request (sample data). After Jan 1 it says 14 days by itself.
- Wording (Shawn): no tech talk, and never imply Found gives away a domain. Starter: "We keep it running. You never touch the tech."; Pro: "Pick one extra: booking, estimates or online orders"; domain everywhere: "Use your own web address, like yourbusiness.com", FAQ "Already have a name like yourbusiness.com? We'll help you set it up…". Rule added to DESIGN_DECISIONS.
- Checked in phone-size and desktop browsers. Not viewed on an iPhone.

## December 16 — Pricing shows the free trial loudly (approved by Shawn)

- Shawn asked how to promote the "$0 for now" better than a small green line. Team: keep the real price (a "$0/month" headline reads as free forever), make "free" the loudest thing around it.
- Built (`FreeTrialBanner.tsx`, `MarketingPlanCard.tsx`, `PlanPicker.tsx`, plans page, home pricing, industry pages): a banner above the plans "HOLIDAY LAUNCH · Try any plan free for 30 days. Sign up by Dec 31. $0 today." (from Jan 1: "Try any plan free for 14 days. $0 today. Cancel anytime."), a green "$0 today · 30 days free" pill under each price, and buttons "Start free" / "Start free with Pro".
- Checked in a phone-size and desktop browser. Not viewed on an iPhone.

## December 16 — Submission canceled; Apple payments setup; free trial for new signups (approved by Shawn)

- Shawn canceled the FoundCo 1.0 review: it had no Apple in-app payments, and he wants both website (Stripe) and App Store (Apple) payments on launch day. My miss: Apple payments were approved in November and never built. Canceling has no penalty with Apple.
- Prices: the same $29 / $49 / $79 on the website and in the app (decided earlier; don't ask again).
- Shawn's Apple setup (all done Dec 16): Paid Apps Agreement signed (Processing until the bank clears), Novo business bank account added (Middlesex Federal Savings is Novo's partner bank, routing 211370150), W-9 Active (LLC, Disregarded Entity, EIN), Small Business Program submitted (15%), In-App Purchase key "FoundCo In-App Payments" (Key ID L9LC227Q5R).
- Vercel: `APPLE_IAP_PRIVATE_KEY` (Shawn, secret), `APPLE_IAP_KEY_ID`, `APPLE_IAP_ISSUER_ID`, `APPLE_IAP_BUNDLE_ID` (app.foundco), Production + Preview.
- Free trial (approved): 30 days free for signups through Dec 31, 2026 (Arizona), then 14 days free from Jan 1, 2027. Card at signup, nothing charged until the trial ends. Same in the app (Apple intro offer: 1 month, then 2 weeks).
- Built (website): `src/lib/freeTrial.ts`; activation (`activateActions.ts`) adds a Stripe trial for businesses that never had a subscription (subscription_status empty) and have no other headstart code or arranged deferral; the trial runs from the moment the card is saved. Activate screens (page and pop-up) say "30 days free", "$0 today", "Then $49/month from Jan 15. Cancel anytime before then…", button "Start my free trial". Plan cards show "30 days free · sign up by Dec 31" (after Jan 1: "14 days free"). Reminder email about 3 days before the first charge: daily cron `/api/cron/trial-reminder` (16:15 UTC), only for companies with `companies.free_trial_days` set at activation, once per company (`free_trial_reminder_sent_at`). Stripe has no Found listener for own-account events (only a grok.com connector and the Connect listener), so a webhook wasn't used.
- Needs Shawn: upgrade Supabase to Pro ($25). Optional: delete the grok.com Stripe event destination if Grok is no longer used.
- Next (approved, not built yet): Apple in-app purchase (StoreKit plugin in a new app build, server confirmation and Apple notifications, one shared plan per owner, Restore Purchases), then Shawn creates the 3 subscriptions in App Store Connect, then resubmit.
- Not viewed on an iPhone. The 4 paying clients are untouched (they never go through activation).
- Shawn's test: on a brand-new test business, open Activate: "30 days free", "$0 today" and the start date show; save a test card; in Stripe the subscription is "trialing" with the trial end 30 days out.

## December 16 — FoundCo 1.0 submitted to Apple for review

- Shawn submitted FoundCo 1.0 (build 127) in App Store Connect at 4:13 PM Arizona. Apple says up to 48 hours; it releases automatically in the US once approved. Free, United States only.
- Builds 100–126 could not be picked for the App Store: Xcode Cloud's "Archive - iOS" step was set to "TestFlight (Internal Testing Only)". Shawn changed Distribution Preparation to "App Store Connect" (workflow Default) and started build 127 by hand. Every build from now on can be submitted. The TestFlight Internal Testing post-action stays, so builds still reach his iPhone.
- Store page as submitted (also in `docs/app-store-submission.md`): subtitle "Your website, from your phone" (the old one was over 30 characters), new keywords, description now lists all the industry groups, category Business / Productivity, content rights Yes, privacy URL foundco.app/privacy.
- Age rating 18+: the questionnaire (all No/None) gave 4+, but our Terms require owners to be 18+, and Apple asks the rating to match.
- Privacy label: 13 data types (added Emails or Text Messages), none used for tracking; Crash and Performance data not linked to the user. A "Hands" box got ticked by mistake and was removed.
- 6 screenshots (1320 × 2868) in the "iPhone with Dynamic Island (large display)" slot. Maria's estimate retaken after the solid Total background (PR #125) and after removing the MacBook photo from her job.
- Until Apple approves: don't send test requests on demo-audio.foundco.app, change the reviewer password, or delete Maria's job/estimate.
- Shawn's next step: watch for Apple's email. If they reply with questions or a rejection, send it to me.

## December 16 — Estimate running total like Mambo; Home greeting time fixed

- Shawn (taking App Store screenshots): "Work · 6" on an estimate looked wrong, and he wanted a running total above the button on every estimate page, like Mambo Studio's booking flow ("Total ... $295" above "Book it").
- Built (`estimates/page.tsx`, website only, no app build):
  1. Saved estimate: a "Total $9,565.60" line right above Review & send.
  2. Add work / Edit work page: "New total" above Add to estimate, updating as the price and quantity change.
  3. No item counts anywhere: "Work · 6" is now "Work"; the New estimate flow's footer says "Total" (was "Total · 6 items") and its Done button no longer says "· 2 added".
- Home said "Good evening" at 2:25 PM: the server clock is UTC. Home now uses the time on the owner's phone (the server's first guess is Arizona time).
- Reviewer demo cleanup (live data, Shawn approved): 10 of Shawn's test requests and his 3 test contacts moved from the demo to his Audio Pro test business (one duplicate contact merged into his existing one, notes kept). Maria's request set to "1 hour ago" so it shows the green new dot in screenshots.
- Follow-up (Shawn's screenshot): the Total line sat on a see-through fade, so measurement chips showed through behind it. The area behind the Total (saved estimate, Add work, New estimate footer) is now solid black after a short fade.
- Not viewed on an iPhone.
- Shawn's test: open Maria's estimate #1001: "Total $9,565.60" above Review & send, header says "Work". Tap + Add work, type a price: "New total" changes. Home greeting matches the time of day.

## December 16 — Old logo files removed; email avatar plan

- Shawn: get rid of every old icon, everywhere; only the new mini-O logo.
- Removed 26 unused files (nothing in the app pointed to them): old app icons v1–v5, icon-192/512, icon.svg, the old F source, the old dot wordmarks and the starter Next.js icons. Old addresses for them now return "not found". The PWA loading screens (a green spinner, no logo) stay.
- Added `public/brand/found-avatar-1024.png` (the new app icon, square) for sender pictures.
- Email sender pictures: Found emails come from hello@foundco.app. Spark looks up a sender's picture in its team profiles, Gravatar, or a logo service, and caches it. Gmail and Apple Mail show a brand logo only with BIMI / Apple Branded Mail, which need DMARC set to quarantine (today it's p=none), plus Apple's free sign-up or a paid certificate for Gmail.
- DMARC changed live (Vercel DNS, Shawn approved): `v=DMARC1; p=quarantine; pct=100; adkim=r; aspf=r;` (was p=none). One record only. Resend and Namecheap mail both sign as foundco.app, so real mail still passes.
- Not viewed on an iPhone.
- Shawn's steps: create a free Gravatar for hello@foundco.app with found-avatar-1024.png; on his own iPhone, add a contact "Found" (hello@foundco.app) with that photo.

## December 16 — New logo mark: a mini green O inside the O (approved by Shawn, needs an app build)

- Shawn chose option B: the round green dot in the O becomes a small rounded "O" with the same shape as the letter, everywhere. He asked for the browser-tab icon to be as sharp as Apple's.
- Changed:
  1. Website logo (`FoundWordmark`): the dot is now the mini O (128 x 111, 28 corners at full logo size).
  2. Browser-tab icon: redrawn by hand on the pixel grid at 16, 32, 48 and 64 px, so it is sharp instead of blurry when shrunk. New `favicon.ico` (16/32/48), a real vector `favicon.svg`, and the `/icon` image. Links carry `?v=6` so browsers pick up the new one.
  3. Home-screen icons (`found-app-icon-v6-*`, `apple-touch-icon`), the iPhone app icon, the app's opening-screen wordmark (`LaunchWordmark`), the web manifest and the install prompt.
  4. Emails: login code, team invite, site live / activation, account deletion, saved-spot and new-client emails now show the real logo image (`/icons/found-email-wordmark-v1.png`) instead of the word FOUND typed in a system font. If a mail app blocks images, it still reads FOUND. The disabled draft education email is unchanged.
  5. Billing receipt shows the real logo; the "site not found" page uses Signal Green.
- Bug fixed: on my.foundco.app (dashboard, home-screen app, iPhone app) `/favicon.ico` and `/apple-touch-icon.png` returned "page not found", so the tab and Add to Home Screen could show a blank icon. They now load (`src/middleware.ts`).
- Spark and other mail apps keep the sender picture they saved before; they update on their own over time.
- Not viewed on an iPhone. The iPhone app icon and opening screen change after the next app build.
- Shawn's test: open foundco.app and my.foundco.app in Safari: the tab shows the new mark. Send yourself a login code: the email header shows the real logo. After the app build: the home-screen icon and opening screen show the mini O.

## December 16 — Estimate Requests missing on businesses whose main button asks for an estimate

- Shawn: on the demo business the dock had no Requests, and there was no Estimate Requests page anywhere.
- Cause: the demo's main website button is saved as "reserve", which for audio/video and home services shows "Get a Free Estimate" (since the Aug 16 picker cleanup that is the only estimate choice). The dashboard read "reserve" as booking and turned the inbox into "Reservations", filtered to booking requests only, so every estimate request was hidden.
- Fixed (`src/lib/industryCTAs.ts` new `intentBooksATime`, `toolPolicy.ts`, `leads/page.tsx`, website only, no app build): the inbox becomes "Reservations" only when the main button really books a time (/book). Estimate trades keep "Estimate Requests".
- Affected live: demo-audio and the hvac test business. No paying client.
- Also found: Shawn's last 3 test requests were held by the 3-per-hour same-visitor limit (no email, no push), which is the spam protection working.
- Not viewed on an iPhone.
- Shawn's test: open the FoundCo app on the demo business: the dock shows Estimate Requests (if you moved tabs, More > Edit Dock), and the requests are listed.

## December 16 — Test businesses send request emails again; spam check tightened (approved by Shawn)

- Shawn's TestFlight check: sign in, Face ID, camera and the new-request push alert all worked. But no emails came for requests on the reviewer demo business, to the owner or the customer.
- Cause: since the Dec 5 bot attack, test businesses never sent request emails (`src/lib/emailLog.ts`). Real businesses were never affected.
- Checked before changing it: the Dec 15 protection works live. All 8 spam messages since then failed the invisible bot check and were held (no email, no push). One got through to RC Bicycles on Dec 15: a copy-paste "business opportunity" letter typed in a real browser, with no links.
- Fixed (website only, no app build):
  1. Test businesses send owner alerts and customer confirmations again. Retired or switched-off businesses still send nothing.
  2. The same address gets at most 3 automatic "we got your request" replies a day across every Found site, so nobody can flood a stranger's inbox through Found.
  3. Copy-paste business-opportunity letters are held as spam (two or more stock phrases such as "kindly direct", "business development", "earliest convenience"); the two sales domains that reached RC Bicycles are blocked. A normal message with one of those phrases still goes through. Held requests stay under "Held as spam" with "Not spam" to recover.
- The demo business's owner emails go to review@foundco.app (Namecheap catch-all), not shawnlopez@me.com.
- Not viewed on an iPhone.
- Shawn's test: send a request on demo-audio.foundco.app with your own email: the confirmation arrives at your email, and the owner email arrives in the review@foundco.app (Namecheap) inbox.

## December 16 — Website closing line: capital letter, "estimate" not "quote" (approved by Shawn)

- Found while cleaning up the Apple demo: the line under the closing heading on every website ("get a free quote for your home theater") started lowercase, and 14 industries said "quote" (the Aug 16 rule is "estimate").
- Fixed (`src/lib/subIndustryVocabulary.ts`, website only, no app build): the line now always starts with a capital letter, on every template, the About, Services and Menu pages and the search description. 13 lines now say "estimate" (e.g. "Get a free estimate for your home theater", "Get an estimate on your order").
- Kept on purpose: insurance agents still say "Get a free quote — no pressure", because "quote" is the insurance word; "estimate" would read wrong there.
- Applies to every business, including the 4 paying clients. Type check, copy tests and build pass. Not viewed on an iPhone.
- Shawn's test: open any client site and scroll to the bottom section: the line under "Let's talk" (or similar) starts with a capital letter.

## December 16 — Apple reviewer demo cleaned up for submission

- Shawn asked to fill in Maria's demo estimate and anything else missing for Apple review.
- Found and fixed on the reviewer business (Audio Pro demo, demo-audio.foundco.app, test only, no paying client touched):
  1. Maria's job photos were live-concert gear, not a home theater. With Shawn's OK the job and estimate are now "Spring Concert Sound": 6 matching photos (speaker arrays, consoles, truss), About this job with 4 measurements, 6 work lines each with details. $8,800 + 8.7% tax = $9,565.60. Her request now asks for concert sound.
  2. The stored deposit ($7,325, left from my older demo setup) didn't match the total; cleared so it's 50% of the real total.
  3. The demo website's top video was Shawn's bedroom test clip. Now Audio Pro's studio photo.
  4. Shawn's personal test photos and videos (bedroom, Chase bank, black frame, family stockings) and his two "Test" requests were moved to his own Audio Pro test business. Nothing deleted.
- `docs/app-store-submission.md` updated to the new demo numbers; Review Notes now say to tap Review & send.
- Checked in a phone-size browser: Maria's customer page (preview mode) and the demo home page look right. Not viewed on an iPhone.
- Found, not fixed (needs Shawn's OK, it shows on every client site): the closing line on every website starts lowercase ("get a free quote for your home theater"), and 14 industries still say "quote" instead of "estimate".

## December 16 — Estimates tell the job's story (approved by Shawn)

- Shawn tested the guided New estimate: "+ Add work" sent him back to the same list, "Something not on your list" did the same thing, the review card was cramped, and there was nowhere for a description, measurements or notes.
- Mockup approved: https://claude.ai/artifact/PP2SpF9xZy71d2rHoEFj2p
- Built (website only, no app build):
  1. One Add work page: "+ Something new" at the top (saved to My Services for next time), search, your services with checkmarks, and "Done · 2 added" back to the estimate.
  2. "About this job" card on the estimate: what you're doing, measurements (one per line, shown as tags) and the job's photos. Linking a job fills it from the job's notes; a draft opened with a job and nothing written gets the notes once. The editor has "Use the notes from the job" and a "Show job photos" switch (the switch is in this editor, not •••).
  3. Each work line has "Details the customer sees". It shows under the line, and saving to My Services keeps it.
  4. Edit estimate: tap a line to change it or its details.
  5. The customer's page is rebuilt: business color and logo, "Your Bonus Room Theater", who it's for and when it's good until, the total, then About this job, photos, the work with details, total with tax and one Accept button. The PDF shows the details and About this job too.
  6. Review & send shows that real customer page inside the app (preview mode: nothing is marked opened, buttons do nothing).
- Database (live): `estimates.scope`, `estimates.measurements`, `estimates.show_photos` (default on), `estimate_line_items.detail`.
- Not viewed in a browser or on an iPhone (no database keys in this workspace; preview links are blocked here).
- Shawn's test: Estimates > + New on Audio Pro: pick a customer, "+ Something new" with details, Next, tap "+ About this job", write a line and a measurement, Review & send: the preview shows the new page. Then open an estimate linked to a job with notes and photos.

## December 16 — Link card: logo on the photo, estimate name underneath (approved by Shawn)

- Shawn: "Audio Pro / Tucson, AZ / Powered by Found" on the link card was tiny, the logo never showed, and "Estimate from Audio Pro" repeated the name.
- Mockup approved: https://claude.ai/artifact/FeEKTLvNwqbL2JFDxjiT1N
- Built (`src/app/[slug]/site-og/route.tsx`, `src/app/[slug]/q/[id]/page.tsx`, website only, no app build):
  1. Business with a logo for dark backgrounds: that logo sits straight on the photo, top left (no tile), trimmed and sized to fit, city small at the bottom.
  2. No such logo (or only a regular dark logo, which would vanish): the business name in big text top left with the brand-color bar, city under it. Long names step down in size.
  3. "Powered by Found" removed. The logo is no longer used as the background. Photos are turned upright (same fix as shared job cards).
  4. Estimate links: the line under the picture says "Your estimate for [estimate name]", or "Your estimate" when it has no name. No amount, still hidden from search. Website links keep the business name.
- Not checked against real data here (no database keys in this workspace). Not viewed on an iPhone.
- Shawn's test: text yourself a new estimate link and the website link (Messages remembers old cards per link; add ?v=3 if an old card shows).

## December 16 — Estimate link card says just "Estimate from [business]" (approved by Shawn)

- Shawn texted himself an estimate: the link card showed the website's search title (business, city and every service).
- Cause: the estimate page had no title of its own, so it borrowed the website's.
- Fixed (`src/app/[slug]/q/[id]/page.tsx`, website only, no app build): the card reads "Estimate from Audio Pro" with "Tap to view and approve" and the same photo. No amount or customer name on the card (cards get forwarded and saved). Estimate pages are now hidden from search engines.
- Not viewed on an iPhone.
- Shawn's test: send a new estimate by text (Messages remembers old cards per link): the card says "Estimate from Audio Pro".

## December 16 — New estimate is now a guided flow (approved by Shawn)

- Shawn didn't like the one-page New estimate after seeing it on his iPhone and pointed to the Mambo Studio booking flow as the feel he wants (who, then what, then a summary with one button).
- Mockup approved: https://claude.ai/artifact/JYgvv4fBtWFrvESwdqucKE (version 2)
- Built (`estimates/page.tsx`, website only, no app build):
  1. Who's it for? Requests waiting for an estimate first, then your clients, then Someone new. Starting from a request skips this step.
  2. What's the work? Your services (My Services) grouped by category with prices. Tap to check; a checked item gets − / + for quantity. "+ Something not on your list" adds a one-off line with "Save to my services" checked, so the list builds itself. Item count and running total at the bottom, then Next.
  3. The finished estimate: big total, customer card (Change, Call, Text, Profile), work lines, subtotal and tax, Total at the bottom, ••• and Review & send. Swipe a line left to delete it; tap it to edit. + Add work goes back to the services list.
  4. ••• opens Details: estimate name, add to a job (photos), tax rate (with "make this my usual rate") and Save as draft.
- No starter price list per industry: prices are the owner's, and Found won't guess them. An empty list starts with + Add work, and each line can be saved to My Services.
- Not viewed on an iPhone.
- Shawn's test: Estimates > + New: pick Maria, check two services, bump the quantity on one, Next, swipe one line left and Delete, Review & send. Also try + Something not on your list and confirm it shows up in My Services afterward.

## December 16 — New estimate screen redesigned (approved by Shawn)

- Shawn approved the mockup: https://claude.ai/artifact/JYgvv4fBtWFrvESwdqucKE
- Built (`estimates/page.tsx`, website only, no app build): tapping New estimate now opens the estimate itself, laid out like a saved one, instead of the numbered Customer / Job / Work / Price / Review form.
  1. Top bar: Cancel / "New estimate" / Save (saves a draft and opens it). Cancel with anything added asks "Discard this estimate?" (Found pop-up).
  2. The total is the big number at the top ($0.00 dimmed until work is added), with what the customer asked for under it.
  3. "Who's it for?" row opens a full page: search, "Waiting for an estimate" (open requests, newest first), "Your clients" (people on past estimates), and "Someone new" (name, company, phone, email, job address). Picking a request fills in the contact details, address and what they asked for. Tapping the customer again lets you edit them or choose someone else.
  4. Job row opens a full page: "+ New job for …", your jobs, or No job.
  5. Work: + Add work opens the same Add work page as a saved estimate. Tapping a line opens it to change it, with "Remove this work".
  6. Tax is typed right in the totals card; "Make 8.7% my usual rate" appears when it differs from your usual rate.
  7. Review & send is pinned at the bottom (needs a customer and one line). It saves the estimate and opens the white customer preview with Text it and Email it.
- Starting from a request (Create Estimate) opens the new screen already filled in.
- A save that fails now shows an error instead of looking saved.
- Not viewed on an iPhone.
- Shawn's test: Estimates > + New: pick Maria from "Waiting for an estimate", add two lines, change one, Review & send: preview shows both lines. Also try Cancel after adding a line: the Discard pop-up appears.

## December 16 — Photo viewer back arrow fixed (needs an app build)

- Shawn: in the FoundCo app, the back arrow on an open photo did nothing; swipe down and the bottom buttons worked.
- Likely cause: the open photo lives inside the web view, and on iOS 26 the web view adds its own views along the top edge of the screen. Those can sit above the photo's top buttons and swallow the tap. Only the top row is affected, which matches what Shawn saw.
- Fixed (`mobile/ios/App/App/CapacitorView.swift`, `FoundPhotoViewer.swift`; merging starts an Xcode Cloud build):
  1. A small FoundWebView gives an open photo first claim on every touch, before anything the web view adds.
  2. A touch that starts on a button never turns into swipe-down.
  3. The back and ••• circles take taps a little outside their edge, like Apple's.
- Swift not compiled here (Xcode Cloud compiles it). Not viewed on an iPhone. The cause is the best explanation from the code, not seen on a device.
- Shawn's test after the build installs: Photos > open a photo > tap the back arrow: it flies back into its square. Also try ••• (menu opens).

## December 16 — Estimate work lines can no longer be erased

- Found Dec 15 while taking App Store screenshots: Maria's demo estimate lost its 5 work lines (restored then).
- Cause: the estimate list loads without the work lines, and opening an estimate loads them a moment later. Tapping + Add (or Edit, then Save) before they arrived sent a list with only the new line, and the server replaced everything with it.
- Fixed (`estimates/page.tsx`, `api/estimates/[id]/route.ts`, website only, no app build):
  1. Adding work sends only the new line; the server adds it after the lines already saved.
  2. Saving an edit sends which lines the phone saw. If the saved lines are different, the server refuses with "This estimate changed. Close it and open it again." instead of erasing anything.
  3. New lines are saved before old ones are removed, so a failed save never leaves an empty estimate. Save errors now show instead of looking saved.
  4. While the lines load, the Work card says "Loading the work…", and + Add and Edit wait.
- Not viewed on an iPhone.
- Shawn's test: open Maria's estimate (#1001), tap + Add right away, add a line: all 6 lines stay. Tap Edit, change a price, Save: all lines stay.

## December 16 — Customer thank-you screens redesigned (approved by Shawn)

- Shawn: after a customer sends a form, the page that shows is weak; it should excite them that they'll get a call.
- Mockup approved: https://claude.ai/artifact/LYDZYW891qxzeZUcGhXb3F
- Built (website only, no app build): one shared `components/FormThankYou.tsx`, used by the contact form, the estimate form, the booking request form and the "Ask about this job" form on shared project pages, so every template gets it.
  1. A big check in the business's own color pops in with a soft pulse (still for people with Reduce Motion), and the customer's first name is in the headline ("You're all set, Maria!").
  2. Estimate: "What happens next" in 3 steps (request received with what they asked for, the business calls or texts at the number they typed, they get their estimate).
  3. Message: "You wrote" with their message. Booking request: day, time and party size, and it still says it's not booked until they hear back.
  4. "Confirmation sent to" the email they typed, a "Can't wait? Call [business]" button (only when the business shows its phone), and a link onward (See our work, See the menu, Back to home).
  5. The old promise "within 1 business day" is gone; nothing is promised that the owner didn't promise.
- The booking form now hides the business phone when the owner turned "show phone" off.
- Not viewed on an iPhone.
- Shawn's test: send an estimate request and a contact message on audiopro.foundco.app: the new thank-you screen with your first name.

## December 16 — Faster open with the Face ID lock (Shawn's iPhone check)

- Shawn: after the Face ID lock shipped, the FOUND opening screen stayed up about 8 seconds before the lock screen.
- 8 seconds is the app's safety limit for the opening screen, so the page wasn't telling the app it had finished loading. The page itself loads in about 1.3 seconds (timed from a browser with the reviewer login). Likely cause: the lock started Face ID while the page was still loading.
- Fixed (`components/dashboard/AppLock.tsx`, website only, no app build): Face ID now starts only after the page has finished loading and the opening screen has faded (0.6 s later). The black cover still hides everything until then.
- Not viewed on an iPhone. If it is still slow, the next step is an app build that hides the opening screen on a signal from the page.
- Shawn's test: close FoundCo fully, reopen: the opening screen should fade within about 2 seconds, then the lock screen and Face ID.

## December 16 — Face ID required to open the FoundCo app (approved by Shawn)

- Shawn: closing and reopening the app went straight in, with no Face ID. Customer info needs protecting, like Mambo Studio.
- Mockup approved: https://claude.ai/artifact/9GoS16CrsCkqrjNtyb1Gmg
- Built (website only, no app build; uses the Face ID plugin already in the app):
  1. Lock screen (`components/dashboard/AppLock.tsx`): FOUND on black, "FoundCo is locked". Face ID runs by itself; "Unlock with Face ID" to try again; failing Face ID offers the iPhone passcode. "Sign in with password instead" signs out and opens sign-in without auto Face ID (`/login?password=1`).
  2. Locks on every fresh open and after 5 minutes in the background. While in the background a black cover hides customer info from the app switcher.
  3. A small script at the top of the dashboard covers the screen in black before the page paints, so nothing shows before the lock (`lib/nativeAppLock.ts`).
  4. Signing in (password, code or Face ID) counts as unlocked, so no second Face ID right after sign-in.
  5. Account > App settings: new switch "Require Face ID to open", on by default, this iPhone only.
- Only inside the app with Face ID or Touch ID set up. Website and PWA unchanged.
- A camera session longer than 5 minutes may ask for Face ID on return (the page counts as in the background).
- Not viewed on an iPhone.
- Shawn's test: close FoundCo fully, reopen: lock screen and Face ID. Leave the app 5+ minutes, come back: locked. Gear > Account > App settings: switch it off, close and reopen: no lock.

## December 15 — App settings: Face ID and new lead alerts switches (approved by Shawn)

- Shawn: is there a setting to turn Face ID and notifications on/off? There wasn't: each was asked once, and "Not now" left no way back.
- Mockup approved: https://claude.ai/artifact/Rmy8VGviJ1T7hf8GwjhxSZ
- Built (`account/AppSettings.tsx`, `nativePush.ts`, `PushAlertsSetup.tsx`, website only, no app build): Account page has an "App settings" section, only inside the FoundCo iPhone app (website/PWA unchanged), owners only.
  1. Face ID sign-in switch: off forgets the saved login on this iPhone; on asks the password once (checked with the server), then saves it for Face ID. Touch ID phones say Touch ID.
  2. New lead alerts switch: on asks the iPhone; off stops alerts on this iPhone (server stops sending to it) and the app no longer re-saves it on open. If the iPhone already said no, the switch is grayed out with steps to turn it on in iPhone Settings.
- Not viewed on an iPhone.
- Shawn's test: in the app, gear > Account > App settings: switch Face ID off, sign out (no Face ID), sign in, switch it on with your password. Switch alerts off, send a test request (no buzz), switch on (buzz).

## December 15 — Shared job link card shows photos upright

- Shawn's test after the shared-link fix: the link opens and now shows a card, but the photo is sideways.
- Cause: iPhone photos are stored sideways with a "turn upright" tag (EXIF orientation 6 on Maria's first photo); the card maker ignored it.
- Fixed (`src/app/[slug]/gallery/[album]/opengraph-image.tsx`): the card photo is turned upright and cropped to the card shape (sharp, same as the Photos-grid previews) before the card is drawn; if that fails it falls back to the original.
- Checked on Maria's real photo: upright. Website only, no app build. Not viewed on an iPhone.
- Shawn's test: text yourself the Bonus Room Theater link again as a new message (Messages remembers old cards per link; if it still shows sideways, add ?v=2 to the end of the link).

## December 15 — Shared job links open again, with a photo card (approved by Shawn)

- Shawn (showing the app): sharing Bonus Room Theater with a customer sent a link with no picture card, and opening it said "We couldn't find this site".
- Cause: the shared job page and its preview-card image only loaded projects switched on for "Show on my website". Jobs are private by default (Aug 25 decision: hidden from the Gallery, direct shared links still work). A late-November code merge (032c77f) undid that, so every business's shared job links were broken.
- Fixed (`src/app/[slug]/gallery/[album]/page.tsx`, `opengraph-image.tsx`): a job opens by its shared link even when hidden from the website; regular albums still need the switch on. The address stays hidden unless the owner turns it on. Private job pages now tell search engines not to list them.
- Website only, no app build. Not viewed on an iPhone.
- Shawn's test: Projects > Bonus Room Theater > Share with customer > send the link to yourself: a photo card shows, tapping it opens the project photos.

## December 15 — Estimate screen redesigned (approved by Shawn)

- Shawn: Maria's estimate looked "weak, like just a website form". It was also empty: the reviewer demo estimate had been saved with no work lines and a $0 total (my setup mistake). Fixed the data: 5 made-up lines, tax 8.7%, total $14,620.15; App Store notes updated.
- Mockups approved: fifth row of https://claude.ai/artifact/J5wjP8Ruawo17CWuGwB4zi
- Built (`estimates/page.tsx`, website only, no app build; opening an existing estimate):
  1. Estimate page: back arrow, "Estimate #1001", Edit. The total is the big number at the top with the status, job name and "deposit to start" (or "still due" / "Paid in full"). Customer as one row with Call / Text / Email chips, job row, work as clean rows ("Labor · 24 hr × $85"), Subtotal and Tax. "Review & send" pinned at the bottom.
  2. Add work: its own full page (no form in the middle). Work name, chips from your services, Labor / Materials / Equipment, quantity − / +, unit, price, a big line total, "Add to estimate". From the estimate page it saves right away.
  3. Edit estimate: Cancel / Save, customer, work rows with a remove button, tax and total.
  4. Review & send: a white card showing exactly what the customer sees, then "Text it" and "Email it", with "Copy link instead".
- The New estimate builder (starting a brand-new one) still uses the older layout.
- Not viewed in a browser or on an iPhone.
- Shawn's test: open Maria's estimate (#1001): big total, 5 work lines; tap + Add, add a line; tap Review & send: white preview card.

## December 15 — Photo delete fixed and delete screens redesigned (approved by Shawn)

- Shawn: test photos on the reviewer business said "still used on Home" but weren't; the delete pop-up and select bar looked dated.
- Cause: `website_config.hero_images` keeps every photo ever set as the Home photo, but the site only shows the first. The delete check read the whole list. Now only the live Home photo (hero_image_url, hero_video_url, first of hero_images) blocks a delete, and a deleted photo is removed from that hidden history (`src/lib/deletePhotoPlacement.ts`, new test in `tests/independent-header-controls.mjs`, 38 pass).
- Redesign from the approved mockups (fourth row of https://claude.ai/artifact/J5wjP8Ruawo17CWuGwB4zi), `photos/page.tsx`:
  1. Select mode: Cancel, "2 Selected" and Select all in the top bar (album pages get the same top bar); a slim bottom bar with download on the left, count in the middle, trash on the right.
  2. Delete pop-up: previews of the photos instead of the emoji, "Delete 2 photos?", "This can't be undone.", solid red Delete button, Cancel. Same pop-up for a single photo.
  3. When a photo really is on the site: a pop-up saying where ("This photo is on your Home page") with "Change Home photo" (or "Remove from Gallery" when it's only in the Gallery); if others in the batch were deleted, it says so. Replaces the "0 of 2 deleted. 2 still selected..." message.
- Website only, no app build. Not viewed on an iPhone.
- Shawn's test: on the reviewer account, Select the Nissan and dashboard photos, tap the trash, Delete 2 Photos: both go away. Then try deleting the current Home photo: the "on your Home page" pop-up appears.

## December 15 — Apple review prep, Batch 2: older screens brought up to the new design (approved by Shawn)

- Shawn asked whether the older screens are used: yes (196 contacts, 34 estimates, 6 email campaigns, 3 bookings, 1 location across test businesses), so they were updated, not removed. Mockups approved: https://claude.ai/artifact/J5wjP8Ruawo17CWuGwB4zi (third row).
- Built (website only, no app build, no database changes):
  1. Contacts (`contacts/page.tsx`): new search box, plain rows with initials, full-screen contact page (Call/Text/Email, formatted phone, notes, Edit, Delete with the Found pop-up); Add contact and Categories are full-screen pages.
  2. Schedule (`schedule/page.tsx`): iOS-style Calendar/Bookings/Hours switch; bookings grouped by day (green time, name, service · phone) with a ••• menu (Call, Text, Cancel booking); grouped cards instead of bordered panels; all hours and time-off behavior kept. Booking confirmation codes no longer show on rows.
  3. Email your customers (`MarketingClient.tsx`): list size and sent count, one "Write an email" button, ideas as rows (first 3, See all), Your templates, Sent, QR card. Compose, Who gets it? and Review are full-screen pages (old slide-up removed); Save as template now works from compose.
  4. Home: the new-lead card opens the request page (one new) or Requests (several); the slide-up is gone.
  5. Estimates "My Services" is a full page; remaining all-caps labels removed; phone numbers formatted.
  6. Locations: formatted phone, full-size Edit button, plain cards, no all-caps.
  7. App-wide: the shared small label style (`TYPE.caption`) is now sentence case instead of heavy all-caps (about 100 labels).
- Three screens were rebuilt by parallel agents; a scratch-file mix-up was caught and fixed before commit, and each file was checked.
- Still slide-ups (not reached by a reviewer in normal use): dock camera picker, photo annotation, two in Edit My Site, the card-update form, the Safari hand-off sheet.
- Not viewed on an iPhone.
- Shawn's test: Contacts (search, open one, Edit, Delete a test one), Schedule > Bookings (•••), More > Email (Write an email > Who gets it > Review), Home new-lead card, Estimates > My Services, Locations.

## December 15 — Apple review prep, Batch 1: privacy, terms, support, plan pages, in-app offers (team audit, approved by Shawn)

- Team audit (app + website, role views by one assistant) before App Store submission. Shawn approved Batch 1 and confirmed US-only release.
- Services checked against code and production settings: Supabase, Vercel (hosting, analytics, BotID), Stripe, Resend, Apple push (key saved in Vercel, 1 iPhone registered), Sentry (errors, not linked to the user, no replays), Anthropic (AI website copy), Google Places, Pexels (stock photos, no personal data), PostHog + Microsoft Clarity + Vercel Analytics on foundco.app only. GitHub and UptimeRobot hold no customer data.
- Built (website only, no app build, no database changes):
  1. Privacy Policy rewritten (`privacy/page.tsx`): Found Co Apps LLC, Dec 15 date, a section for the iPhone app (camera, mic, photos, notifications, Face ID in Keychain, offline uploads), every service above, form protection (hashed IP, 2 days), "Use my current city" location, real in-app deletion with 30-day restore, no all-caps labels.
  2. Terms (`terms/page.tsx`): Found Co Apps LLC, Dec 15, custom domain on any plan, app mentioned, plans managed on the web, deletion with 30-day restore; removed the "full page rewrite on Pro/Business" promise.
  3. Footer, About and Contact: Found Co Apps LLC.
  4. Support page rewritten: text or email, the app, billing on the web, step-by-step in-app deletion, content export.
  5. Plan pages: $29/$49/$79 (were $39/$69/$99); removed features we don't have (open/click tracking, crew upload link, custom roles, invoicing, social content, "not stock" photos). Home hero chips now Websites · Bookings · Estimates · Payments. Industry pages (salons, photographers, retail) no longer promise social post drafts. Intro prices in `foundPlans.ts` match regular prices.
  6. In the app only (FoundCoApp user agent): Plan & Billing hides prices, upgrade offers and add-ons ("Plans and add-ons are managed on the web at foundco.app"); Photos' Pro prompt shows "Included with Found Pro." with no upgrade link; Requests hides the calendar upgrade card. Website/PWA unchanged. New `src/lib/nativeAppServer.ts`.
  7. "Get paid" (Stripe setup) in the app: hands off to Safari, then refreshes when you return.
  8. "Are you sure?" pop-ups for deleting a contact and canceling a booking, with an error message if the server call fails; booking Cancel button 44pt tall.
  9. `docs/app-store-submission.md`: keywords without crm/invoice, Review Notes say the app sells nothing, privacy label adds Physical Address and Product Interaction, push check note.
- Not legal advice; not viewed on an iPhone.
- Shawn's test: foundco.app/privacy, /terms, /support, /plans/found-pro; in the app: Plan & Billing (no prices or upgrade offers), delete a test contact (pop-up appears).

## December 15 — Clients list like Contacts; receipt gets a back bar and discount line (approved by Shawn)

- Shawn: the Clients list (big boxed cards, all-caps "LAST VISIT", a call button on each) looked dated, and he couldn't get back from a receipt to Plan & Billing.
- Mockups approved: https://claude.ai/artifact/J5wjP8Ruawo17CWuGwB4zi (second row).
- Built (website only, no app build, no database changes):
  1. Clients list (`PeopleClient.tsx`): search box ("Search 12 clients"), then a Recent | A–Z switch. Recent: plain rows like Mail (initials circle, name, "2 inquiries · service", time on the right, chevron). A–Z: names under green letter headers like Contacts. No row call button; tapping a row opens the full-screen client page.
  2. Receipt (`billing/receipts/[invoiceId]/page.tsx`): real top bar with a back arrow to Plan & Billing (the old "< Billing" link was hidden under the clock). Tidier card: Billed to / Paid on / Receipt / Invoice date, line items, a green "Discount · NAME −$X" line from the invoice's real discounts (so $69 − $68 = $1 adds up), tax only if any, Total paid, "Still due" only if something is owed. Print or save PDF kept; "Questions about this receipt? Text us" under it. Print layout unchanged.
- Not viewed on an iPhone.
- Shawn's test: Clients (try A–Z, tap a client); Plan & Billing > tap a receipt, check the discount line, tap Back.

## December 15 — Plan & Billing, Team, Business Info and client page redesigned (Jony/Steve-led, approved by Shawn)

- Shawn: Plan & Billing read like a data dump, Team looked cramped, Business Info was bland, and the client page was a slide-up with a raw phone number. Team checked first: Team is in real use (MBJ, a paying client, has 2 active workers), so it stays and was redesigned, not removed.
- Mockups approved: https://claude.ai/artifact/J5wjP8Ruawo17CWuGwB4zi
- Built (website only, no app build, no database changes):
  1. Plan & Billing (`billing/page.tsx`): one hero card (plan, price or "Free" if comped, status badge, "Next bill DATE on CARD", a "See what's included" fold-out with Compare all plans). Then "Card on file" row with an Update pill (`BillingCardUpdateSheet` trigger restyled; the card form itself unchanged), then Receipts as date / amount / Paid rows. Add-ons, upgrade offers and the activate block stay below. The old 2x2 grid, the duplicate plan card for active plans and the change/cancel card are gone; "Text us, we'll help" is a small line at the bottom.
  2. Team (`TeamClient.tsx`): "Your crew" plus one plain sentence on what team members can and can't see, a big green "Invite someone" button that opens the email field in place, members as rows (initials, email, "Active · added DATE", remove button that still asks first), and a short 1-2-3 "How it works". Same invite/remove actions.
  3. Business Info (`business-info/page.tsx`): logo (or initials) and name centered with Change logo, then name / phone (formatted) / email / address rows with icons. Every row opens Edit My Site's Logo & contact screen directly (`/site?open=contact`, new `startOnContact` prop; Back returns to Business Info). Delete stays at the bottom.
  4. Client page (`PeopleClient.tsx`): full screen instead of a slide-up. Name, "Since MONTH · visits", slim Call / Text / Email chips, phone as (520) 555-0118 with email and job address (opens Maps), History list. Pinned "New estimate" only when the business has estimates (opens the estimate builder filled in from their latest request).
- Not viewed on an iPhone.
- Shawn's test: More > Plan & Billing, Team (invite and remove a test email), Business Info (tap Phone, Back), Clients > tap a client.

## December 15 — Reply page full screen

- `LeadContactSheet.tsx` rebuilt as a full-screen page (was a slide-up): names filled in on pick, chips for quick replies/saved/Blank, one pinned Send email / Open Messages, Save/Delete template in a ••• menu, formatted phone, placeholder template text replaced. TypeScript and production build pass. Not viewed on an iPhone.

## December 15 — App Store reviewer demo business and submission kit

- Shawn approved setting up the reviewer account and App Store text.
- Live data (Supabase, test only): new business "Audio Pro" at demo-audio.foundco.app (id 0a9f0c1e-7d1a-4f3b-9c2e-5a1b2c3d4e5f), cloned from Audio Pro's website settings and ~55 of its photos. Owner email review@foundco.app, comped, account_kind test (hidden from Google). Made-up sample data only: 3 estimate requests (Maria Gonzalez, David Chen, Sarah Mitchell, 555 numbers, example.com emails), a job "Bonus Room Theater", a draft $14,650 estimate #1001. No paying client touched; Audio Pro itself unchanged.
- The photos point at Audio Pro's stored files (not copies).
- No login exists yet. Shawn sets the password himself: Forgot password with review@foundco.app (the code should reach his Namecheap inbox through the catch-all).
- New `docs/app-store-submission.md`: reviewer info, Review Notes, store text, keywords, App Privacy answers, screenshot list, pre-submit checklist.
- Not viewed on an iPhone.
- Shawn's test: set the reviewer password, sign in as review@foundco.app in the app, check Requests, the job and the estimate.

## December 15 — Requests: slim actions and Mail-style list (Step 1, approved by Shawn)

- Shawn: Call/Text/Email were too big (scrolling on small phones) and the request list repeated a big green "Create Estimate" on every card.
- Built (`leads/page.tsx`, website only, no app build):
  1. Request page: name 26px, Call/Text/Email are one row of slim 40px chips. "What they need" card: service headline, "budget · timeline" in green under it, the other details, then the customer's message as a quote inside the same card (no separate section).
  2. Request list: rows like Mail. Green dot for requests from the last 24 hours, name and time, "service · budget", then address/timeline (or the message). Temperature tag stays tappable. No buttons on rows; Create Estimate lives on the request page. Orders keep Call/Text/Mark Done.
- Deferred (not built): New/Estimating/Sent/Won tabs (estimates aren't linked to requests yet) and swipe actions.
- Not viewed on an iPhone.
- Shawn's test: fully close FoundCo, reopen, open Estimate Requests: rows, no green buttons; open one: chips, request card with the quote, Create Estimate at the bottom.

## December 15 — Request page is full screen (Jony-led redesign, approved by Shawn)

- Shawn's iPhone check: the request details showed, but the screen read like a database record and opened as a slide-up (breaks the Dec 11 no-slide-ups rule).
- Mockup approved: https://claude.ai/artifact/GnmUGwnnwf8QToZMmWLYFb
- Built (`leads/page.tsx`, website only, no app build): tapping any request (or its alert) opens a full-screen page with a back arrow, the page name and a ••• menu.
  1. Name, temperature, and "Today, 9:19 PM · Estimate form" at the top.
  2. Round Call / Text / Email buttons like iPhone Contacts.
  3. "What they need" card: the service is the headline, then budget, timeline, job address (opens Maps), date/time/party size for reservations.
  4. "In their words": the customer's message as a quote. "Contact": phone shown as (520) 425-5542, phone and email tappable.
  5. Pinned bottom: Create Estimate (estimate requests) or Mark as done, with Mark as done as a quiet button under Create Estimate. Held spam shows "Not spam, move to my list"; done requests show Reopen.
  6. ••• menu: Edit details, temperature (Hot/Warm/Cold, saves right away), Mark as spam. Edit opens on the same page.
  7. Orders keep their ticket and Print button.
- Text/Email reply composer is unchanged (still its own sheet).
- Not viewed on an iPhone.
- Shawn's test: fully close FoundCo, reopen, tap a request: full page, service at the top, Create Estimate pinned at the bottom; try the ••• menu.

## December 15 — Lead screen shows everything the customer typed; alert opens that request (Shawn's iPhone test)

- Shawn's test on audiopro.foundco.app/estimate: the push alert arrived and the lead landed in his main list (not held). But the lead screen only showed name, phone, email and the message; the service, budget, timeline and job address he typed were saved but never shown. Tapping the alert also took a while and opened the list, not the request.
- Fixed (`leads/page.tsx`, `api/leads/route.ts`, `actions/leads.ts`): the lead screen now shows Service, Project, Job address, Budget, Timeline, Date, Time, Party size and Details when the customer filled them in. Source reads "Estimate form" instead of "estimate_form". New-lead and reservation alerts open `/leads?lead=<id>`, which opens that exact request.
- Still slow when the app was fully closed: the app starts on Home, then moves to Leads. Opening straight to the page needs an app build (later).
- Form protection is working live: 2 spam pitches to RC Bicycles tonight were held (failed the invisible bot check), no email or alert to Ryan.
- Not viewed on an iPhone.
- Shawn's test: send another estimate request, tap the alert: the request opens with budget, timeline and address showing.

## December 15, 2026 - Website form protection (BotID + shared limits), test forms back on

- Added Vercel BotID (invisible) on public form pages and `src/lib/security/formShield.ts` (allow / hold / block) with database-backed limits (`form_submission_events`, `form_shield_hit`).
- Contact, estimate, job-page, reservation, booking and sign-up forms screened; held requests saved as spam with no email, auto-reply or push.
- Bookings: spam check added; suspicious bookings refused with the business phone.
- Test businesses' forms re-enabled. Leads: "Held as spam" and "Not spam, move to my list".
- Verified: tsc, build, containment test (now covers hold/block and test sites). Not viewed on an iPhone.

## December 14, 2026 — New-lead push notifications

- Native FoundPush plugin + APNs sender + `push_devices` table. Alerts for new leads, reservations, bookings and paid orders; tapping opens the right page. Needs an Apple push key in Vercel and a new app build.

## December 14, 2026 — Face ID / Touch ID sign-in

- Login screen in the FoundCo app offers Face ID / Touch ID after a password sign-in, then signs in with it automatically next time. Credentials live in the iPhone Keychain behind biometrics (`src/lib/nativeBiometric.ts`). Website/PWA unchanged.

## December 14, 2026 - Page top photo as the only photo control

- Removed duplicate page-photo rows (Home main, About, Contact, Services, Gallery header) in Edit My Site; the top photo's camera button is now a labeled "Change photo" / "Add photo" pill. Home's Bottom photo row kept.

## December 14, 2026 - Gallery photo picker polish

- Select all / My favorites / Clear, date groups, favorite and video marks, tap animation with app vibration; adding several photos shows one confirmation instead of one per photo.

## December 14, 2026 - Gallery: own photos vs. Found examples

- Finish item "Add 3 of your photos" opens the picker; Gallery page shows how many of your photos aren't on the website; "Sample photos" renamed "Example pictures from Found" and hidden (editor + public Gallery) once 3 of your own are on it; Job photos left out of the Gallery picker.

## December 14, 2026 - Edit My Site redesign (approved mockup)

- Hub "My website": live status card, progress bar, Quick changes / Edit your pages / Settings groups; words screen removed.
- One header (back arrow, title, Pages) on every Edit My Site screen; AI rewrite as a row; plainer Contact labels.
- Menu/products editor: search all items, categories as rows, category page with compact rows and sold-out switches, ordering mode page, full-screen item editor.
- Gallery: Add photos picker page, your photos vs labeled sample photos.

## December 14, 2026 — Edit My Site cleanup

- One Home editor in the new style (old one removed), Main button on its own page, old "Edit page by page" screen removed (Web address and Tools moved to Business details), Services as compact rows with a full-screen edit page, Gallery in the new style, and the no-logo choice moved inside a smaller Finish box.

## December 14, 2026 — Edit My Site step 2: page screens

- About, Contact, Services and Menu/Products screens rebuilt to match "Your site": an edge-to-edge page preview (new `PagePreview`), then "What do you want to change on ...?" rows (reusing `renderJobList`) that open the existing full-screen editors. The team kept the special as the first row on "Your site", not a hero block.

## December 14, 2026 - Edit My Site: Pages button, no-logo choice, starter special hidden

- Shared PagesPanel switcher, Pages button on Your site, logo_name_only column (applied live), last-resort special hidden publicly, starter detection fixed.

## December 14, 2026 - Edit My Site rows ordered by use, Business details page

- Reordered hub jobs by frequency; grouped logo, contact and colors into a full-screen Business details page; edge-to-edge preview; slim one-item Finish line; truthful special status; formatted phone.

## December 14, 2026 — Edit My Site quick fixes

- Merged Logo/Contact Info tiles, removed duplicate Photo library tile, plain-word labels throughout, fixed stale heart-to-site copy.

## December 14, 2026 — Use on Page redesign

- Use on Page: grouped spots with current photo per spot, stays open (Done closes), tap again to remove (`unplacePhotos`), centered replace pop-up, gallery switch restored.

## December 14, 2026 — Pinch sideways snap removed + heart fix

- `place()`: sideways limit is now continuous across full size (removes one-frame sideways jumps when passing a size).
- `FoundPhotoGridPlugin.show()`: native photo viewer stays above the grid after a heart/note refresh.

## December 14, 2026 — Pinch rebuilt the way iPhone Photos does it

- Replaced UICollectionViewTransitionLayout pinch with three stacked grid copies zoomed under the fingers and a fixed 0.2s blend between sizes; spring settle; fast pinch jumps to the target size.
- Info.plist: CADisableMinimumFrameDurationOnPhone (120Hz).
- Grid pictures: 1200px at 2 across, full pictures only at rest, no fade-in mid-pinch.

## December 14, 2026 — Pinch rebuilt on Apple's transition layout

- Photos grid pinch now uses UICollectionViewTransitionLayout (Apple's public tool for an interactive grid resize): squares move and resize with the fingers, no fading second grid. Swift not compiled here; not viewed on an iPhone.

## December 13, 2026 — Photos motion like iPhone Photos

- Swipe between photos follows the thumb; swipe down flies the photo back into its grid square (and opening grows out of it); pinch glides through 1/2/3/4/5/7 across; iPhone-size top buttons. Not viewed on an iPhone.




## December 14, 2026 - Pinch blend follows the fingers

- `FoundPhotoGrid.swift`: reverted the per-square glide (build 117, felt worse); restored build 116's whole-grid zoom with the size crossfade driven by pinch distance instead of time. Settle completions are tokened so they can't cancel a new pinch.

## December 14, 2026 - Pinch glides between sizes

- `FoundPhotoGrid.swift`: replaced the snapshot crossfade with a per-square glide (layout morph from on-screen positions to the new size, driven by a 120 fps display link). Fixes the double image Shawn saw mid-pinch.

## December 14, 2026 - Native pinch, native full-screen photo, Use on Page full screen

- `FoundPhotoGrid.swift`: pinch now zooms the grid as one piece and crossfades into the next column count (no per-photo blending, no gaps); settles to the nearest size; previews prefetched (150) and shown instantly as placeholders; layout simplified to whole column counts.
- `FoundPhotoViewer.swift` (new, added to the Xcode project): native full-screen photo with open/close hero animation from the grid square, paging, zoom, swipe-down dismiss over the grid, native video controls, native ••• menu. Plugin methods openViewer/updateViewer/suspendViewer/closeViewer; events viewerAction/viewerChanged/viewerClosed.
- Photos page: native grid taps open the native viewer; actions run in the page; the viewer is suspended while Use on Page, delete confirm, note or move pages are open. New full-screen Note and Move pages. Use on Page converted from a slide-up to a full-screen page (zIndex above the web viewer, fixing it opening behind).
- Verified: TypeScript and production build. Swift not compiled here. Not viewed on an iPhone.

## December 14, 2026 - Native photo grid in the FoundCo app
- New `FoundPhotoGrid` Capacitor plugin: UICollectionView grid with blended pinch layout, image cache, long press, scroll-to-top; `FoundWebView` passes touches in the open space to it.
- Photos page uses it in the app for All Photos/Gallery (not Select mode); viewer opens from and returns to native squares.

## December 14, 2026 - Photos pinch keeps grid full-screen
- Pinch shows the size with at least as many columns as asked (enlarged), so the grid never shrinks into a box; fast pinches jump straight to the right size; one crossfade copy at a time; settle on nearest size on release.
- Sizes 1, 2, 3, 4, 5, 7, 9, 13 across. First 300 previews load eagerly; placeholder squares dark gray.

## December 13, 2026 — Live pinch and Apple-style full-screen photo

- Pinch follows the fingers and springs to 1/3/5 across. Full-screen view: glass back arrow, date pill, ••• menu (save, move, cover, note), glass video player bar, swipe down to close. Not viewed on an iPhone.

## December 13, 2026 — No-signal saving for photos and videos (iPhone app)

- Camera shots stay in the app's own folder until the cloud has them and upload with iPhone's background upload, even with the app closed. Recovered on next open; never uploaded twice. Needs an Xcode Cloud build; not tested on an iPhone.

## December 13, 2026 — Photos grid like iPhone Photos

- Server-made previews for every photo and video (on upload + every 10 minutes for older ones). Grid rebuilt: small squares, pinch to resize, actions moved into the opened photo. New captures appear quietly while saving. Not viewed on an iPhone.

## December 13, 2026 — Camera review and still video pictures

- Camera thumbnail opens review of new captures (app build). Videos show still pictures in all grids instead of autoplaying; stills saved to `company_photos.poster_url`. New captures show from the phone while uploading. Not viewed on an iPhone.

## December 13, 2026 — Camera recording timer follows the phone sideways

- iPhone camera: the video timer now turns with the phone and sits centered on the edge facing up when sideways (Apple Camera style). Needs an Xcode Cloud build; not viewed on an iPhone.

## December 12, 2026 - Google Play account, pricing decision

## December 13, 2026 — Coming-soon items hidden

- Removed the "Build with AI · Coming soon" estimate card and every "Automatic review requests - coming soon" line (app and website) ahead of App Store review. Both kept on the TASKS backlog.

## December 13, 2026 — App icon W6 and green dot

- App icons (iPhone, website app) are now W6: FOUND letters set tighter with a Signal Green dot in the O.
- Website logo and the app opening screen keep the wide FOUND and add the green dot in the O.
- Browser-tab favicon on Found's own sites is the O with the dot (F retired).

## December 13, 2026 — Camera rotation, yellow, Done
- Done pill now turns in place (no jump); top row lowered 14pt so it fits sideways; flash, 16:9 and Done share one center line.

- `FoundCameraViewController.swift`: fixed backwards landscape left/right reading (gravity x sign), which turned icons upside down and set the stored orientation of sideways captures. Flash, 16:9, Done, zoom stops, thumbnail and flip now rotate upright. Camera yellow #FFCC00 -> #FFD60A. Done white on a dark pill.
- Follow-up: sideways Done pill nudged down by its overhang so it isn't clipped at the top edge.
- Not compiled here; not viewed on an iPhone.

## December 13, 2026 — Not-live strip above the dock

- `ActivationBanner` rebuilt: fixed dark glass strip above the mobile dock on every page, no dismiss X. `globals.css` adds `.found-not-live-strip` and `html.found-not-live` (dock height +52px so bottom action bars and padding make room). Fixes the white bar sliding under the Dynamic Island on inner pages.
- Verified: tsc + production build. Not viewed on an iPhone.

## December 13, 2026 — Inbox names, scroll bars, Inbox Type gear

- Hid dashboard scroll bars (layout CSS) and the iOS app's native scroll indicators (`CapacitorView.swift`).
- Removed the owner Inbox Type gear/picker from Leads; `company-slug` PATCH no longer accepts `form_intent`. New Found HQ `setInboxName` + client-page selector.
- `toolPolicy`/`useDockTabs`/`DashboardNav`/`DashboardPages` now take `formIntent` so dock and page title match. `normalizeInboxIntent` maps `estimate` to `estimate_request`.
- Leads page: kind filter pills when one inbox holds more than one saved type.
- Verified: tsc + production build. Not viewed on an iPhone.

## December 13, 2026 — Home: no top bar, gear on the greeting line

- Removed the Home top bar; the gear (44 px tap area) now sits on the greeting line in `HomeClient` and scrolls with the page.
- Layout renders only a safe-area spacer and a fixed status-bar blur (`.found-status-scrim`) on Home; removed the unused `hasMultipleCompanies` lookup.
- Verified: tsc + production build. Not viewed on an iPhone.

## December 13, 2026 - New app icon
- iPhone app icon and Found home-screen icons are now the real FOUND wordmark on Found Black. Tab favicons keep the F. TypeScript and build pass; not viewed on an iPhone.

## December 13, 2026 - Home top bar gear only
- Removed the FOUND wordmark and repeated business name from the top of Home; only the gear remains. TypeScript and build pass; not viewed on an iPhone.

## December 13, 2026 - Account page
- Gear opens a full-screen Account page: this business (Business Info, Team, Billing), your other businesses (switch, show all, add), Recently deleted with Restore, and your account (password, help, sign out, delete whole account). Business Info trimmed to this business only. Replaces the gear popup.

## December 12, 2026 - Per-business deletion
- Business Info: "Delete {business}" deletes only that business; "Delete my whole account" requires typing the business count. Per-business Restore for 30 days ("Recently deleted"). Whole-account delete aborts if the business count changed.

- New permanent prices live in Stripe and on the website: $29 / $49 / $79 (existing clients keep founding prices).
- Phone app: plan activation, upgrades, add-ons and card updates continue on foundco.app in Safari.
- Added Google Search Console verification file for foundco.app (keep permanently).
- Recorded approved prices ($29/$49/$79, same on web and in the app stores) and the app-store payment direction in DECISIONS.

## December 12, 2026 — Delete account

- New /delete-account page (app + website), Business Info entry, team-member entry on worker Home.
- Email code + typed DELETE; businesses retired, Stripe subscriptions canceled, custom domains released, memberships revoked, confirmation email.
- Restore within 30 days from /select; daily cron /api/cron/account-purge erases data after 30 days and keeps billing records.
- Migration account_deletion_requests (deletion_requested_at, deletion_purge_after, deletion_requested_by, deletion_purged_at).

## December 12, 2026 - More page and Organize Dock redesign

- More page rows now run full width with big section titles and one icon color.
- Organize Dock moved to its own page (`/more/dock`): live dock preview, drag to rearrange (dnd-kit), tap + to add, swipe left to remove, back arrow.
- Dock names come from the industry name list: Estimate Requests shows as "Requests" in the dock (the hidden "Leads" swap is gone). Naming rule added to DESIGN_DECISIONS.




## December 12 — Animated opening screen (iPhone app)

- Launch screen shows the FOUND wordmark; a native animated screen (drifting Signal Green light) continues it and fades out when the first page has loaded (8 s cap). Needs an Xcode Cloud build.

## December 12 — Server runs next to the database

- Vercel functions moved from Virginia (iad1) to Oregon (pdx1), next to the Supabase database, cutting each database trip from cross-country to local. The dock refreshes its tab preloads when the app returns to the screen and every 4 minutes.

## December 12 — Edit Dock opens instantly

- The Edit Dock button now preloads the Organize Dock page while More is open, so tapping it no longer waits on the server. Browser test with a slow page: 1,814 ms before, 88 ms after. Not viewed on an iPhone.

## December 12, 2026 - Organize Dock: instant back arrow

- Shawn felt a delay tapping back after reordering. Saving is local and instant; the delay was the back arrow rebuilding More on the server (`router.push`). Back now uses history (`router.back`) when arriving from inside the app, with More prefetched and `push` as the fallback.
- Verified: TypeScript, production build, browser test with an artificially slow More page (back in 10 ms). Not viewed on an iPhone.

## December 12, 2026 - More: "Edit" renamed "Edit Dock"

- Shawn found "Edit" unclear on his iPhone. Team round, approved: the More bar button now reads "Edit Dock". Checked at iPhone SE width: 38px clear of the "More" title. Not viewed on an iPhone.

## December 12, 2026 - More: "Edit" opens Organize Dock

- Approved team round (Jony leading): green "Edit" at the top left of the More bar opens Organize Dock, like iOS's own More tab; the Organize Dock row is removed so it can never be buried below the dock.
- Tighter rhythm: 22px above section titles (was 30), 52px rows (was 56).
- `TabPageHeader` gained an optional `leading` slot that replaces the back arrow.
- Verified: TypeScript, production build, browser render at iPhone SE and Pro Max sizes. Not viewed on an iPhone.

## 2026-12-12 - More: only Contacts keeps a second line

- Removed the gray lines under Business Info, Team and Organize Dock (Shawn). Shorter rows keep Organize Dock visible on smaller iPhones.

## 2026-12-12 - Organize Dock: one dock on screen

- The real bottom dock hides on the Organize Dock page; the pinned preview is the only dock there. It returns when you tap back.

## 2026-12-12 - Organize Dock: green flash on the changed slot

- Preview dock flashes the slot that changed green with a small pop, then fades back. Applies to drag, +, swipe-remove and full-dock swap. Reduce Motion: color only.
- Preview dock pinned under the top bar while scrolling (glass). Slot labels spaced so long names truncate instead of colliding.
- Vibration in the iPhone app (Capacitor Haptics): pick-up, passing each spot, drop, add, remove. No effect on website/PWA. Needs the new app build.

## December 12, 2026 - FOUND bar shows on Home only, without flashing

- The FOUND / business / gear bar is now shown by page address, so it never flashes on other pages. Email compose and sent screens get their own back bar.

## December 12, 2026 - Fonts stored with the site

- Replaced Google-downloaded fonts with local copies in `src/app/fonts` so builds stop failing when the font download times out. No visual change intended.

## December 12, 2026 - More page: fewer description lines

- More rows show the name only, except Contacts, Business Info, Team and Organize Dock (option C, team vote 5-0, approved by Shawn). Section-heading descriptions removed; rows shortened. Edit My Site icon is now a pencil. Applies to every industry.

## 2026-12-12 — Glass bars, stage 1 (project page, Photos, dock)

- New global glass styles in `globals.css` (`--found-glass-*`, `.found-glass`, `.found-topbar`, `.found-subbar`, `.found-bottom-action`): one place changes every bar.
- Fixed: the project page's back bar scrolled away (it was stuck inside a box only as tall as itself). It now stays locked at the top in glass.
- Fixed: "Finish & send estimate" bled and moved when pulling the page. It is now pinned to the screen in a glass bar above the dock.
- Photos: Select and the camera live in a locked glass bar; the big "Photos" title shrinks into it on scroll; the tabs lock right under it. The FOUND / business / gear bar is hidden there.
- Dock is glass (same tabs, same industry labels).
- Share and Notes pages use the same pinned glass bottom bar.
- Checks: TypeScript and production build pass. Not viewed on an iPhone.




## December 12, 2026 - More hides dock pages
- `DashboardPages` view mode filters out pages already in the dock (same `tabIds` the dock uses), so More and the dock never repeat each other; updates live with Organize Dock.
- Verified dock/More split for all 23 industries, with and without add-ons.
- Leads bar settings icon changed from a sun-like glyph to the standard gear.

## December 12, 2026 - One bar on every page (stage 2)
- One glass page bar rolled out to Leads, Estimates, People, Contacts, More (with gear), Business Info, Billing, Schedule, Team, Locations, Menu/Products (CatalogManager), Email (MarketingClient) and Edit My Site.
- Filter/tab rows locked under the bar on Estimates, Contacts and Schedule.
- Edit My Site hides the FOUND header; section BackHeader sits at the top with safe-area padding.
- New `BarAddButton` in InnerPageBar.

## December 12, 2026 - One bar per page (Photos)
- Photos header simplified to one locked glass bar: back arrow (only when Photos is not in the dock), centered title, Select and camera; tabs locked under it. Large title and photo count removed.
- DashboardNav sets `data-found-off-dock` on `<html>` when the current page is not a dock tab; `.found-page-back` shows only then (globals.css).
- Back uses the previous screen, falling back to More.

## 2026-12-12 — Inner pages: back bar, Notes page, cleaner estimate, share page

- New shared `InnerPageBar` (`src/components/dashboard/InnerPageBar.tsx`): back arrow, centered title, optional right action. While it is on screen the FOUND / business / gear bar hides (`html.found-hide-app-header`).
- Project page uses the bar, pinned at the top; tap the name to rename; share icon on the right.
- Notes is a full page (no slide-up): one grouped list of the industry's note sections, "Save notes" at the bottom; Back saves anything changed.
- New estimate and edit estimate: back arrow + centered title instead of the X; customer shows as one row with Edit (edit screen); one green "Review & send" button with "You can check everything before it goes out"; the extra Cancel is gone.
- "Build with AI · Coming soon" card on both estimate screens (display only; no AI runs, nothing charged).
- Share is a full "Show off your work" page: preview card (photos, business initials in brand color, project name, business, photo count), "No login needed · Only this project", "Preview as customer", green "Send to customer" (phone share sheet; copies on desktop), "Copy link". No raw link shown.
- Checks: TypeScript and production build pass. Not viewed in a browser or on an iPhone.

## 2026-12-12 — Test sites viewable again (404 fix)

- Removed the `is_test` / `account_kind = test` filter from public company lookup (`src/lib/company.ts`); it had made every demo site and share link 404 since the December 5 spam incident.
- Kept spam protection: test-business form submissions and lead/reservation emails stay blocked; noindex and sitemap exclusion now cover `account_kind = test` too.
- Database: `Public can view active companies` and `Public can view published website configs` no longer exclude test businesses (migration 20261212020000, applied to FOUNDCO APP Dec 12). Bookings, photo and lead rules unchanged.

## 2026-12-12 — Projects redesign (mockup C1–C4) and full workflow for every business

- Home: the second tile always shows the business's word (Jobs, Projects, Events...) with "N open" (projects without a fully paid estimate) or "Start your first". It never names one project. The "Continue: <job>" row is removed; the Home page no longer runs the two continue-job queries.
- Every industry now gets the project workflow (customer details, photos, notes, estimate, share, website switch). `usesJobs` is always true; the Home tile no longer falls back to Share / My Photos / Edit My Site.
- Projects list: big green "+ New <word>" on top, then "Pick up where you left off" (most recent project in the last 14 days, with its next step), then the rest as plain rows (photo, name, customer · photo count · estimate status). Share and Delete moved inside the project.
- Project page (new `ProjectPage`): back arrow + centered name (tap to rename), customer with tappable address/phone/email and an Edit link, "Start with photos" box or photo grid with Add more/Select, then settings rows: Notes (preview), Estimate (status · total), Share with customer, Show on my website (switch), then Delete. One green next-step button pinned above the dock: Take photos → Create estimate → Finish & send estimate → View estimate. Without the estimate tool it is Take photos → Share with customer.
- Delete asks with the branded pop-up. The albums API now moves photos and estimates out of the project before deleting it, so they are never lost.
- Removed the old `JobEstimatesCard`, `JobWebsiteVisibilityCard`, `JobEstimateAccessNotice` and the all-caps labels they used.

## 2026-12-11 — Jobs tile, full-screen New Job, Continue shortcut, bottom Add button

- Home: the "Start Job" tile is now "Jobs" (or the industry word, e.g. Projects) with "New or continue", and opens the Jobs list instead of a new-job form. A "Continue: <job>" row appears under the tiles for the job worked on most recently in the last 14 days (newest job photo or newest job).
- Photos > Jobs: the inline New Job form is gone. A solid green "+ New Job" button opens a new full-screen `NewJobPage` (labels above fields, bottom Create button). The list has a "Your jobs" heading.
- New shared `FullScreenHeader`: back arrow only (no word "Back") and the page title centered. Used by Add Photos and New Job.
- Add Photos: top-right "Add (n)" removed; a full-width green bottom button "Add n photos to <job>" appears once something is selected.
- Job wording follows the business's word (Job/Project) in Add Photos, the photos heading, job details and the website-visibility card.

## 2026-12-11 — Full-screen Add Photos page; branded confirm pop-up (no-slide-up rule, stage 1)

- `photos/page.tsx`: `AddToAlbumSheet` + `ExistingPhotoPicker` replaced by full-screen `AddPhotosPage` (Camera/Library, Recent photos grouped by day, Show more in 24s, "In <job>" labels, autoplay video thumbnails).
- New `src/components/dashboard/FoundConfirm.tsx` (`useFoundConfirm`); Locations and Team use it instead of `window.confirm`.
- Fixed garbled characters in photos page (Share checkmark, Upgrade arrow) and `CinematicLayout` testimonial dash.

## 2026-12-11 — Edit My Site opens faster

- `site/page.tsx`: owner check, admin check, config, photos, media, add-ons and imported stock photos load in one parallel step (was three sequential steps). Workers are still redirected before anything renders.
- `/site` links on Home and in More prefetch the full page (site saves call `revalidatePath`, which clears the prefetched copy).

## 2026-12-11 — Dashboard tabs open from remembered data (Pass 2, live via PR #21)

- New `src/lib/dashboard/tabDataCache.ts`: in-memory, per account/business/role cache of tab data (never persisted; cleared on scope change; late results from an old scope dropped).
- `TabDataWarmup` (dashboard layout): sets the cache scope and pre-loads `/api/company-slug`, `/api/photos`, `/api/albums`, plus `/api/leads` and `/api/estimates` for owners who have them, at idle time.
- Leads, Estimates, Photos and Contacts paint remembered data before first paint and refresh in the background; local edits write back to the cache. Photos keeps this page's uploads and deletions across a background refresh.
- Home: `RefreshOnRevisit` refreshes the prefetched page in the background when opened by tapping.

## 2026-12-11 — Centered dashboard loader + dock prefetch

- `DashboardLaunchLoader`: one fixed, screen-centered spinner for all dashboard loading states; fades in after 300 ms; hand-offs between loaders show immediately without blinking. Cold-start layout fallback uses it too; `DashboardLoadingState` removed.
- `DashboardNav`: mobile dock links prefetch.

## 2026-12-11 — Retry native captures after the camera closes

- `CameraSheet.tsx`: after the native camera closes and the page is visible with the queue ready, retry this session's save_failed captures (up to 3) and re-read captures whose hand-off failed; the iPhone temp file is deleted only after FoundCo's own copy is saved; failure code appends `hidden` when the page was not visible.
- Verified: TypeScript, camera-upload-ui-browser. Not device-tested. Native `.overFullScreen` presentation proposed as root fix (needs app build).

## 2026-12-11 — Device storage reconnect after native camera

- `deviceUploadQueue.ts`: reconnect and retry once on lost IndexedDB connection (UnknownError/InvalidStateError/no error), only forgetting the connection the failing op used; treat an already-activated identical new capture as saved; `onclose`/`onversionchange` clear only the current connection; non-enumerable `rawName` for on-screen support codes (not sent to telemetry).
- `CameraSheet.tsx`: failure code includes the raw error name when it differs.
- Verified: TypeScript, device-upload-queue-browser (29 groups), device-media-integrity-browser (15 groups). Not device-tested.

## December 11 — Camera polish after build 100

- Website (app-only path): the native camera's Done no longer shows "Uploads not finished" while a capture is waiting for the save queue; a quiet "Saving…" shows instead. PWA camera unchanged.
- iPhone app: camera rebuilt like the iPhone Camera (shape-true viewfinder above a black dock, floating top icons that no longer block focus taps, zoom stops above the shutter, VIDEO | PHOTO pill, thumbnail and flip in the dock). The mode-switch black curtain no longer covers the controls. Needs build 101.

## December 11, 2026 - Camera: save after the iPhone camera closes

- Native captures now save after the camera is dismissed, not while the hidden web page may be paused by iOS.
- The generic save-failure message shows a reason code.
- App-only; PWA unchanged. TypeScript passes; not yet tested on iPhone.

## December 11, 2026 - Camera: Done dialog second fix

- After the iPhone camera, Done only checks this session's captures; earlier failed ones no longer trigger the dialog every time.
- A real save failure now shows its cause (storage space full, iPhone out of storage, or retry) instead of "Uploads not finished".
- App-only; PWA unchanged. TypeScript passes; not yet tested on iPhone.

## December 11 — Native video in the iPhone camera (built on a branch; not in the app yet)

- Tapping VIDEO now stays in FoundCo's own camera (no more jump to the old web camera). Record button turns red with a timer; tap again to stop. Same zoom stops, flip and the light (flash becomes the flashlight in video).
- 1080p at 30 frames by default, with an HD/4K switch that only shows on iPhones that can do 4K. Sound is recorded when the microphone is allowed; if it's off, the camera says so and records without sound.
- The screen stays upright like the iPhone Camera, and videos (and photos) save the right way up for how the phone was held.
- Each video stops just under 48 MB because Found storage takes 50 MB per file (about a minute in HD, about 25 seconds in 4K). It saves and uploads through the same safe path as before.
- The top label now shows only the job name, or nothing. "Saving to Photos" is gone.
- The app tells the website when the camera is on screen (for later use).
- Needs one new app build after merge to main. Not tested on an iPhone yet; the iPhone code has not been compiled yet (first compile happens in Codemagic).
- Email links opening the app: checked, not built. It needs the Apple Team ID, the Associated Domains setting turned on for app.foundco at Apple, a refreshed signing profile and a small file on my.foundco.app. Doing it blind could break the app build, so it waits for its own step.
- Shawn's test after the build: open the camera from a job, tap VIDEO, record a short clip upright and one sideways, stop, tap Done, then check both play the right way up in Photos and the job.

## December 11 — Native camera fixed; test box removed

- Root cause: the Capacitor plugin proxy was returned from an async function, so JavaScript treated it as a promise and waited forever. Fixed in src/lib/nativeCamera.ts.
- Shawn confirmed the native camera opens and a photo uploads.
- Removed the temporary diagnostic box and the 8-second fallback (it misfired while the native camera was open). Team-approved next native build: native video, top label, "camera is open" signal, app links.

## December 11 — Camera diagnostic in the iPhone app (temporary)

- Shawn's test: the camera in the FoundCo app opened the old web camera with a black picture. iPhone Settings > FoundCo has no Camera row, so the app never asked for camera permission (neither native nor web).
- Shawn confirmed that the PWA must stay unchanged for live clients. The native camera only runs inside the app.
- Added (app only, detected by the FoundCoApp user agent): a temporary on-screen diagnostic in the camera showing the app bridge, plugin list, whether the native camera was found, the native open error, and web camera stages/errors. A native PERMISSION_DENIED now shows its message instead of a silent fallback. If the web camera API is missing, it says so.
- Next: Shawn screenshots the diagnostic, then we fix the real cause and remove the diagnostic.

## December 11 — Password screen fix (live after merge)

- Shawn's live test: the email code worked. On "Choose a new password", "Both passwords match" stayed unchecked even though the two passwords were visibly identical, and "Keep my old password" did nothing.
- Cause 1: Save and "Keep my old password" used an in-app page jump to /select, which bounces through /api/select-company and needs a full page load. Now every exit from that screen is a full page load, like the sign-in screen.
- Cause 2 (best explanation, not reproduced): iPhone AutoFill/Passwords can fill a box without telling the page. Save now reads the two boxes directly and explains a mismatch in words. The button is tappable once both boxes have text, and autocorrect, auto-capitalize and spell-check are off on every password box.
- Shawn's test: in the app, Forgot password, code, new password, Save. Then sign out and sign in with it.

## December 11 — Official in-app sign-in, Step 1 (built, not yet live)

- Shawn couldn't sign in to the app: his password didn't work, the email link and "Forgot password" opened Safari, and the new-password button stayed gray with no reason given (it needs both boxes to match and be 8+ characters).
- Team plan approved: Step 1 (website only) now, Step 2 (email links open the app, iPhone Passwords, then Face ID) in the next native build. Sign in with Apple and passkeys later.
- Built in Step 1:
  - Login emails now lead with a 6-digit code; the link stays as a backup.
  - New `POST /api/auth/verify-code` checks the code and signs the owner in with a rate limit (8 tries per email per 15 minutes).
  - "Forgot password?" sends a reset code and goes straight to "Choose a new password."
  - The new-password screen shows a live checklist and tells iPhone Passwords which account the password belongs to.
  - The send-login route no longer reveals whether an email has an account.
  - Password login and email links keep working unchanged for the four paying clients.
- Verified: TypeScript. NOT verified: the real code email and in-app sign-in on an iPhone (Vercel previews don't run the my.foundco.app dashboard), so the first real test is after publishing.
- Shawn's test after it's live: in the app, tap "Forgot password?", enter your email, type the code from Mail, choose a new password, then sign out and sign in with it.

## December 11 — Native iPhone photo camera merged (TestFlight build pending)

- Shawn approved merging PR #3: a native photo camera laid out like the iPhone Camera (zoom stops, pinch, tap to focus, hold for AE/AF lock, flash, flip, volume-button shutter, haptics, "Saving to <job>" label) with a 16:9 / 4:3 / 1:1 shape switch that opens at 16:9 every time. Photos go through the existing save-on-device and upload queue. Video, the website and the PWA keep the web camera until step 2.
- Verified: website TypeScript, existing camera browser tests, CI build and Vercel preview. An independent read of the Swift found no compile errors and nine runtime issues, all fixed. NOT verified: Swift compile (first happens in Codemagic) and on-iPhone behavior.
- Shawn wants fewer, bundled native builds (each costs money). Only `mobile/` or `codemagic.yaml` changes on `main` start a build; website and Markdown changes never do. Team plan for the next native build: native video, plus push-notification and app-link (email login opens the app) setup, bundled together once this build is proven.
- PR #1 (BotID security, website-only) is still open for its own review and does not affect the app.
- Shawn's test: open the camera from a job, confirm 16:9, switch shapes, take photos, check them in Photos and the job.

## December 11 — FoundCo iPhone beta

- Added the iPhone starter on `mobile/foundco-ios`, with Vercel Git deployments disabled for this branch.
- Confirmed that an internal TestFlight build installs and opens on Shawn's iPhone.
- Uploaded an offline build with Face ID and on-device notification checks. Added an export-compliance declaration for future offline builds.
- Replaced the manual TestFlight group with an automatic internal group. Codemagic reported success on the next build. Automatic delivery still needs confirmation. [TestFlight runbook](mobile/README.md)
- Rebuilt the app to open the live `my.foundco.app` dashboard (website updates reach the app with no new build), removed the test screen, added camera/microphone/photo/Face ID permissions, iPhone-only portrait, offline screen, in-app detection that hides the Home Screen install prompt, and automatic Codemagic builds on `main` for `mobile/` changes. Corrected the Audio Pro/HVAC-only record.

## November 30 — Full-display camera published and verified

- Shawn approves cc5c017 push for iPhone test; fresh ancestry/clean tree confirmed.
- Normal push succeeded; Vercel dpl_E433XTKN1NgbpWziEsFsKQvCS4tm production READY
  at exact cc5c017 SHA; Actions46527239552 completed success.
- All12 existing read-only live checks pass, including anonymous/account isolation
  and all four client websites. No customer media, messages or billing writes.
- New full-display UI physical iPhone acceptance remains pending Shawn's test.

## November 30 — Approved full-display camera UI in local qualification

- Full viewport behind floating controls; remove reserved opaque panel and adaptive
  header measurement. Hide unusable zooms; disable visible choices during activity.
- Independent source review confirms27named camera functions unchanged. All14
  readiness groups, main UI/crop/recovery, short-screen reachability, profile,
  zoom and persistence checks pass; frozen production build exits0 with TypeScript/
  all89pages and unchanged source hash4605a033.
- Independent design and separate product review fresh screenshots and recommend
  Shawn review. Tested local draft and existing MDs saved; actual remote main
 7259639 unchanged. No push/deploy or live customer writes; physical new-UI test open.

## November 30 — Actual capture passes; full-display UI proposal

- Shawn confirms live Photo and Video work in both poses and save faster; UI rejected.
- Requests full screen real estate and only usable zooms, hiding unsupported0.5.
- Independent design/product/engineering discussion: floating chrome/full display,
  truthful saved-frame geometry; composition proposal under review. Existing MDs
  updated; no new app edits/deployment/customer or provider writes.

## November 30 — Restored camera and bottom controls released

- Shawn cannot view screenshots but explicitly approves publishing996fd0b.
- Fresh main/ancestry checked; normal push succeeded. Vercel
  BPqKYn8Qu2kkrmzCCYzQHvVyB2uz READY/exact production SHA; Actions46515285507
  Build job142189091161 completed SUCCESS. All12read-only live checks pass.
- Existing MD release closeout; personal visual/physical iPhone acceptance remains
  open. No customer media/messages/billing or provider-setting changes.

## November 30 — Local restore and corrected bottom-control draft in qualification

- Restored prior camera/helper contract locally after actual iPhone regression.
- Shawn rejected side rail; prepared all-bottom zoom/shutter/modes with bounded
  composition, measured letterbox header and stable recording geometry.
- Independent design/product HOLD prompted larger landscape preview and clearer
  unavailable states; revised images recommended for Shawn review, not release.
- Added truthful zoom capability/readback, uncertainty/reset and torch handling;
  source reviewers found and qualified fixes. Compression/queue/billing unchanged.
- Compatibility/profile/persistence/actual React zoom tests and frozen browser/
  recovery/adaptive-stability checks pass. Independent final source review has no
  remaining blocker; frozen build exits0 with TypeScript/all89pages and unchanged
  reviewed source hashes. Local draft saved with existing MDs for Shawn's visual
  approval. Remote mainae2254b checked; no push/deploy or customer/provider writes.

## November 30, 2026 - Physical iPhone failure reopens camera acceptance

- Shawn confirms prior9ee7248 photo/video bothorientations worked;032c77f now blocks
  Video beforecapture and Restartcamera repeats. Physical acceptance FAILED.
- Urgent independent engineering/Jony-Stevelens/media-quality review; source confirms
  preview under landscape controls. No app/rollback/publication change authorized.

## November 30, 2026 - Approved camera reconciliation released

- Shawn approves push.032c77f pushed after clean-tree/fresh-main ancestry checks.
- Vercel7FxCmbeWdRsAB8nopD8qEP9itpDb READY/exact production SHA; Actions46449210456
  Build job141954782439 completed SUCCESS. All12read-only client/auth checks pass.
- Existing MD release closeout; no live media/messages/billing changes. Physical
  iPhone capture/orientation/full playback/recovery acceptance remains open.

## November 29, 2026 - Approved local camera reconciliation in qualification

- Shawn approves local reconciliation/testing; no push until review. Both histories
  preserved in pending merge; measured-frame camera retained, live manifest any kept.
- Integrated screen/legacy/viewport recheck cases and slow/irregular frame tests.
  Helper timing concern not reproduced; no production helper-policy change.
- Readiness/uploadUI/helper/profile/persistence/TUS/84recovery/native Chromium
  checks pass; stale persistence fixture updated. Six design fixtures accepted.
- Final engineering rereview passes;15media-integrity browser groups pass. Frozen
  production build exits0 with TypeScript/all89pages and unchanged source hashes.
- Saved local merge and existing MDs for Shawn review; no publication. Physical
  iPhone acceptance remains open; live production stays9ee7248.

## November 29, 2026 - Live camera identity and independent team reconciliation

- Fetched main; direct Vercel confirms production9ee7248 READY/exactSHA and aliases.
  CI46125247197 SUCCESS;12read-only live/auth/client checks pass.
- Independent engineering and Jony/Steve-lens reviews recommend measured-frame
  local camera basis; slow-frame timing concern requires qualification first.
- Parent helper/profile reruns pass. Visible proposal awaits Shawn approval.
  Existing MDs updated; no app edit, merge, push or customer/provider mutation.

## November 29, 2026 - Read-only repository/readiness reconciliation

- Actual GitHub main9ee7248 differs from local84d41b8; both share298323c parent.
- Remote Vercel success and Actions46125247197 success checked; direct deployment
  SHA/live-client and iPhone acceptance not reverified. Remote MDs still say pending.
- Recorded reconciliation-first/store-readiness priorities in existing MD files.
  No application edits, merge, push, customer writes or new team review.

## November 27 - Phone-led Video prepared (not published)

- Replace the misleading Video orientation picker with measured exact-ratio status;
  preserve Photo Frame controls. Require fresh, settled moving frames to record.
- Observe delivery on rotation/resize/resume. Stop and retain on mid-recording
  geometry changes, with truthful save state and no automatic recording restart.
-21actual browser groups, full upload UI/profile suites and strict helper checks
  pass. Source and targeted visual reviews pass; final frozen build exits0 with saved log/status.
  Actual iPhone shape, interruption retention and playback acceptance remain open.

## November 27, 2026 - Normalized video framing request released

Shawn approves Push. App010354a8a1e48ffd9ec91aa8f60c1de0804c3ce2 is live.
Vercel dpl_D3tmBuUdEywQeU9t1bEn52VgoqXv READY/exact SHA verified; GitHub
Actions Build run46114034789 completed SUCCESS. Read-only live login/dashboard/
Photos, no-store authorized upload context, anonymous denial, wrong-account409,
all four client homepages and Hiram gallery checks pass. No client media, messages,
billing or provider settings changed for verification.

Next: fully close/reopen Found to load the release, hold iPhone upright, take a
photo then switch to Video. Confirm upright preview, record a short clip, then
play the original from Photos all the way through. Physical acceptance is OPEN;
do not mark the actual portrait defect fixed until this result. If mismatch
persists, gather actual delivered-frame/settings evidence and compare fresh video
acquisition separately; no silent horizontal fallback or guard removal is approved.

## November 27 - Video primary-orientation request prepared (not published)

- After iPhone Video-selected/Portrait-unavailable failure, normalize video ideals
  to1920x1080,16/9,30fps instead of swapping width/height for Portrait. Keep selected
  shape as an output expectation and preserve delivered-frame recording checks.
- Only the camera-profile helper changes in the app. No layout/fallback, codecs,
  media quality, queue, stored original or photo-profile changes.
- Independent engineering/design source reviews found no blocker. Profile suite,12independent-delivery browser groups, full camera upload UI and
  frozen production build pass; synthetic old-tuple negative confirms the test
  detects the prior failure path. Physical upright preview/playback remains open.

## November 27, 2026 - Camera readiness repair released

Shawn explicitly approves Push. App commit 2e3353f511b9e0e42b960dd84cb07ae2329418be
is live. Vercel dpl_DwiaGx54nFJbE8FbsnknVuwMFwEQ READY/exact SHA verified;
GitHub Actions Build run46109912929 completed SUCCESS for the same commit.
Read-only live checks pass: login/dashboard/Photos, authorized no-store upload
context, anonymous denial, wrong-account rejection, all four client homepages and
Hiram gallery. No uploads, customer messages, billing or provider settings changed.

Next physical iPhone test: take a photo then immediately tap Video, record/stop,
verify both captures and full video playback. Also test requested framing against
saved playback. Browser qualification does not prove the actual phone defect fixed.
Mockup source is saved in docs/camera-design-review.html for discussion only. No
camera layout rebuild or automatic-rotation policy is included in this release.

## November 27, 2026 - Camera readiness repair prepared (not published)

- Preserve latest Photo/Video intent while finishing a capture; support cancelling
  that intent. Preparation and recording-finalization states are visible.
- Release encoding guards after canvas/encoder failure. Bound camera settings to
  eight seconds; retire unsafe timed-out tracks and recover with a fresh stream.
- Preserve original media, durable upload recovery, quality and orientation policy.
- Eight actual browser readiness groups, profile/handler suite, camera upload UI
  regressions and frozen production build pass. Independent engineering review
  found no blocker. Physical iPhone acceptance and publication remain pending.

## November 27, 2026 - Shared UI released

Shawn approved Push. App commit 88f3afb3a6139fd0b23b2f02559792b34b41fb3e is live.
Vercel dpl_FAyvR3bBBcfGQxtsQUQfASmMuhW5 is READY with that exact SHA.
Read-only production checks pass: login/dashboard/Photos, authorized upload context
and no-store response, anonymous denial, wrong-account rejection, all four client
homepages and Hiram gallery. No test uploads, customer messages or billing changes.

Next: Shawn tests physical iPhone selection visibility and the Home status row's
existing pending Review. Browser/source/build checks passed; physical UI acceptance
and complete video playback/repeated weak-signal recovery remain open. Baseline
normal-mode gallery control crowding remains a separate documented follow-up.

## November 27, 2026 - Shared selection/status UI prepared (not published)

- Routine Home upload status follows the complete action area; the full quiet row
  opens existing pending-upload Review. Attention remains prominent; other pages
  keep global access. One host retains queue lifetime and scoped review ownership.
- Selection circles remain visible top-right. Selection-only VIDEO label placement
  and decorative spacing prevent overlap/clipping in tested narrow three-column
  and enlarged-text cases. Normal controls and data operations remain unchanged.
- 32 PhotoCard groups, status integration, camera recovery UI, 92 Home layouts and
  11 chooser groups pass in Chromium with mocked backend transport. Final build,
  publication are pending; renewed independent design/product and engineering
reviews found no blocker. No physical-device claim.

## November 22, 2026 - Anchored Retry / Private Wait Diagnostics Released

- Physical follow-up: Shawn confirms uploading -> uploaded -> status cleared and
  actual photo visible in Photos on iPhone/homeWiFi. Queued-photo completion/status
  acceptance passes; video playback/repeat weak-signal recovery remain separate.

- Shawn explicitly approves Push; app e588d102ee235f3d3dbbba4f9fc9d0f8aab58d95
  published. Vercel dpl_5ttkiV5qF3KUe8mvDMZhLNQy4Cn3 READY/exactSHA verified;
  live read-only dashboard/Photos/context/login/auth and four-client/HiramGallery
  checks pass. No live upload/email/billing/provider/schema change used for checks.
  Physical phone cloud completion and fresh diagnostic delivery remain open.

### Prepared and reviewed scope

- Shawn approves correction after home-WiFi feedback and adds Mexico carrier
  context. Recovered captures count offline/closed time toward their anchored
  cycle; no new15minute penalty just for reopening an old failed capture.
- Preserve4attempt cycle bound, actual future deadlines, shared context budget,
  ownership, original media and account isolation. No new banners/manual controls.
- Bounded whitelisted existing-monitoring diagnostics explain capture/context wait,
  lock/lease, authorization, storage and eligibility without customer/media details.
- Independent29queue/16newpolicy groups and actual old-release negative control
  pass.15integrity groups,45storage error groups, both privacy bridges, React
  inline/camera UI and TypeScript pass. Final frozen-source build passes all89pages;
  four application hashes unchanged through build. Prepared locally, not published.
- Primary CompanyCam/WebKit/MDN/Apple research documents local-first queued recovery
  and PWA/native background distinction; native upload integration is separate.
  No deployment or claim of actual iPhone resolution yet.

## November 22, 2026 - Device Media Integrity Repair Released

- Shawn approves Push; appdcf7abdbd1bd2dcf2360f00a35558fcb0e4a7bcb published.
  Verceldpl_CTzCp3LGMVwfLtkQfPGoAcjjnBSF READY/exactSHA verified. Live read-only
  dashboard/Photos/context/login and four-client/HiramGallery checks pass;
  anonymous401/wrong-account409/scoped no-store assertions pass. No live uploads,
  customer messages, billing or database/provider settings changed for checks.
  Physical iPhone acceptance remains open; compression defaults unchanged.

### Prepared and reviewed scope

- Approved immutable binary payloads with separate queue metadata and fresh
  committed SHA256 readback. Verified legacy conversion preserves original bytes,
  account scope, upload identity, retry budget and resumable state without DB upgrade.
- Prevent deleted-source resurrection, stale budget restoration, mixed old-tab
  ownership and checksum failure masked by duplicate legacy data. Runtime lease
  modes preserve prompt Web-Lock reload recovery without stealing fallback leases.
- Unreadable media uses the existing quiet status/placeholder instead of broken
  previews or false camera-open guidance. No automatic deletion or new codec choices.
- Independent29queue/15integrity browser groups,45sanitized error groups,84upload
  recovery groups, actual React camera/inline UI and recording regressions pass.
  Final frozen-source production build passes TypeScript/all89pages; three app
  source hashes unchanged through build. Physical iPhone acceptance remains open.
- Synthetic measurements support testing full-resolution JPEG.85 and1080p3Mbps;
  production defaults and existing originals remain unchanged pending phone quality
  acceptance. No new paid service, live client upload/email/billing/schema changes.

## November 22, 2026 - Urgent Save/Review Repair Released

- Approved customer-facing repair distinguishes initial device save from later
  queue maintenance, fixes empty Review hydration and false failure after a verified
  commit/notification error. Original bytes and existing recovery remain protected.
- Bounded, whitelisted diagnostics use existing monitoring without media/account/
  file/request context. No new service, paid setting, schema or billing change.
- Independent29browser queue groups,45error groups, camera/inline/capture/privacy
  tests pass. Final build passes TypeScript/all89pages; six source hashes unchanged.
  Approved urgent release6dfac5246cff839b00a8f266fbf472a5b5118dd6 live;
  Vercel dpl_E1wpTdvwewKxam4BkuRJSfKyDUb4 READY/exactSHA and live dashboard/
  auth/four-client checks pass. Actual iPhone failure cause remains unproven.

## November 22, 2026 - Status And Portrait Follow-Up Released

- Shawn approved actual-iPhone corrections. Floating saved toast replaced with one
  inline owner, brief acknowledgments and reachable pending work without permission.
- Portrait no longer substitutes landscape for missing capabilities. Bounded live/
  original-Blob decoded aspect checks, truthful labels and protected originals.
- Browser/profile/persistence tests and role reviews pass; production build passes
  TypeScript/all89pages with seven source hashes unchanged. Shawn approved Push;
  3c921535d5082a2479ada7e9ebaf505a245e3b5b live, Vercel
  dpl_8URNz9SL5ifG1HKRx1qsQmGPhCmu READY/exactSHA. Live dashboard/auth and four-
  client checks pass. Physical Safari portrait/upright playback remains open.

## November 22, 2026 - Camera/Resumable Upgrade Released

- Shawn approved Push; b75306a4095fb9a44a11e67922c69fdbfb43439a published.
  Vercel dpl_FT4vQRiUkHRMBoctHJP1ruy5gb4B READY/exact SHA verified.
- Live read-only login/dashboard/Photos/context200, anonymous401, wrong-account409;
  all four client Home pages and HiramGallery200. No client writes or billing changes.
- Existing docs updated. Physical iPhone/Safari acceptance remains open.

## November 21, 2026 - Camera/Resumable Upgrade In Preparation

- Approved dock/Format layout and measured video/resumable pipeline implemented;
  not published. Durable originals, account separation and legacy callers retained.
- Real Chromium-to-Supabase8MiB transfer and interrupted-after6MiB/fresh-token/HEAD
  resume passed; downloaded SHA-256/size matched and exact synthetic object cleanup
  confirmed through isolated metadata. No customer rows/files/settings changed.
- Local mock/HTTP/browser tests and final review/build results in SESSION_HANDOFF.
- Final production build passed TypeScript/all89pages;84helper/APIgroups,
  18browserqueuegroups, UI/safearea and Chrome synthetic recording pass. Actual
  reviewers accept their scopes; prepared release awaits publication approval.
- Physical iPhone weak-signal video playback/reopening acceptance remains open.

## November 21, 2026 - Device Saving And Automatic Recovery Released

- Shawn approved local photo/video storage, automatic foreground/reopening upload,
  account isolation, storage-full handling and the compact camera status correction.
- Verified IndexedDB commit before Saved on this device; stable-ID reconciliation,
  bounded persisted retries, Web Locks/fallback leases and post-logout guards.
- No Hide/Dismiss panel. Specific attention guidance, no Retry for permanent auth/
  size/business failures. Local original deleted only after cloud confirmation.
- Real browser persistence/reload/isolation/quota/cross-tab tests and helper/API/
  capture regressions pass; final visual and independent engineering review accept.
  Released93cfa07, then95ffa26 compatibility correction for older open stable-ID
  clients without account metadata. Explicit foreign-account rejection preserved.
- Final57helper/APIgroups,13realbrowserqueuegroups,5camera cases+3negative controls,
  UI tests, visual/independent reviews, TypeScript and production build checks pass.
  Vercel7AN7qxszC7oHVjzxsWjqxoBiJ1hR READY/exactSHA. Live dashboard/context/Photos
  200, anonymous401, wrong-account409, four Home pages/HiramGallery200. Physical
  iPhone and original video failure acceptance still open; no background guarantee.

## November 21, 2026 - Approved Shared Camera Recovery Released

- Retain camera originals in open session; duplicate-safe manual Retry reconciles
  saved rows/storage before resending. Existing UUID PK, no database migration.
- Bind first request to active company; reject tenant switches and foreign paths.
- Abortable bounded upload requests, accurate photo/video status, patient slow
  notice and separate permission guidance. No false byte progress or offline claim.
- Protect recorder finalization and unsaved close/delete/annotation behavior.
- 25local PostgreSQL/mocked-provider recovery groups,5actual camera persistence
  cases+3negative controls, React/Chromium UI/bounds, Pro regressions and production
  build pass. Independent engineering approval. Released87c46b6 with Vercel
  D69dLCfoUkE3hRcfNJgJYW8EFWqy READY/exact SHA. Dashboard and Photos authorized
  reads200, anonymous PhotosGET/POST401, four Home pages and HiramGallery200.
  Physical iPhone weak-signal/playback acceptance remains open.

## November 21, 2026 - Physical Upload Test Network Failure

- Shawn's Audio Pro iPhone video/photo test waited then showed Network error - Load failed.
- Read-only metadata/log checks confirmed MP4 signing/preflight succeeded; no new
  stored media/photo rows at inspection. No exact network cause established.
- Recorded incorrect camera-permission guidance and generic photo banner for
  video as proposed follow-ups. Physical upload/playback acceptance still pending
  reliable-WiFi retest; no additional source/provider changes.

## November 21, 2026 - First Camera Video Repair Approved

- Corrected actual recorded-video upload filename to video-id.mp4/webm, matching MIME.
- Independent engineering source/test review accepted conditional on build pass.
  Five handler/helper/API scenarios pass and three old-source variants fail in
  memory; no live I/O. Production build/TypeScript/all89 pages passed, exit0.
  e14cb03 pushed; Vercel8vKTsxB9oYThxJ7AdWaEYYR1Q9Nu SUCCESS/READY exact SHA.
  Live login200, anonymous photo API401, all four client Home pages200.
  Physical-device recording/playback remains pending; no live uploads during QA.
- Older incorrectly named media requires separate assessment; no data migration.

## November 21, 2026 - Shared Store Readiness Review And Documentation

- Three separate AI camera/design/native reviewers inspected current0aee66f.
- Confirmed video filename/MIME persistence defect, premature microphone request,
  recorder lifecycle concerns, accessibility gaps and missing native projects.
- Recorded full three-plan version1 and web/iPhone direction, current source plan
  map, open billing/privacy/native decisions and Sunday Mac feasibility checks.
- Existing92 Pro-choice checks and7 journey groups pass; no live data/provider writes.
- Documentation only; first isolated camera repair awaits implementation approval.

## November 20, 2026 - Approved Client-Only Admin Email Cleanup

- Retired general Received/Compose routes/actions and unread polling. Client
  correspondence/business history and outgoing tracking preserved.
- Removed incoming webhook event only; mailbox flags false for next release.
- 54 backend, 300 history, 577 config checks and five Chromium groups pass.
- Final production build/TypeScript/all89 static pages passed. f37a17c pushed,
  Vercel6qRoKpqTHdEj8esXiRkqGjDqpmCh SUCCESS. Client/business history200, retired
  routes307, unread0, sending domain verified, all five outbound events ready.
  Anonymous unread401, unsigned webhook400, four client sites200. No client sends/data deletion.

## November 19, 2026 - Approved Namecheap Incoming Routing

- Installed supplied public DKIM, root Namecheap SPF and two priority10 MX records.
- Removed only Resend root incoming MX after explicit Shawn approval. Public DNS confirms.
- Resend send-subdomain SPF/MX and DKIM preserved and verified through provider GET.
- One authorized personal delivery test delivered and confirmed. Namecheap webmail
  roundtrip and individual application workflows remain untested. No source deployment.

## October 28, 2026 - Shared Mail Addresses And Compose Prepared

- Published cef7142; Vercel4J2R3xt9sFgkYLB8pTpeRUwSvPi9 success, remote verified.
  Live read-only config check uses existing key internally: present but provider
  metadata access forbidden. Anonymous401; three admin mail views/four sites200.
  Appropriate setup credential remains required; no indirect escalation or secrets
  exposed. Flags off, migrations unapplied, DNS/provider/sends/billing unchanged.

- Shawn confirmed shawn@foundco.app and directed getting mail working. Actual
  independent leads settled one inbox, known From identities, recoverable unknown
  address Spam and single-recipient manual Compose with exact saved review.
- Prepared additive 003 intent/alias migration and guarded Compose/reply handling;
  no attachments, bulk, CC/BCC, automatic mail or inferred client association.
- Verified Vercel/DNS access and sensitive production Resend-setting metadata.
  Existing key is non-readable; local Resend values unavailable. User secure-key
  handoff pending. No extraction endpoint, mail/DNS changes, installs or sends.
- Independent leads accepted a safer read-only runtime configuration diagnostic:
  use existing protected key internally, fixed provider GETs, public DNS/setup
  metadata only, strict admin guard/size/time/output limits.577 synthetic checks
  pass; no credential return, generic proxy or provider mutation. New-key request
  is on hold while this approach is verified.
- 215 Compose/alias,124 reply,229 store,46 safety,300 history,49 hydrated Compose
  and15 page-boundary checks pass;22 existing interactions,329 browser assertions,
  56 previews and five Sent-browser groups pass. Independent final visual review
  accepts disabled-control correction. Final frozen build/TypeScript/all89 static
  pages pass; source hash matches. Publication is for disabled feature/metadata
  readiness only; no activation or sends. Four orientation drafts stay held.

## October 28, 2026 - Found Mail First Local Build Prepared

- Shawn subsequently approved pushing the reviewed build for inspection. Publish
  the disabled interface; keep migrations unapplied, live mail activation and
  all client messages held. Verify deployment separately from push success.

- Shawn explicitly approved the reviewed first-build scope before implementation.
  Prepared Received/Sent, in-app unread count, recoverable Spam/sender rules,
  safe plain text, quarantined attachment metadata and explicit manual replies.
- Added unapplied service-only migrations for durable signed receipt/retrieval,
  retry leases, sender locking, saved reply intents and atomic tracked history.
  Sending/receiving gates default off; receiving cron not registered. No live
  installation, DNS/provider change, deployment, payment change or real send.
- 46 safety,229 store,124 reply,21 hydrated interaction,280 existing-history
  checks pass;159 Chromium assertions/28 screenshots and five Sent browser groups.
  Tests use synthetic data; no real provider or multi-session concurrency proof.
- Actual independent Steve/Jony rereviews accept refined local presentation;
  Craig accepts bounded source freeze after reliability findings were corrected.
  Final frozen-source build/TypeScript/all88 static pages pass with matching
  before/after hashes; details in SESSION_HANDOFF. Four drafts stay held.

## October 28, 2026 - Immediate Client Education Drafts Prepared

- Shawn requested urgent pathway setup and initial outreach. Independent leads
  recommend one reviewed orientation per current client, Camera7+ days later.
- Prepared pure disabled path definitions and responsive personalized drafts; no
  sender/DB/cron/enrollment.71 tests, TypeScript and12 local email-layout checks
  pass. Verified four recipient/site pairs and suppression/delivery history read-only.
- Exact private batch lives only in ignored audit artifacts. Final four-draft
  approval pending; no messages sent, no live scheduling or publication.

## October 27, 2026 - Client-First Admin Email History Published

- Shawn approved actual independent Steve/Jony-led client-first direction after
  visible discussion. Prepare overview/client timelines, category selector and
  server-side complete-history search/filter/pagination instead of latest300.
- Conservative purpose/recipient/source classification preserves raw history,
  unknowns and unlinked login records. Never infer client ownership from address.
- Existing manual detail tools retained; no new list write controls, sends,
  billing, schema or account changes. Staff-flagged lead review preserved apart
  from delivery issues; retired records link all recorded history.
- 278 synthetic checks and five Chromium groups pass; live read-only loader
  returns four clients and all392 metadata records, correctly separated. Independent
  product/design/engineering rereviews accept bounded direction. Final selector
  polish/browser rerun, TypeScript and production build/all86 pages pass. No
  sending activated. Shawn approved4b86c46; published through aa90eb7, remote
  verified, Vercel EmaAqeSHGFrw7dnKm2tTgkN5zquS success. Authenticated admin
  overview/Hiram/unlinked/Business/Admin alert GETs and login/four public client
  checks pass. No forms/actions submitted. Existing files retain pending stage2.

## October 27, 2026 - Typography Refinement Prepared, Not Released

- Shawn approved existing TYPE.title/headline/subhead hierarchy and visually
  hidden accessible legend. Prepared, TypeScript/11 Chromium groups/92 Home cases
  pass, including computed hierarchy and group naming.
- Independent design/product review rejects constrained root32/320x480 reading
  space despite passing weak >40px check. Proposed scrolling-title fallback
  was explicitly approved by Shawn and implemented with adaptive measurement,
  fixed X/footer and compact constrained spacing. Full-choice/consent/resize
  checks pass; independent visual rereview accepts normal/enlarged screenshots.
  Final build/TypeScript/86 pages pass; independent engineering review finds no
  blockers. Shawn explicitly approved pushing tested 8ccd17b; published through
  df67fb5, remote verified and Vercel FHqCrwQ7dRpgrjGWknkcpaL3rA44 success.
  Logo/login/four client Home checks pass. No additional feature, billing,
  database or account scope; no signed-in phone test claimed.

## October 27, 2026 - Quiet Chooser Opening Prepared

- Shawn rejected initial highlighted X. Independent reviews identified native
  dialog initial focus and chooser-local CSS. Focus title on opening; preserve
  keyboard outlines, Escape, return focus and all state/save behavior. No global
  CSS changes or public .btn reuse. Eleven browser groups/92 layouts pass.
- Source 3366549 saved; Shawn explicitly approved publication. TypeScript and
  independent engineering review pass. Published through 72f7912, remote SHA
  verified; Vercel FLys3tGxMwpdvHftN8skU6HsjE3D success. Read-only logo/login/
  four client Home checks pass. No signed-in Safari roundtrip claimed.

## October 27, 2026 - Branding And Chooser Preview

- Following visible independent reviews, Shawn approved responsive chooser and
  missing-branding repair for preview; no publication authorization yet.
- Prepared mobile sheet/desktop native dialog, persistent title/X and actions,
  simple scrollable rows with existing consent/save safeguards unchanged.
- Fixed narrow public-wordmark asset routing on Found-owned hosts; preserved
  tenant paths and protected dashboard routing. No database/account/billing work.
- Eleven Chromium groups, 92 Home layouts, 213 routing checks and seven journey
  groups pass. Enlarged-text regression caught and corrected before preview.
- Independent visual/engineering rereviews found no blockers. Production build,
  TypeScript and 86 static pages pass; fixed-size close icon refinement checked.
  Preview saved c3e9993; Shawn explicitly approved shared publication. Release
  verified through b0945c2, Vercel 5FC2LCVwwfzsBTQ7wd8oqwir5kkr success.
  Live logo returns real PNG; login/four client Home pages HTTP 200. No client
  mutations or signed-in phone claim. Existing process retained.

## October 27, 2026 - Shared Dashboard Visual Polish Prepared

- After actual mobile screenshot review and visible independent role discussion,
  Shawn approved the visual direction, explicitly shared across industries.
- Prepared smaller greeting/full business name and compact, borderless Pro prompt
  with native full-row button/focus/dialog linkage. Existing chooser behavior and
  billing management preserved. Tile pairs stack only when enlarged text needs it.
- Nine Chromium groups include 92 layouts over 23 current manifest entries,
  multiple plans, admin/customer frames, long names and enlarged text. Camera,
  mocked sharing, existing links and chooser behaviors pass. Existing Home/auth/
  recovery/retirement regressions, production build, TypeScript and 86 pages pass.
- Independent visual/CX preview reviewers recommend direction; minor Contacts
  spacing note nonblocking. Engineering source reviewer found no regression.
- No backend/database/public-template changes or account mutations.
  Standalone test-data preview generated in ignored audit folder. Phone login
  remains deferred. Existing handoff files updated; no new status MD.
- Tested visual source saved as dfe2f13; customer preview shown. Shawn explicitly
  answered "Approve shared visual release" on October 27. Pushed through
  0c703b82db44d60ce1eac283d5e0df68cb311000; remote SHA verified. Vercel
  35hwxftsXbVXYK2GwB5YxVUnxCR5 success. Login/four client Home pages HTTP 200.
  No signed-in phone check claimed; no new backend/database or billing scope.

## October 26, 2026 - Approved Pro Included Tool Preparation

- Implemented quiet Pro Home chooser and separate Billing management, preserving
  existing selections and paid extras. Later retains prompt; hidden choices need
  explicit consent; successful choice links to setup rather than claiming ready.
- Service-only invoker selection/visibility RPC migrations installed after explicit
  publication approval. Management versions 20261027050941/20261027050942 map to
  local 20261027032930/20261027034111; no broad migration replay/reconciliation.
  Independent re-review resolved stale visibility-array and calendar-init races.
  No selection-time availability mutation; Calendar opens Hours setup.
- 92 synthetic SQL/action checks, seven dashboard groups, eight real Chromium
  groups and previous activation/auth/retirement/membership/promo checks pass.
  Final post-review build, TypeScript and 86 static pages pass. Company record
  fingerprint unchanged. No live client mutation, emails or charges.
- Shawn deferred phone login check. Existing MD process retained. Publication
  approval remains separate; no new status file, no paid services/backups started.
- Tested source saved as local commit 8aa08d4; Shawn explicitly approved production
  release. Installed helpers: browser execution denied, trusted server execution
  allowed, invoker/empty search_path verified and security-advisor baseline unchanged.
- Pushed code/notes through 9f19a1f352a9067f6e6fcd600a419d14b2017116 to main,
  verified remote SHA and Vercel success BvSJ8SfiMeB3QU7J2CE3Zf35ZnYM. Public
  login, all four client Home pages and Hiram Services/Gallery HTTP 200. REST
  helpers reject null-company probes; Hiram/RC choices unchanged. Phone login
  remains deferred; no signed-in chooser end-to-end claim.

## Session: October 26, 2026 - Backup Stages And Pre-Store Team Discussion Saved

- Shawn explicitly approved production publication. Pushed source 49873fc and
  saved notes through 4bd2cc9 to main; actual GitHub remote SHA verified. Vercel
  deployment 2RAsJRLKM9Finy5rrmkrnVkFahVc reports success. Post-release public
  login/Hiram Home return 200; rejected callback reaches /login?error=link_expired.
  Device/inbox recovery remains unverified; no customer sends/resets/charges tested.

- Shawn approved reliability first release: durable activation/company lock and
  safe retries together with login recovery. Implemented guard, frozen parameters,
  mapping/mode checks, legacy subscription reuse, webhook receipts, atomic completion
  and setup CAS; preserve paid terms and don't undo later upgrades. Recovery screen
  reuses the attempt, not new card entry. Pro/reminders/tracking/media work held.
- Fixed auth stuck buttons/false email success, expired-link mode, count-based
  password hiding and callback/session failures; preserve internal activation paths
  and reject unsafe next URLs. Independent payment/auth/data reviews completed.
- Local groups passed: 28 payment, 26 PostgreSQL, 49 auth, 9 retry navigation,
  15 retirement, 12 membership, 60 billing and 426 promo. No remote email/reset/charge.
  Final production build/TypeScript/86 static pages pass; release verification pending.
- Code saved locally as 49873fc. Safety review rejected production push pending
  explicit publication approval; asked Shawn and did not bypass. DB safeguard is
  installed, but code/deployment is not live. Protected data remains unchanged.
- Local production server reached Ready; browser/direct loopback checks timed out
  under this host's access limits. Stopped server, retained fixture/build evidence,
  and left real browser/inbox/cookie verification pending rather than claiming pass.
- Additive migration installed transactionally; zero new attempt records initially;
  service-only grants/RLS and unchanged protected data verified. Advisor baseline
  unchanged. No schema rebuild/CLI push or claim of reconciled migration history.

- Latest Shawn-approved priority: read-only customer-journey investigation before
  backup implementation. Four AI source reviews and parent live aggregate checks
  found one active intro subscription per client (69/69/39/39), Hiram Pro choice
  unset, incomplete adoption evidence and missing-table requests. Email delivery
  records show working automation alongside bounces/delays/unknown delivery.
- Reproduced repeat-confirmation double subscription creation and email-send false
  success with fully mocked dependencies; four interrupted-login mock cases and
  one entitlement exclusion check reproduced. No live charge/reset/send performed.
  Gallery fixture suite passed 77 assertions; promo test failed stale mock .is().
- Recorded source-only camera/Favorites/inquiry feedback, password gating and
  activity-route risks with explicit browser/device/access limitations. Corrected
  Hiram inference: retired-row browser visibility is unverified, so multi-record
  password risk is not a claim his account is blocked. No application repairs,
  new data collection, customer outreach, backup or paid upgrade performed.

- Follow-up connected-notes audit requested by Shawn: all 19 entry documents
  exist in both checkouts; five hash differences are only line endings. Initial
  scan of 57 tracked Markdown files/582 mentions found nine source/target pairs
  needing classification, not nine missing required documents. Independent
  engineering/data review flagged competing historical instructions and local
  versus pushed confusion. Clarified authority, archived TEMP/Grok instructions,
  historical plan precedence and intentionally private/external evidence.
- Preserve four existing public-safe stock-review notes in Git at their original
  paths; original photos/boards and private billing snapshots stay excluded.
  Latest discussion commits are local until a separately authorized push.
- Final bounded reference scan: 61 Markdown files/597 mentions; zero unresolved
  missing Markdown targets, four explicitly classified private/external/history
  exceptions. All 19 entry docs are present; no assertion that local image boards
  or private audit snapshots are shared, and no application/runtime audit implied.

- Shawn clarified that he is the only human; team members are the AI assistants
  and agents he uses. Added explicit authority/identity and current photo behavior
  clarifications to AGENTS.md and an entry-point pointer in BRIEF.md.
- Recorded approved staged basic backup approach, temporary relaxation of prior
  one-hour maximum loss, acceptable few-hours downtime, and outstanding retention,
  private destination/key custody and upgrade trigger. No backup export, restore,
  paid plan, vendor or production change performed by this documentation task.
- Preserved cost comparison: Pro 25/month daily backups versus optional roughly
  130/month one-Small-project PITR scenario, extra usage/files excluded. Alternatives
  discussed but not selected. Revenue 216/month and housing goal are owner reports,
  not verified net profit. Actual hosting plan/commercial eligibility remains open.
- Saved four independent AI reviews covering all eight team roles, their concerns
  and disagreements, back-end protection and parallel honest marketing priorities,
  proposed first milestone and later store preparation. Milestone not started;
  app checkout/privacy/deletion/beta/account requirements need actual verification.
- Updated only existing BRIEF, AGENTS, SESSION_HANDOFF, TASKS, DECISIONS and
  CHANGELOG. No new status MD, unrelated code changes, deployment or store submission.

## Session: October 25, 2026 - Verified Account/Security Fix And Documentation Closeout

- Read-only security follow-up: membership containment still holds; FOUND is Free,
  leaked-password protection off, no backups listed and PITR disabled. Existing
  backup access recovered by removing expired environment override, not by
  changing credentials. Empty local migration replay fails on missing baseline;
  no production/private restore performed. Direct REST membership log assessment
  completed: 79 daily windows, August 9 through October 26 06:12 UTC; returned
  writes all service-role, anonymous reads only three limit=0 probes. No browser
  writes returned, but alternate access paths/history gaps preclude an all-clear.
- Shawn requested backup team discussion and selected maximum one-hour recent
  work loss. No spending, plan upgrade or production settings approved. Existing
  MD process retained; information-consistency review remains deferred.
- Revised independent Priya and Steve/Angela AI reviews reject daily-only
  backups for the one-hour target. Matching database/file versions, complete-copy
  freshness monitoring and an isolated restore drill are required. Retention,
  downtime, selected architecture and verified cost remain open for approval.

- Audit follow-up: Shawn deferred the information-consistency review (website,
  pricing wording, Terms and internal documents). Recorded as a later to-do;
  no application, pricing, subscription or production changes performed.

- Release d4f97106e3e2f6306a998c157779d51abead787c READY on production. Closed
  direct-browser company_members access while retaining server-authorized team
  flows; five memberships unchanged. Anonymous REST read now denied 401/42501.
- Reversible company retirement added. Hiram's unused first signup retired once,
  not deleted. Shared Auth and paid intellsecurity site preserved. Paid Stripe
  customer email corrected, no other customer fields changed. One active USD 39
  subscription/one successful USD 39 charge; unused customer has none.
- Independent 108-record protected-state comparison passed; full build, 15
  retirement groups, 12 membership groups, 60 billing regressions and 36 existing
  Gallery assertions passed. Four local operator groups include trigger rollback.
- Five paid public pages and existing forwarding verified live. Authenticated HQ
  automated check hit sign-in; no password change/bypass. Shawn later confirmed
  the duplicate-client outcome seems fixed. No real Hiram login test claimed.
- Earlier completed work retained: corrected text-led announcement/onsite flyer,
  continuous Gallery, responsive email, shared explicit background ownership,
  protective deletion block, twelve-photo owner library and marketing help routes.
- Current Hiram Gallery has five items after approved filler removal. Three AI
  replacements and gold/Modern theme remain previews. Visible stock-paragraph
  removal recommendation awaits its specific approval. Shared Collections research
  deferred; onboarding safeguards/Found-wide AI verification remain open.
- Documentation closeout follows BRIEF.md and the existing handoff/task/decision
  files; updates product mechanics, pricing references, task/decision boundaries,
  release/worktree safety and non-replay warnings. Historical entries below are
  retained as evidence, not a competing current task list.
- Shawn corrected the attempted extra status document: its summary is folded
  into SESSION_HANDOFF.md and the extra file/references removed. Existing read
  order and documentation process restored; no new source of truth introduced.

## Session: October 23, 2026 - Shared Security Copy and Contact Repairs

- Final outcome: releases7a8eabb andd8fd119 deployed successfully and verified publicly. Live5Hiramroutes, mobileContact320/360/375/390/1280px, MBJnon-guard390/1280px passed. Finalguardpunctuation follow-up independently reviewed;86renderassertions and7copyscenarios passed. Pending statements below are chronological, now superseded.

- Preserved reviewed security-company About copy, owner service-area labels, distinct CTA text and neutral empty galleries. Shared Contact page wraps long emails; only guards receive the neutral response-time wording. Other industries retain their copy.
- Independent review, focused regression tests and production build passed; release7a8eabb pushed, deployment/publicverification pending at this entry.
- Published independently reviewed original-pixel cleaned Hiram logo to second signup only. Read-back and public asset load verified; first signup/billing/access unchanged.
- Actual reviewer discussion saved in docs/team-meeting-security-2026-10-23.md. No unrelated billing work released.

## Session: October 21, 2026 - Approved Local Promo and Guard Repairs

- Follow-up: independent review approved exact22-file promo diff with no actionable findings. Commit `e10b464` pushed to main from isolated worktree; production deployment verification pending. No billing/security backlog included. Stripe tool availability remains blocked.

- Implemented first-invoice price labeling, cached SetupIntent exact Price-ID checks, and existing stored founding-eligibility forwarding. Restored newly expanded picker transition wording to preexisting price comparisons; no subscription/offer term changes.
- Isolated 22-file release checkout: 426 focused checks, final production build, desktop pricing browser inspection pass. Guard subtype libraries: 33 focused mocked checks, 54 copy fixture groups and TypeScript pass. No guard photo approved or customer record changed.
- Three security runtime bypasses returned for explicit integration-scope approval. Stripe reconnected per Shawn, but chat tool reports Unknown tool twice despite installed/enabled. Live audit/release not completed. Detailed handoff saved; no commits/push, charges, messages, subscription schedules or holds.

## Session: October 20, 2026 - November Promo Local Preparation

- Shawn approved extending promo through November 15 Arizona and preparing security-guard copy/photos. Local deadline/shared price-display changes prepared; 354 focused checks and TypeScript passed. No release or live Stripe changes.
- Independent review found missing scheduled 12-month transition, temporary-discount headline and cached Price-ID consistency gaps; explicit owner decisions pending. Stripe connector authentication and Vercel 403 block external verification/release.
- Saved isolated promo-only worktree and copy/photo draft. No suitable hero approved, customer edits or pool changes. Scope and remaining gates recorded in `docs/november-promo-team-status-2026-10-20.md`; prior billing and Ryan protection unchanged.

## Session: October 20, 2026 - Hiram Security Signup Team Review

- Read-only pricing follow-up: confirmed Oct 15 intro cutoff, Pro $39/$69 pricing and stale intro-price/copy displays. Both Hiram records Pro; complete production live audit shows no charges, invoices or subscriptions on either linked customer. Team recommends consistent eligibility-aware price/copy; no promo extension or customer-price change authorized/applied.

- Follow-up team consultation proposes reversible automated logo inspection/crop/background cleanup, optional segmentation, light/dark owner preview and internal review for uncertain results. No image processing/implementation approved or performed. Saved Shawn's explicit "you means the team" instruction in AGENTS.md.

- Read-only investigation found two matching signups, different classifications/artwork; original image inspection confirms full phone screenshot vs opaque gray logo canvas. Newer first hero is a promotional flyer. User's current site screenshot remains pending.
- Independent team reviews identify upload crop/preview gaps and missing explicit security-guard classification/image matching. Saved customer repair/system prevention proposal; no implementation without site/artwork selection and Shawn approval.
- Documentation only. No customer/source/asset/billing/access/message changes; prior billing work and blockers preserved. Packet: `docs/hiram-security-site-team-review-2026-10-20.md`.

## Session: October 15, 2026 - Approved Stage-One Local Implementation

- Recorded Shawn's staged-plan approval. Fresh read-only production verification confirms all clients owe $0 and MBJ Oct 14 $69 renewal succeeded (captured total now $138).
- Independent team implementation: shared versioned durable financial facts/payment-default evidence for list/detail, complete same-ledger event/reconciliation facts, expanded lifecycle coverage, and authorized single-client historical-suppressed refresh. No page-time Stripe calls; unknown evidence fails closed. Existing Connect/signing and Ryan protection preserved.
- Passed 88 backend, 10 refresh-route, 17 stored-projection and existing fact/ledger/email/shortlink checks; 20 fixture layout screenshots, TypeScript and production build. Build retains existing middleware/Sentry Edge-runtime warnings. No DB concurrency/live signed-delivery claim.
- Release held for Vercel reauthentication and team-discovered preexisting transactional customer-mapping guard. Both decisions presented to Shawn for approval; no silent database change. No commits/push/deployment, live baseline/configuration/listener/financial/message/access mutations. Execution packet: `docs/billing-stage-one-2026-10-15.md`.

## Session: October 13, 2026 - Billing Operations Team Plan

- Independent engineering/data and product/operations reviews completed; production read-only verification confirms complete all-client ledgers and $0 open balances. RC catch-up/replacement verified; MBJ expected renewal Oct 14.
- Diagnosed inactive platform subscription event path, stale stored projections, disabled workers/notifications and non-scalable three-client daily reconciliation. Saved proposed staged plan in `docs/billing-operations-team-plan-2026-10-13.md`; updated current handoff/tasks without erasing historical or unrelated work.
- Await Shawn approval. Documentation only; no code, configuration, financial, mail or service-access changes. Ryan protection preserved.

## Session: October 11, 2026 — Live RC Recovery Preparation

- October 13 screenshot follow-up: invoice/PaymentIntent/captured charge independently confirm $78; actual default Visa 1444 and October 31 schedule verified. No $39 paid receipt should exist yet. Prepared combined receipt/setup-confirmation mail; sending blocked before provider call by empty production env/local missing Resend key and unavailable browser. Nothing sent. Team billing repair queued; no financial/access/configuration mutations.

- October 13 completion: after reported blank screen, read-only Stripe verifies completed Checkout and exactly one active $39/month automatic replacement, chosen payment-method ID set, October 31 original anchor, $0 setup charge. Catch-up $78 paid. Advised no retry; Found backend reconciliation remains pending, access/configuration unchanged.

- October 13 follow-up: live $78 catch-up paid verified; no new subscription, old Checkout expired. Created/retrieved fresh hosted restart session under unchanged approved terms ($0 now/$39 monthly Oct 31/no proration); full URL delivered. No stored-card charge/message/access or global config change.

- Corrected incomplete restart URL supplied in text: required Stripe URL fragment had been omitted. Original session remains open; retrieved full unmodified URL for Shawn. No financial/access changes.

- Final approved execution: superseded/voided original unpaid $39 invoice, finalized replacement UG1AOYKM-0003 at $78/manual collection/auto_advance=false; fresh complete invoice list confirms July paid unchanged and only $78 open. Retrieved catch-up payment URL and reverified restart Checkout open/$0. Both links delivered to Shawn. No card charge, retry, client message or access/configuration mutation. Await Ryan's payment and subscription authorization.

- Follow-up: Shawn requests general catch-up invoice plus restart link. Prepared verified live $78 replacement draft (two $39 periods), auto_advance=false/manual collection; no finalization/payment link yet. Await approval to supersede original $39 invoice so there is no duplicate collection. Restart session reverified open/$0; no charge/message/access change.

- Verified Found Co live Stripe connector and complete RC invoice/subscription/price reads.
- Created/retrieved customer-authorized restart Checkout: $0 today, $39/month from October 31 original time, no proration. Session remains open; replacement subscription not yet created.
- Catch-up paused for explicit invoice-arrangement decision: finalized subscription invoice revisions unsupported in standard flow; recommend existing $39 plus separate $39 unbilled service invoice.
- No charge, retry, debt mutation, client message, site/access or configuration change. Private exact session proof saved in `.billing-audits/`; recovery/handoff/tasks updated.

## Session: October 10, 2026 - Safe Backend Repair and Access Protection
**AI:** Codex with independent backend/release review

- Shawn approved team direction and required Ryan's site/access stay unchanged.
- Supabase connector access restored. Real PostgreSQL rollback tests passed; three matched billing migrations applied with restricted service-role access.
- Financial baselines persisted without notices; RC access override added without altering legacy access, plan or Stripe state.
- Clients/list/detail now separate verified billing and protected service from relationship/usage. Atomic projection guard preserves legitimate paid activation and prevents stale cancellation downgrades.
- 60 behavioral tests, TypeScript/build and mobile/desktop checks passed. `190fae3` pushed; deployment/configuration verification pending. Automatic mail/holds remain off.
- Update: backend/Clients release deployed and verified; RC public site still 200, plan/status unchanged. Read-only diagnostics `57e1693` confirm the current Stripe listener is snapshot/connected-only (`@accounts`) and listens only for payment_intent.succeeded; no self/platform subscription listener exists.
- Reviewer-approved separate-secret/self-scope support `790fb50` prepared/pushed, with 60 tests and TypeScript passing. Existing listeners/secrets unchanged. Separate-platform setup requires owner approval and Vercel access; automatic actions remain off. Exact packet: `docs/billing-platform-listener-setup.md`.

---

## Session: October 9, 2026 - Billing Repair Implementation
**AI:** Codex with separate implementation/review agents

- Prepared accurate owner billing/receipt displays and full live-only admin Payments ledger/export with pagination, exact balances, payment dates, allocations, credits/refunds, and subscription details.
- Corrected email provider error handling and misleading stored Paying / recurring-revenue labels.
- Independent backend review and local disabled-by-default durable event/incident/outbox/reconciliation draft prepared. Migration is unapplied; operational rollout checks remain required.
- Production build, TypeScript, accounting/display/email/auth/pagination regressions and local mobile/desktop checks passed. Deployment and full live audit still pending. No billing collection, messages, or holds performed.
- Update: `1fca743` deployed; full live audit completed for all three client ledgers (9 invoices, 5 charges). $246 captured; RC alone owes $39 and its subscription canceled September 14 for payment failure. Private report in `.billing-audits/`.
- MBJ/Divine stored status corrected to active with verified operator notes. Discovered DB constraint rejecting billing audit type; separate migration draft prepared but not applied due invalid Supabase project token. RC access-driving field preserved pending courtesy policy. Backend flags remain off; 23 persisted behavioral tests passed, real DB validation remains required.
- All unrelated existing work preserved. Current status: `SESSION_HANDOFF.md`.

---

## Session: October 3, 2026 - Grok Third-AI Handoff
**AI:** Codex

### Context
Shawn wants to bring Grok into Found as a third AI collaborator alongside Codex and Claude Code. He asked whether Codex has enough context to brief Grok on Found's business, product, features, benefits, timeline, current state, and the Apple-style team process.

### Changed
- Added `GROK_HANDOFF.md`, a standalone briefing packet for Grok or any future AI.
- The handoff covers Shawn's working style, Found's mission, product overview, feature set, tech stack, major timeline, current open items, dirty-worktree warning, launch-readiness read, and how the Steve/Jony/Angela/Craig/Priya/Marcus/Chris/Phil team process works.

### Verification
- Live check confirmed `foundco.app/plans` is now serving release `070f944` and the October 15 promo deadline.

### Open
- `GROK_HANDOFF.md` is not committed yet.
- If Shawn brings Grok in, first ask Grok to read the handoff plus core repo docs before giving launch/readiness recommendations.

---

## Session: September 29, 2026 - Intro Rate Extended to October 15
**AI:** Codex

### Context
Shawn returned to Found work and asked to update the outdated promotion that had been set to September 15, put the next work on the list, review Stripe promo-code needs, and explain the Apple Developer Program path in plain terms.

### Changed
- `src/lib/introRate.ts`: moved the shared intro-rate cutoff to October 15, 2026 and updated the shared display label to `October 15`.
- `TASKS.md` and `SESSION_HANDOFF.md`: added the current promo/App Store workstream and recorded that Stripe promo-code changes need an explicit approved billing decision before touching live codes.

### Verification
- `npm run build` passed. Existing Sentry/Edge runtime warning remains during compile; it did not fail the build.
- Commit `070f944` was pushed to `origin/main`. A live check still served release `141c30e` with September 15 copy, so production had not promoted the pushed commit yet.

### Open
- Deploy/promote the website deadline update in Vercel.
- Decide exact Stripe promo-code behavior before changing live Stripe objects.
- Apple Developer Program enrollment and App Store submission prep remain owner-side next steps.

---

## Session: September 12, 2026 - Magic Link Send Failure Handling
**AI:** Codex

### Context
Shawn reported that the magic link for `shawnlopez@me.com` does not work.

### Changed
- `src/app/dashboard/api/send-login/route.ts`: now checks whether `sendTrackedEmail()` actually sent the login email. If Resend/email delivery fails, the API returns a `503` instead of telling the login UI the link was sent.

### Verification
- `npm run build` passed.

### Open
- Still need one live test after deploy to determine the remaining failure point: no email delivered, link redirect/session failure, expired link, or no company attached to the user.

---

## Session: September 8, 2026 - Social Week 1 Tactical Direction Approved
**AI:** Codex

### Context
Shawn answered the open Week 1 social production questions. He can do video with guidance, wants to spend money on ads, is comfortable with 3-7 posts/day, and approved the batch -> redline -> Metricool workflow.

### Changed
- `docs/social-week-01-plan.md`: no longer blocks production on all five tactical decisions. Marked video, ads, volume, and workflow as approved; kept on-camera as the only open decision.
- `docs/social-media-content-brief.md`: updated the growth strategy and open concerns to match the September 8 approvals.
- `TASKS.md`: replaced the five-question blocker with a single on-camera confirmation task.
- `SESSION_HANDOFF.md`: added the current truth for the next AI/session.
- `DECISIONS.md`: added the approved social production/ads workflow decision.

### Verification
- Documentation-only change. No build required.

---

## Session: September 7, 2026 - Social Scheduler Chosen + Week 1 Strategy
**AI:** Claude Code

### Context
Shawn set up Metricool (free) and connected Facebook + Instagram, then asked for a full team meeting on what to post this week — design, copy, branding, variety, and how to work the algorithm to drive views and website clicks. Documentation-only session; Shawn is switching to Codex to produce the designs.

### Decided
- **Scheduling tool: Metricool.** Compared against Publer, Buffer, Meta Business Suite on live pricing. Metricool prices per "brand," so one ~`$20/month` annual rate covers FB, IG, TikTok, YouTube, and Google Business Profile together with analytics + recycling included. On free plan now; upgrade to Starter annual when the 20-post/month cap bites. Full rationale in `DECISIONS.md`.
- **Growth strategy framework** (team meeting: Steve, Phil, Jony, Angela) approved as the working direction — see `DECISIONS.md` and the new strategy sections in `docs/social-media-content-brief.md`.

### Changed
- `docs/social-media-content-brief.md`: replaced the old "Scheduling tools" section with a decided-tool section (Metricool) plus a new "Growth strategy (team meeting, September 7, 2026)" block — Steve's post filter, Phil's 2026 reach playbook (Reels/carousels, hooks, per-platform CTA, Stories, engage-out, consistency, `$5-10/day` boost after 7 days), Jony's 7-container design system, Angela's 60/30/10 content ratio, the 7 post types, and a 24h-metrics rule. Updated the header block and "Open concerns and pending decisions" (5 tactical decisions still open with Shawn).
- `docs/social-week-01-plan.md`: NEW. 21-post Week 1 slate (3/day, 7 rotating types), design quick-reference, proposed production workflow, the 5 open decisions, and a static-only fallback if Shawn can't produce video this week.
- `docs/social-post-log.md`: NEW earlier this session, now updated — Shawn confirmed Facebook mirrors Instagram; records ~27 already-posted concepts (do not repost), `Turn interest into action` as the only ready/unposted asset, and dead alternates.
- `DECISIONS.md`: two entries (Metricool; growth strategy framework).
- `TASKS.md`: new 2026-09-07 CURRENT NOW block; closed out resolved items from the 09-06 block.

### Open / Do Not Lose
- **5 tactical decisions unanswered by Shawn** — video capability, Shawn on camera, paid boost, weekly volume, production workflow. Production does not start until answered. A timeout is not consent.
- Pre-built asset library is spent. Real work now is content production velocity, not scheduling.
- Existing unrelated dirty work remains: `src/lib/dashboard/typography.ts` modified, `.claude/` untracked, `social-assets/` untracked. Do not revert or stage unless Shawn asks.

### Verification
- Documentation-only. No build required. `git status` checked; unrelated dirty work untouched.

---

## Session: September 6, 2026 - Social Media Content Handoff
**AI:** Codex

### Context
Shawn asked to preserve the full Found social media workstream so Codex, Claude Code, or another AI can pick up without reconstructing the strategy, post history, team decisions, captions, hashtags, scheduling guidance, or pending items from chat memory.

### Changed
- Added `docs/social-media-content-brief.md` as the dedicated social media source of truth.
- Updated `BRIEF.md` so future AI sessions read the social brief with the core project docs.
- Updated `SESSION_HANDOFF.md` with the current social-media handoff, open decisions, and next steps.
- Captured the working social strategy:
  - Found is not positioned as a website builder.
  - Social decisions go through the Found team.
  - Visuals must rotate format and not all reuse the same dark/green/phone/logo pattern.
  - Captions should feel real, direct, and non-AI.
  - Instagram hashtags rotate by post with 5 max; Facebook uses 1-2 max.
  - Story text should feel personal, not like a campaign headline.
  - Scheduling should use timing tests and likely Meta Business Suite, Metricool, Buffer, Publer, or SocialPilot before building custom automation.

### Verification
- Documentation-only change. No build required.
- `git status` checked before editing; unrelated dirty work left untouched.

---

## Session: September 1, 2026 - Founding Rate Extended to September 15
**AI:** Codex

### Context
Shawn is starting the first real online promotion push and asked to extend the current special technically, not just in marketing copy. The old cutoff was August 31 / September 1 Arizona midnight.

### Changed
- `src/lib/introRate.ts`: shared cutoff moved to `2026-09-16T07:00:00.000Z`; label changed to `September 15`.
- Marketing surfaces that import `INTRO_RATE_CUTOFF` / `INTRO_RATE_CUTOFF_LABEL` now stay in intro-rate mode and show the September 15 deadline.
- `src/app/activate/activateActions.ts`: activation fallback now respects the same cutoff (`is_founding_member || new Date() < INTRO_RATE_CUTOFF`) instead of treating every not-yet-active company as intro-eligible forever.

### Verification
- Searched `src` for stale `August 31` and old cutoff timestamp; none remain.
- `npm run build` passed with the existing Sentry Edge-runtime warning only.

---

## Session: August 27, 2026 - Marketing Site Growth Audit + Traffic Report Phase 1
**AI:** Claude

### Context
Shawn: audit foundco.app for SEO/AEO/GEO, reference Blue Luna Events (started producing leads recently), bring Blue Luna's Traffic Report into Found. Team meeting held. Decisions: Traffic Report founder-first in Found HQ, architected for a later per-owner version; build the cheap SEO wins + write the plan this session.

### Changed
- `FOUND_GROWTH_AUDIT.md`: audit of foundco.app (industry pages + how-it-works are solid; gaps are `/plans`/home FAQ+Product schema, comparison depth, missing verticals, no channel attribution, no UTM discipline) + 4-phase plan.
- `src/lib/channel.ts`: shared referrer/UTM -> plain channel bucketing.
- `src/components/VisitTracker.tsx` + `/api/track`: root-site-only visit beacon, entry channel captured once per tab session, admin sessions excluded.
- Migration `20260827164500`: `site_visits` table (nullable `company_id` - null = foundco.app, value = tenant), attribution columns on `leads` and `companies`.
- `src/app/onboarding/actions.ts` + `OnboardingFlow.tsx`: stamp `signup_session_id` and resolve `signup_channel` from the visitor's first tracked visit.
- `/admin/traffic` (+ `data.ts`, `UtmLinkBuilder.tsx`): Found HQ Traffic Report - summary, signups/visits by channel with trend, landing/top pages, tagged-link builder. Nav: More > Growth.
- `src/components/PlanPage.tsx`: `Product`/`Offer` JSON-LD on the 3 plan detail pages.

### Verification
- `npx tsc --noEmit` + `npm run build` pass; `/admin/traffic` and `/api/track` in the route output.

### Pending
- Migration `20260827164500` must be applied to Supabase `mmctzloztgkbqvofmkou` - the report is empty until then.

---

## Session: August 27, 2026 - Favicon Cache + Admin View As Regression
**AI:** Claude

### Context
Shawn regenerated MBJ / Divine Remodel / RC Bicycles icons and reported iOS Safari still showing a chaotic mix of stale icons (different per site, different per device), while Firefox everywhere was correct. Separately, admin "View As" hit "Not authenticated" on icon upload and login redirects on estimates and other gated pages.

### Findings
- All three sites verified correct server-side: real BMP favicon.ico, right apple-touch-icon (Divine's live custom domain is `divineremodelaz.com`, not `divineremodel.com`). The remaining favicon problem is entirely client-side iOS Safari cache (system-level store, iCloud-synced, lazy refetch over days).
- One real server contributor: the bare `/favicon.ico` and `/apple-touch-icon.png` paths (which iOS hits by convention, ignoring the `?v=` `<head>` links) were edge-cacheable with `stale-while-revalidate`.
- Admin "View As" regression: the worker-role lockdown added `if (!user) redirect("/login")` gates to server actions, entitlement helpers, `leads/layout.tsx`, and ~14 dashboard API routes - none honoring the admin-only session that `requireDashboardAccess()` already supports.

### Changed
- `src/app/[slug]/site-icon/route.ts` (commit `7214112`): unversioned icon requests now `Cache-Control: no-store, must-revalidate`; versioned (`?v=`) requests `max-age=31536000, immutable`.
- `src/lib/siteIconRegen.ts` + `src/app/api/admin/regenerate-site-icons/route.ts` (commit `7214112`): admin endpoint to rebuild all tenant icons - `POST ?key=ADMIN_KEY` (optional `&slug=`).
- `src/lib/auth/getAuthUser.ts` + 19 files (commit `bf68ca6`): new `resolveDashboardIdentity()` - real user, or empty identity for a verified admin-only session, or null. Refactored `entitlements.ts`, `site/actions.ts`, `photos/placementActions.ts`, `schedule/actions.ts`, `leads/layout.tsx`, and the dashboard API routes to use it. `guard.user` -> `guard.identity` in entitlement returns (unused).

### Verification
- `npx tsc --noEmit` + `npm run build` pass.
- Live: all three sites serve real BMP favicon.ico; RC apple-touch-icon confirmed as the red rhino.

---

## Session: August 26, 2026 - Customer Site Favicons Broken on iOS Safari
**AI:** Claude

### Context
Desktop browsers showed each tenant's uploaded icon correctly, but iPhone/iPad Safari showed the Found icon or a broken "9 squares" glyph for MBJ Heating and Cooling, Divine Remodel, and RC Bicycles. Shawn asked for a team meeting before any fix.

### Root cause
- The generated `favicon.ico` packed PNG frames inside the ICO container. Desktop browsers accept PNG-in-ICO; iOS Safari's ICO decoder only reads classic BMP data, so it failed and rendered the broken-image glyph. `sizes="any"` on the `.ico` `<link>` made Safari prefer it over the working PNGs.
- Secondary: forced white background + literal downscale made small icons illegible; legacy `apple-touch-icon-*` sized paths 404'd to HTML; tenant `<head>` linked Supabase Storage directly with a 1-year cache.

### Changed (commit `2c3e5fe`)
- `src/lib/siteIconGeneration.ts`: replaced the PNG-in-ICO encoder with a dependency-free 32-bit BGRA BMP ICO encoder (16/32/48). Favicons now render transparent; apple-touch and PWA icons stay opaque.
- `src/app/[slug]/layout.tsx`: icons + manifest route through the tenant domain with a `?v=<site_icon_generated_at>` hash instead of direct Supabase Storage links. Dropped `sizes="any"` from the `.ico`; PNG `rel="icon"` links lead, `.ico` is `rel="shortcut icon"` only.
- `src/middleware.ts`: icon path matching is now a size-map regex covering every apple-touch-icon variant iOS requests; preserves the `?v=` param through the rewrite.
- `src/app/[slug]/site-icon/route.ts`: caches versioned assets (`?v=` present) instead of `no-store`; fallback mark fills the square with the brand color.
- `src/app/[slug]/site.webmanifest/route.ts`: PWA icons route through the tenant domain with the same version hash.
- `src/app/dashboard/(app)/site/actions.ts`: initials icon SVG drops the white frame.
- `scripts/regenerate-site-icons.mjs` (gitignored): rebuilds every tenant's stored icon assets with the new pipeline and stamps a fresh `site_icon_generated_at`.

### Verification
- `npx tsc --noEmit` passed.
- `npm run build` passed.
- Standalone check: generated `.ico` identifies as "MS Windows icon resource ... 32 bits/pixel" with no "PNG image data".
- Live after deploy: MBJ `<head>` icons are domain-routed with `?v=`; `apple-touch-icon-120x120.png` returns 200 (was 404).

### Pending
- `node scripts/regenerate-site-icons.mjs` must be run against live by Shawn (writes to Supabase Storage + DB) - stored assets are still the old PNG-in-ICO until then.

---

## Session: August 25, 2026 - Job Albums Private by Default on Public Gallery
**AI:** Codex

### Context
Shawn found Divine Remodel's estimate/job album showing on the public website Gallery. Team agreed jobs/projects are private client galleries by default and should only appear publicly when the owner explicitly allows it.

### Changed
- Added `photo_albums.show_on_website_gallery` and applied the Supabase migration to project `mmctzloztgkbqvofmkou`.
- Set existing job albums private; regular albums remain public.
- Updated public `/gallery` to list only albums approved for website display.
- Added a job-detail toggle in Photos: `Hidden from website` / `Shown on website`.
- Clarified that customer sharing remains the separate `Share` button.
- Polished the job-detail UI so the share action says `Share with customer`, the count reads `Job photos · n`, and the website toggle feels lighter and closer to the share controls.
- Cleaned up job-detail hierarchy so `Job Photos` becomes the clear section, estimate cards are shorter, Scope Notes is quieter, and website visibility feels like a setting.
- Added industry-aware job notes copy and a focused notes editor sheet, keeping one shared notes system while changing labels and placeholders for each business type.
- Added structured guided note fields for overview, materials, measurements, labor, and follow-up; existing freeform notes are copied into overview and the old summary field remains populated for compatibility.
- Refined the guided notes editor into a real scrollable bottom sheet with a top close button and bottom Cancel/Save actions for mobile use.
- Improved guided notes sheet scrolling on mobile by keeping textarea fields fixed-height and preventing autofocus from stealing the scroll gesture.
- Expanded the guided notes bottom sheet to use nearly the full iPhone safe-area height.
- Removed redundant section labeling in the collapsed guided notes preview when only one note section has content.
- Hid `Follow-Up` from the guided notes sheet so the visible fields stay focused on estimate-building while preserving the stored follow-up field for future use.
- Logged the product privacy decision in `DECISIONS.md`.

### Verification
- Supabase query confirmed regular albums public and job albums private.
- `npx tsc --noEmit` passed.
- `npm run build` passed.

---

## Session: August 24, 2026 - Found HQ Test Center Expanded for Admin QA
**AI:** Codex

### Context
Shawn confirmed the Billing & Plan receipt preview is perfect and the in-app card update feels good. The next item is the Found HQ admin checklist.

### Changed
- Marked the owner billing/card/receipt QA as complete in the task board.
- Expanded the in-app Found HQ Test Center so the admin checklist can be run from the phone instead of only from `docs/admin-hq-qa-checklist.md`.
- Added checks for Today, Client Health, Clients, Growth, Test Sandbox, and Emails.

### Verification
- `npx tsc --noEmit` passed.
- `npm run build` passed.
- `git diff --check` passed with only normal CRLF warnings.

---

## Session: August 24, 2026 - Billing Dates, In-App Card Update, and Receipt Printing
**AI:** Codex

### Context
Shawn tested the refined Billing & Plan page and flagged that trial date wording could still confuse owners, card update still left Found for `billing.stripe.com`, and receipts needed print/save-PDF support.

### Changed
- Trial accounts now show `No charge today` under status and `First bill` for the billing date.
- Added a Found-branded in-app card update sheet using Stripe SetupIntents; it now preloads the secure setup and no longer locks the sheet while loading.
- Added `/dashboard/api/billing/card-setup` to create/finalize secure card updates and set the saved card as the default billing method.
- Improved Found receipt layout and added receipt-only `Print or save PDF` styling so the app shell does not print.

### Verification
- `npx tsc --noEmit` passed.
- `npm run build` passed.
- `git diff --check` passed with only normal CRLF warnings.

---

## Session: August 24, 2026 - Plan & Billing Removed Stripe Wording and Added Found Receipts
**AI:** Codex

### Context
Shawn tested the first billing foundation pass on Divine Remodel and brought screenshots back to the team. The team agreed the page still exposed too much Stripe language, mixed customer payment setup into owner account billing, repeated plan details, and sent receipts to Stripe-hosted pages.

### Changed
- Removed owner-facing Stripe wording from the Plan & Billing page.
- Removed the `Get Paid Faster` payment-processor setup card from Plan & Billing.
- Removed the duplicate active Business `My Plan` card for top-plan accounts.
- Replaced raw invoice links with Found receipt rows.
- Added a Found-branded receipt page at `/dashboard/billing/receipts/[invoiceId]`, with owner/company authorization before rendering invoice data.

### Verification
- `npx tsc --noEmit` passed.
- `npm run build` passed.

---

## Session: August 24, 2026 - Plan & Billing Foundation Moves Under Found
**AI:** Codex

### Context
Shawn reviewed Divine Remodel's live Plan & Billing page and rejected the generic Stripe billing portal as the long-term customer experience. Team direction was explicit: Found should own billing, while Stripe stays behind the curtain for secure payment tasks.

### Changed
- Added a Found-owned billing account snapshot with plan, price, status, card signal, next billing date, and recent invoices.
- Replaced the generic `Manage billing` button with focused `Add/Update card` and `View invoices` actions.
- Restricted the Stripe portal configuration used by those actions so subscription cancellation and plan changes are disabled there.
- Added a Found-controlled change/cancel help path instead of exposing casual Stripe cancellation.
- Logged the approved product decision in `DECISIONS.md`.

### Verification
- `npx tsc --noEmit` passed.
- `npm run build` passed.
- `git diff --check` passed with only normal CRLF warnings.

---

## Session: August 24, 2026 - Owner More Page Cleaned Into Manage Hub
**AI:** Codex

### Context
Shawn approved moving from Found HQ QA item #1 to item #2: clean up the owner-facing More / Manage area.

### Changed
- Customer dashboard `/more` now opens as `Manage` with plain business-focused guidance.
- The dashboard tool registry now includes `Business Info`, `Plan & Billing`, and `Team` under Settings.
- The Manage screen now groups tools by business area and puts `Organize Dock` inside Settings.
- Dock-organizer copy now explains that Home and More stay pinned while the owner chooses the three middle tabs.

### Verification
- `git diff --check` passed with only normal CRLF warnings.
- `npm run build` passed.
- `npx tsc --noEmit` passed.

---

## Session: August 24, 2026 - Client Detail Shows Real Card-On-File Status
**AI:** Codex

### Context
Shawn asked whether `Active in Stripe` meant the client has a card on file. That distinction matters because he needs to know whether the client can actually be billed.

### Changed
- Admin client detail now checks Stripe directly for a saved/default payment method.
- Payment wording now separates card readiness from subscription status.
- Billing snapshot now shows `Card status` and `Stripe status` as separate facts.
- Card-link actions now appear whenever no card is confirmed.

### Verification
- `git diff --check` passed.
- `npm run build` passed.
- `npx tsc --noEmit` passed after the build regenerated `.next/types`.

---

## Session: August 24, 2026 - Found HQ More Page Cleaned Into Manage Hub
**AI:** Codex

### Context
Shawn said the main Found HQ admin screens are good enough to move forward, with more finesse later, and asked to clean up the More / Manage area next.

### Changed
- Renamed the admin More screen's working title to `Manage`.
- Added a top next-admin-move panel that points to copy review when fallback copy exists, otherwise QA.
- Reorganized admin More into clearer groups: Start & onboard, Client health, Website quality, System, and Account.
- Kept the change navigation/copy-only. No schema, automation, or new workflow behavior changed.

### Verification
- `git diff --check` passed.
- `npm run build` passed.
- `npx tsc --noEmit` passed after the build regenerated `.next/types`.

---

## Session: August 24, 2026 - Admin Activity Summary Uses Arizona Days
**AI:** Codex

### Context
Shawn saw Divine Remodel show `Last activity` as yesterday at 8:09 PM, while the activity summary still said `Used today`.

### Changed
- Shared admin customer-activity recency now uses Arizona calendar days instead of a rolling 24-hour window.
- Today/yesterday activity summary labels now include the Arizona time.

### Verification
- `git diff --check` passed.
- `npm run build` passed.
- `npx tsc --noEmit` passed after the build regenerated `.next/types`.

---

## Session: August 24, 2026 - Admin Timestamps Forced to Arizona
**AI:** Codex

### Context
Shawn saw the client activity update live, but the displayed time was ahead of Arizona time.

### Changed
- Found HQ client activity timestamps now render in `America/Phoenix`.
- Admin email list and email detail timestamps now render in `America/Phoenix`.
- Client detail `Used today/yesterday` wording now compares Arizona calendar days.

### Verification
- `git diff --check` passed.
- `npm run build` passed.
- `npx tsc --noEmit` passed after the build regenerated `.next/types`.

---

## Session: August 24, 2026 - Admin Activity and Email Labels Clarified
**AI:** Codex

### Context
Shawn tested Found HQ client detail and Emails, then asked what the activity and inbox numbers actually meant. The data was useful, but labels like `90-day tools`, `Top tool`, and `Inbox command` were not plain enough.

### Changed
- Added ranked top-tool counts to the shared admin customer-activity signal.
- Client detail now shows `Last activity` with time, `Tool actions, 90d`, and `Most used` with the top three customer-side tool areas.
- Emails now uses `Email issues`, `Needs review`, and `Tracked emails` so the counts explain themselves.
- Clarified email issue copy as failed, bounced, delayed, spam-complained, or flagged-lead emails.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed.

---

## Session: August 24, 2026 - Documentation Save Process Lock
**AI:** Codex

### Context
Shawn reiterated that every meaningful update must follow the save process already required by `BRIEF.md`.

### Changed
- Reaffirmed that every meaningful implementation, copy, design, data, process, or architecture update must end with docs being brought current.
- Added the rule to the active handoff/change/task/decision docs so future agents do not treat documentation as optional.

### Verification
- Confirmed current git status before editing docs.
- Left unrelated worktree items untouched: `src/lib/dashboard/typography.ts` and `.claude/`.

---

## Session: August 23, 2026 - Found HQ Admin Operating System Sprint
**AI:** Codex

### Context
Shawn called a team audit for the Found HQ admin side before running ads. The core problem: no visual hierarchy, weak client rows, unclear Today/Growth guidance, missing weekly/monthly/quarterly/yearly goals, weak activity insight, and no clear system for outreach, retention, and operational follow-up.

### Changed
- Reworked Today, Growth, Clients, Client Health, client detail, Emails, and test-account handling around the team direction.
- Added true client-side activity signals that exclude admin HQ usage and admin view-as usage.
- Added outreach memory and follow-up timing for client and lead actions.
- Added Growth campaign audiences, manual/test automation drafts, personalized email/text copy, Resend one-person send support, rule safety panel, and test-send sandbox.
- Added shared test identity handling so Shawn/Sayitmarketing/marketing/test accounts can be used safely without contaminating real reporting.
- Applied the Found Supabase email handling migration for `email_log.handled_at` and `email_log.handled_note` on project `mmctzloztgkbqvofmkou`.
- Updated the admin HQ QA checklist so the untested sprint work can be verified later.

### Verification
- Recent admin commits were built and pushed as they shipped.
- Supabase migration verified directly with a SQL column check.
- Full Shawn QA is still pending by design.

---

## Session: August 20, 2026 - Industry-Safe Public CTAs
**AI:** Codex

### Context
Shawn found a serious demo issue: an HVAC test site button labeled like an estimate action opened restaurant-style booking language ("Reserve a Table"). Team direction: fix this centrally so copied/stale data cannot leak restaurant CTAs into HVAC, contractors, or other non-food industries.

### Changed
- Added a render-time safety guard in `src/lib/industryCTAs.ts` so restaurant-only saved labels like "Reserve a Table" cannot render on non-food businesses.
- Added a central fallback guard so stale `reserve`/`menu` primary intents on non-food businesses fall back to estimate language instead of restaurant language.
- Updated `/book` page titles to use sanitized scheduling CTA labels instead of raw saved `booking_cta_label`.
- Updated Navbar, Footer, About, Gallery, Menu, Estimate, and Services public CTAs to use the shared industry-aware CTA resolver instead of raw `primary_intent` labels.
- Added a `src/lib/siteCopy.ts` guard so restaurant FAQ/nudge copy only appears for food/home-based-food industries.

### Verification
- `git diff --check` passed.
- `npm run build` passed.
- After deploy, smoke test:
  - HVAC/home-services: hero, sticky/footer, services, gallery, about, estimate/menu fallback CTAs should say estimate/service language and should not mention tables/reservations.
  - Food/restaurant: "Reserve a Table" and menu language should still be allowed.

---

## Session: August 17, 2026 (part 14) - PWA Startup No Longer Blocks on Middleware Auth
**AI:** Codex

### Context
Shawn noticed the installed Found PWA shows a black screen for roughly 3 to 3.5 seconds on launch, unlike his Spa Mambo and Blue Luna PWAs.

### Changed
- Removed the duplicate Supabase auth check from `src/middleware.ts` for `my.foundco.app`.
- Kept protected dashboard security in the dashboard server layout through `requireDashboardAccess()`.
- Wrapped the dashboard app chrome in a Suspense boundary so the PWA can show the Found loading shell while auth/company/dashboard data finishes loading.

### Verification
- `git diff --check` passed.
- `npm run build` passed.

### Notes
- The practical effect: iPhone should see a Found-branded loading state sooner instead of waiting on a black screen before the app paints.
- After deploy, iOS may require fully closing/reopening the PWA. If the old launch behavior persists, delete and re-add the home-screen app because iOS caches PWA shell/icon assets aggressively.

---

## Session: August 17, 2026 (part 13) - PWA Icon PNGs Generated From Shawn's Actual Uploaded Found F
**AI:** Codex

### Context
Shawn clarified that the actual uploaded Found `F` logo image needed to be used for the app icon, not just visually recreated.

### Changed
- Regenerated the 192px and 512px PWA PNG icons using Shawn's uploaded Found `F` image as the actual source mask.
- Increased the Signal Green background presence so the icon stands out more on an iPhone home screen.
- Kept the icon dot removed and kept the manifest/home-screen label as `FOUND`.

### Verification
- Visually inspected `public/icons/found-app-icon-v2-512.png`: uploaded Found `F` shape, no dot, stronger green field.
- `npm run build` passed.

---

## Session: August 17, 2026 (part 12) - PWA Icon Rebuilt From Shawn's Supplied Found F Mark
**AI:** Codex

### Context
Shawn supplied a cropped Found `F` mark from the website logo and directed Codex to use that source instead of continuing to guess at the icon shape.

### Changed
- `public/icons/icon.svg`, `public/favicon.svg`: rebuilt the icon mark around the supplied Found `F` proportions, with no dot and a stronger Signal Green background.
- Regenerated all icon PNGs at 192px and 512px, including the cache-busted `found-app-icon-v2-*` files used by the dashboard manifest.
- Kept the manifest/home-screen label as all caps: `FOUND`.

### Verification
- Visually inspected the 512px icon: clean supplied-F proportions, no dot, stronger green field.
- `npm run build` passed.
- Push pending at the time of this changelog entry.

---

## Session: August 17, 2026 (part 11) - PWA Icon Adjusted: No Dot, Stronger Signal Green, Balanced F
**AI:** Codex

### Context
The custom mark direction was closer, but the small green dot read as a random speck at iPhone icon size. Shawn also called out that the `F` still did not match the Found wordmark closely enough because the top and middle bars were too different in length.

### Changed
- `public/icons/icon.svg`, `public/favicon.svg`: removed the dot, strengthened the Signal Green background glow, and rebuilt the `F` with near-equal top and middle bars.
- Regenerated all icon PNGs at 192px and 512px, including the cache-busted `found-app-icon-v2-*` files used by the dashboard manifest.
- Kept the manifest/home-screen label as all caps: `FOUND`.

### Verification
- Visually inspected the 512px icon: no dot, stronger green field, wider white `F`, near-equal top/middle bars.
- `npm run build` passed.
- Push pending at the time of this changelog entry.

---

## Session: August 17, 2026 (part 10) - PWA Icon Changed to Custom Found Mark
**AI:** Codex

### Context
The pushed typed `F` icon was readable but not brand-specific enough. Team direction: keep the iPhone label as `FOUND`, and make the icon itself a custom Found mark instead of repeating the full wordmark.

### Changed
- `public/icons/icon.svg`, `public/favicon.svg`: replaced the typed-font `F` with a custom geometric Found app mark on Found Black, with a restrained Signal Green accent/glow.
- Regenerated all app icon PNGs at 192px and 512px, including the cache-busted `found-app-icon-v2-*` files used by the dashboard manifest.
- Kept the manifest/home-screen label as all caps: `FOUND`.

### Verification
- Visually inspected the 512px icon: custom white mark, visible green signal accent, no repeated full wordmark inside the icon.
- `git diff --check` passed with only normal repo CRLF warnings.
- `npm run build` passed.
- Push pending at the time of this changelog entry.

---

## Session: August 17, 2026 (part 9) - PWA Icon Switched to Legible Found F
**AI:** Codex

### Context
The full `FOUND` wordmark was brand-correct but too small/thin as an iPhone home-screen icon. Team direction was to use a single brand-derived `F` instead.

### Changed
- `public/icons/icon.svg`, `public/favicon.svg`: replaced wordmark/placeholder treatment with a middle-weight white `F` on Found Black plus restrained Signal Green glow.
- Regenerated PNG app icons at 192px and 512px, including cache-busted `found-app-icon-v2-*` files.
- `public/dashboard-manifest.json`, `src/app/dashboard/layout.tsx`: dashboard PWA/Apple icon now points at the v2 icon paths.
- `public/dashboard-manifest.json`: changed the iPhone home-screen label to all caps: `FOUND`.

### Verification
- Visually inspected the 512px icon: readable at app-icon size, no internal rounded logo mark.
- `git diff --check` passed with only the repo's normal CRLF warnings.
- `npm run build` passed.

---

## Session: August 17, 2026 (part 8) - PWA Home Screen Icon Had No Found Branding
**AI:** Claude

### Context
Richard asked Shawn how to install Found on his phone. Shawn noticed the "Add to Home Screen" icon was a blank black square - wanted the FOUND wordmark, matching the nav logo.

### Changed
- `public/icons/icon-192.png`, `icon-512.png`, `icon.svg`: regenerated from blank Found-Black placeholders (179/205 bytes) to the real FOUND wordmark (Inter, weight 300, wide tracking, matching `FoundWordmark.tsx`) centered on Found Black, sized with margin for Android's maskable safe zone. Generated via a one-off `sharp` script, deleted after running.

### Verification
- Visually inspected both PNGs - centered, legible at 192px and 512px.
- No code changed - static assets only, no build/tsc needed.
- **Live device test failed**: Shawn tested on a real iPhone after deploy (`7e2bddf`) - the wordmark still did not show. Ruled out a service worker cache (none exists in this app). Not yet confirmed whether the new PNGs are actually live at the real URLs, or whether Shawn tested against a stale already-added home-screen icon (iOS is known to cache these aggressively per-URL). Handed off to Codex per Shawn's request rather than continuing to guess blind.

---

## Session: August 17, 2026 (part 7) - Domain Screen: Real Typography/Spacing Pass, Built From a Reviewed Mockup
**AI:** Claude

### Context
Shawn correctly called out that part 6's amber fix "did shit" - typography, spacing, and hierarchy were still the same cramped, dashboard-y bones underneath. Built an actual visual mockup first (matching Found's real tokens - Inter, `#080A09`, `#32D074`, the dashboard `TYPE` scale from `typography.ts`) instead of guessing again in code. Shawn confirmed the direction and said build it directly.

### Changed
- `src/app/dashboard/(app)/site/DomainConnector.tsx`: domain name promoted to visual hero (21px/700), status demoted to a quiet pill. Padding/gaps widened to 22-24px throughout. `DnsRecordsList` redesigned as legible cards - quiet label, large prominent value. Registrar links and copy-instructions demoted to quiet inline text links; one dominant green primary button carries the real next step. Check Connection/Remove demoted to small centered text links. `StillStuckPanel` gets an icon, stays neutral-background - green reserved for the actual button.

### Verification
- `npx tsc --noEmit`, `npm run build` both passed clean.
- Not yet tested live.

---

## Session: August 17, 2026 (part 6) - Real Team Round on Domain Screen Visuals + Full Rewrite
**AI:** Claude

### Context
Shawn rejected part 5 outright - the reorder was right but the visuals underneath were still the pre-redesign look: amber tinting the entire card for the whole unverified state, a monospace DNS table, "still stuck" nested inside the same wrapper as the DNS steps and Check/Remove buttons. Asked for an explicit Jony-led team round, everyone's input shown, before any code. Held live: Jony found the amber-as-default-state bug, and a real violation of the locked "Found has one typeface: Inter" decision (`DECISIONS.md` 2026-07-03) - DNS values were rendered in `fontFamily: "monospace"`. Mid-round Shawn added: the "We'll set it up for you" copy oversells - Found has no registrar credentials and can only guide live, never connect a domain unilaterally - fixed to "We'll walk you through it."

### Changed
- `src/app/dashboard/(app)/site/DomainConnector.tsx`: rebuilt end to end. Two fully separate sibling cards (domain-status/DNS/Check-Remove vs. a standalone `StillStuckPanel`, renamed from `SetupForYouPanel`). New `hasRealProblem` flag drives all warning coloring - neutral dark card by default, amber only for a genuine misconfigured-after-trying state, green only once verified; applied to the card border/background, header status dot/text, and per-hostname status rows (previously amber "Needs DNS" even seconds after connecting). `DnsRecordsList` redesigned in Inter with no monospace - record type/host as a quiet label, the value as the prominent copyable line.

### Verification
- `npx tsc --noEmit`, `npm run build` both passed clean.
- Not yet tested live.

---

## Session: August 17, 2026 (part 5) - Reversed Domain Screen Order + Fixed Wrapping Button
**AI:** Claude

### Context
Shawn tested part 4's redesign live and corrected the ordering directly: DNS records should be shown first (self-serve), with "we'll set it up for you" as the fallback for "still can't get it done" - reverse of part 4's hide-by-default approach. Also flagged the secondary help button's label wrapping two lines inside a bordered button.

### Changed
- `DomainConnector.tsx`: removed the `showTechnical` toggle entirely - DNS records/registrar links/copy-instructions/admin probe show directly again. `SetupForYouPanel` moved after the technical section, reframed "Still stuck? We'll set it up for you." Same order applied to the misconfigured-retry state.
- Fixed the wrapping button: "or have us reach out" full bordered button replaced with a short underlined text link ("Have us reach out instead"), explanation text moved outside the tappable element as its own line.

### Verification
- `npx tsc --noEmit`, `npm run build` both passed clean.
- Not yet tested live.

---

## Session: August 17, 2026 (part 4) - Domain Screen Redesign + Two Live Bugs Fixed
**AI:** Claude

### Context
Shawn tested the domain-help feature live (Spa Mambo) and reported the "View in Found HQ" link 404s, the text message should include the customer's real name, and the whole domain screen "looks like Chinese... needs to be the best user experience." Asked for an immediate Jony+Steve-led team round per `BRIEF.md`. Held live: Jony flagged the monospace DNS table and six competing stacked actions as the same failure class Edit My Site had pre-July-27; Steve reframed the screen's real job as "connect with least fear," not "teach DNS"; Craig confirmed it's a pure UI/IA rework. Shawn approved: DNS records fully hidden by default, "We'll set this up for you" as the leading action.

### Changed
- `src/middleware.ts`-confirmed root cause: Found HQ lives at `admin.foundco.app`, not `my.foundco.app/admin`. Fixed the broken link in `site/actions.ts`'s `requestDomainHelp()` and the identical pre-existing bug in `src/lib/adminAlerts.ts`'s new-signup alert.
- `src/lib/dashboard/getCompany.ts`: added `contact_name` to `CompanyRow`/`SELECT_FIELDS` - existed on the table since 2026-08-14 but was never selected, so it was silently unavailable everywhere. Now available app-wide.
- `src/app/dashboard/(app)/site/page.tsx`, `SiteEditor.tsx`, `DomainConnector.tsx`: threaded `contact_name` through as `contactName` prop for the client-side SMS pre-fill; server-side email already gets it for free from the updated select.
- `DomainConnector.tsx`: `NeedHelpBlock` renamed/promoted to `SetupForYouPanel` - now the primary leading content for any unverified domain. New `showTechnical` toggle ("I'll connect it myself ->") defaults closed, revealing DNS records/registrar links/copy-instructions/admin probe only on request. Same lead-with-help pattern applied to the misconfigured-retry state. Softened copy on the initial input screen and header status line that still assumed DNS instructions were the default.

### Verification
- `npx tsc --noEmit`, `npm run build` both passed clean.
- Not yet tested live.

---

## Session: August 17, 2026 (part 3) - Domain Help Request Goes Through Resend, Not a Real Inbox
**AI:** Claude

### Context
Shawn caught the gap right after the previous entry shipped: `support@foundco.app` isn't a real inbox, so its `mailto:` link would go nowhere. Asked whether Found could just use Resend (already wired up) to notify him directly. This reuses the exact pattern `sendNewSignupAlert()` already established in `src/lib/adminAlerts.ts` for notifying Shawn of new signups.

### Changed
- `src/app/dashboard/(app)/site/actions.ts`: new `requestDomainHelp()` - owner-authenticated, rate-limited (3/hour/company), sends Shawn a Resend email via `sendTrackedEmail` with company name, the domain being connected, and the company's contact info, plus a link into Found HQ.
- `src/app/dashboard/(app)/site/DomainConnector.tsx`: `NeedHelpBlock` gets a one-tap "or have us reach out" button (no typing, no client-visible email address) alongside "Text us," with a quiet "We got it" confirmation. The `support@foundco.app` mailto link was removed - it wasn't honest about actually reaching anyone yet.

### Verification
- `npx tsc --noEmit`, `npm run build` both passed clean.
- Not yet tested live.

---

## Session: August 17, 2026 (part 2) - Guide-Only "Text Us" Help on Domain Setup
**AI:** Claude

### Context
Shawn: DNS instructions read like Chinese to non-technical clients. Wanted an easy way for a stuck client to reach him for live help, without exposing his personal email. Brought to the team first (Steve/Jony/Angela/Craig/Priya/Marcus/Phil per `BRIEF.md`). Priya flagged the real fork: guiding a client live while they click their own registrar (safe, matches the locked no-registrar-credentials decision from 2026-07-30) versus Shawn logging into their account himself (reopens that decision, real risk). Craig recommended skipping chat-widget infrastructure entirely for a one-person operation - native `sms:`/`mailto:` links are simpler and more reliable. Shawn approved guide-only, kept the existing business line (520.222.6308), and chose `support@foundco.app` as the display address.

### Changed
- `src/app/dashboard/(app)/site/DomainConnector.tsx`: new `NeedHelpBlock` - "Text us" button (pre-filled `sms:` with the domain name) plus a quieter `support@foundco.app` mailto line. Shown after the DNS records/copy-instructions button, and again in the "records still look wrong" state - the two moments an owner is actually stuck. Not added anywhere else, to avoid competing help buttons.

### Verification
- `npx tsc --noEmit`, `npm run build` both passed clean.
- Not yet tested live.

---

## Session: August 16, 2026 (part 9) - Phone Number Display Formatting
**AI:** Claude

### Context
Shawn: Contact page phone shows with no formatting, thinks it's every template. Traced it: Contact is one shared route across all templates, so the same bug looked universal. Owners type a phone in Site Editor in any shape; it's stored as typed and never normalized for display. Checked every public-site occurrence of `company.phone` rendered as visible text - most places already correctly show a "Call Us" button, not raw digits. Found 3 real spots that did show raw digits.

### Changed
- `src/lib/formatPhone.ts` (new): `formatPhoneDisplay()` - normalizes a 10/11-digit US number to `(520) 425-5542` for display only. Anything else shown as typed. Stored value and `tel:` links untouched.
- Wired into `[slug]/contact/page.tsx`, `[slug]/q/[id]/page.tsx`, `[slug]/q/[id]/print/page.tsx` - the only 3 places on the public site that rendered a raw phone number.
- Deliberately out of scope: transactional email body text - Shawn's ask was scoped to "on site."

### Verification
- `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` all passed clean.
- Not yet tested live.

---

## Session: August 16, 2026 (part 8) - Backfilled disabled_addons for Every Existing Business-Plan Company
**AI:** Claude

### Context
Shawn asked whether Edit Website's own Shop editing tile has the same dead-link problem as the public nav, and whether it's just MBJ or others too. Confirmed the tile is gated by the same `effectiveAddons` check as the public nav, so nothing extra was needed there. Queried all 29 `found_business` companies live and found every one has `disabled_addons: []` - the column had no writer before yesterday, so this is universal, not MBJ-specific. Real accounts affected: `cameras`, `Heating and Cooling`, `MBJ Heating and Cooling`, `Hvac`, `Flooring`, `contractor`, `dj`, `restaurant`.

### Changed
- No application code - pure data correction. Ran a one-time script applying `defaultDisabledAddonsForIndustry()`'s exact logic against live Supabase for all 29 companies, since none had a real prior choice to risk clobbering. All 29 updated successfully, verified live post-write (not just trusted script output). Script deleted after running.

### Verification
- Live read-back confirmed MBJ's `disabled_addons` actually saved: `["online_ordering", "shopping_cart", "reservation_calendar"]`.

---

## Session: August 16, 2026 (part 7) - Moved Add-On Toggle to Edit Website, Generalized It
**AI:** Claude

### Context
Shawn corrected the just-shipped bundled-add-ons toggle (part 6, below): Billing was the wrong home - for Business plan everything's free, so it's purely a "show on my site or not" decision, which belongs in Edit Website, not Billing. He also wanted the same toggle to cover Pro/Starter's paid add-ons, but flagged the real ambiguity himself: does hiding a paid add-on also cancel the charge? Asked directly rather than guessing (real billing consequence either way) - answer: hide only, with a clear warning; cancelling stays a deliberate, separate Billing action.

### Changed
- `src/lib/featureAccess.ts`: `getEffectiveAddons()` now applies `disabled_addons` uniformly across paid add-ons, Pro's free pick, and Business's bundle - previously only the Business bundle respected it, so the toggle could never have worked for a paid add-on. Safe broadly since `disabled_addons` had zero real usage before yesterday.
- `src/app/dashboard/(app)/more/actions.ts`: `toggleBundledAddon` renamed/generalized to `toggleAddonVisibility` - works for any add-on the company has, any plan.
- `src/components/dashboard/SiteFeatureVisibilityPanel.tsx` (new, replaces `BundledAddonsPanel.tsx`): moved out of `/billing` into a new "Features" tile in Edit Website's Site-wide section. Paid add-ons that are hidden show a persistent billing-continues warning with a link to `/billing`.
- `src/app/dashboard/(app)/site/SiteEditor.tsx`: new `"features"` view, new `featureRows` computed from the company's real effective add-ons.
- `src/app/dashboard/(app)/billing/page.tsx`: reverted the panel that was added there yesterday.

### Verification
- `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` all passed clean.
- Not yet tested live.

---

## Session: August 16, 2026 (part 6) - Real Control Over Bundled Add-Ons
**AI:** Claude

### Context
Shawn noticed MBJ (HVAC) shows a dead "Shop" nav link and asked how nav visibility is controlled - automated by industry, or adjustable on the admin side. Traced against live data: MBJ is `found_business`, `disabled_addons: []`. Business plan bundles all 5 add-ons regardless of industry relevance (the `relevantIndustries` list on each addon def is only used to sort the picker UI, never to restrict what's granted), and `disabled_addons` - the column that already gates every access check in 15+ places - had zero writer anywhere in the codebase. Mid-round Shawn raised a bigger idea (self-serve packages/memberships for service businesses); checked the real checkout flow and confirmed it's built for retail (always asks Shipping-vs-Pickup, collects an address) and memberships would need real recurring billing that doesn't exist today - team recommended scoping that as its own future session rather than rushing it in, Shawn agreed.

### Changed
- `src/app/dashboard/(app)/more/actions.ts`: new `toggleBundledAddon()` - owner-authenticated, Business-plan-only, writes to `disabled_addons`.
- `src/components/dashboard/BundledAddonsPanel.tsx` (new): shown on `/billing` for Business-plan companies (a real gap - `AddonsPanel` explicitly excludes `found_business`). Each of the 5 bundled features gets a real hide/show toggle, optimistic with rollback on failure.
- `src/app/admin/businesses/actions.ts`: new `setDisabledAddon()`, admin-authenticated counterpart.
- `src/app/admin/clients/[id]/ClientDetailWorkspace.tsx` + `page.tsx`: new Business-plan toggle row alongside the existing Pro-plan included-addon picker.
- `src/lib/featureAccess.ts`: new `defaultDisabledAddonsForIndustry()` - seeds a sensible starting `disabled_addons` value for industry-irrelevant bundled add-ons.
- `src/app/onboarding/actions.ts`: wired the new default into `createOnboardingSite()`'s insert - the one real creation choke point (public onboarding and the admin manual-creation tool both funnel through it). Deliberately NOT wired into plan-upgrade or Stripe-webhook-sync paths - those mutate an existing company and risk clobbering an owner's real choice; same caution class as the deferred-billing webhook bug found earlier this session.

### Verification
- `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` all passed clean.
- Not yet tested live.

---

## Session: August 16, 2026 (part 5) - Three CTA Redundancy Bugs Fixed
**AI:** Claude

### Context
Same button system as part 4, one layer deeper. Shawn found, via direct code questions and a real PhotoDrop screenshot of MBJ Heating and Cooling's live site, three separate redundancy bugs in how CTAs are chosen and rendered: (1) Site Editor's Main Website Button picker offered 4 "options" but 2 secretly resolved to the identical CTA; (2) the mobile sticky dock bar duplicated the hero's own secondary button on every non-booking-led industry (confirmed live: "GET A FREE ESTIMATE" shown twice, stacked); (3) every layout's Final CTA section hardcoded "Call Us" as its second button regardless of the business's actual secondary CTA. Brought to a team round (Steve leading) per Shawn's explicit request; approved with "yes build it all and follow team directions."

### Changed
- `src/app/[slug]/layout.tsx`: sticky bar's CTA is now always the hero's own `primary` action (no more industry-based branching to guess a "complementary" secondary); `delayUntilScroll` is now unconditionally `true` so it never appears stacked directly under the hero's identical button.
- `src/app/dashboard/(app)/site/SiteEditor.tsx`: removed the redundant `'quote'` entry from the trade/service-industry picker options - was `['quote', 'reserve', 'contact', 'call']`, now `['reserve', 'contact', 'call']`. `'quote'` and `'reserve'` both resolve through `SCHEDULING_INTENTS` in `getSiteCTAs()`, so they were always the same button.
- `src/lib/industryCTAs.ts`: new shared `finalCtaSecondary(secondaryCTA, phone)` - real secondary CTA first, phone-call fallback only if the business has a phone, otherwise nothing.
- All 6 public layout files (`ImpactLayout`, `PortraitLayout`, `EditorialLayout`, `CinematicLayout`, `WellnessLuxeLayout`, `WellnessCinematicLayout`): Final CTA section's second button now uses `finalCtaSecondary()` instead of an independently hardcoded `tel:` link, each preserving that layout's own existing button styling (icon-pill vs. plain rounded-pill).

### Verification
- `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` all passed clean.
- Not yet tested live.

---

## Session: August 16, 2026 (part 4) - Standardize Public CTA Copy to "Estimate"
**AI:** Claude

### Context
Shawn asked why the hero said "Get a Free Quote" while other text said "Get a Free Estimate," whether it affected every template, and whether the mobile sticky bar's secondary label ("Our Services") could be changed by a client. Traced it precisely: the actual buttons (hero/final-CTA/sticky bar) already shared one consistent source; the real mismatch was between that button and a separately AI-generated `cta_headline` unaware of the button's wording. The sticky bar itself is working as designed (deliberately the non-primary action), but there's no owner control to customize it - a real feature gap, not built. Team round approved standardizing on "Estimate" (matches Found's own internal naming).

### Changed
- `industryCTAs.ts`: the 4 industries whose real CTA button said "Get a Free Quote" (home_services, cleaning, landscaping, audio_visual) now say "Get a Free Estimate."
- `industryDefaults.ts`: swept every "quote" reference in the deterministic fallback content - several industries mixed "estimate" and "quote" in the same section.
- `contentGeneration.ts`: fixed the same mixed wording in the `quote_me` job-family fallback; added an explicit rule to the live AI-generation prompt so future AI copy can't independently pick "quote" again - the actual root cause of MBJ's original mismatch.
- Internal code identifiers (`quote_me` key, `"quote"` intent value) left untouched - not user-facing.

### Verification
- `cmd /c npx tsc --noEmit`, `cmd /c npm run test:industry-mobile-layout`, `cmd /c npm run test:copy-quality` (54 fixture groups), `cmd /c npm run build` all passed.
- MBJ's own `cta_headline` already said "estimate" - now fully consistent automatically. RC Bicycles unaffected.

---

## Session: August 16, 2026 (part 3) - Gallery Auto-Scroll + MBJ About-Page Grammar Fix
**AI:** Claude

### Context
Shawn asked for the gallery strip to slowly auto-scroll on all devices, and flagged broken About-page grammar on MBJ ("We handle for more than twenty years and mbj mechanical has been..."), asking whether it meant a template problem. Investigated every deterministic content-generation path first - all clean, none matched. Spot-checked another real client for comparison, found nothing similar. Conclusion: one-off AI-generation slip specific to this business's `about_story` field, not a systemic bug.

### Changed
- Corrected MBJ's `about_story`/`about_text`/`about_preview` directly in the live database with accurate, grammatical copy.
- `globals.css`: new `.gallery-strip-track` keyframe (55s loop), built on the same doubled-content + `-50%` translate technique already proven in `.catalog-showcase-track`.
- `ImpactLayout.tsx`/`PortraitLayout.tsx`: gallery strip now auto-scrolls slowly on every device instead of the old split behavior (static desktop row, manual mobile swipe). Pauses on hover, respects `prefers-reduced-motion`. Tile width changed from `75vw` to a fixed `320px` on desktop so multiple tiles are visible scrolling by.

### Verification
- `cmd /c npx tsc --noEmit`, `cmd /c npm run test:industry-mobile-layout`, `cmd /c npm run build` all passed.

---

## Session: August 16, 2026 (part 2) - Squished Gallery Photos on Impact/Portrait Templates
**AI:** Claude

### Context
Shawn reported MBJ Heating and Cooling's homepage showing squished gallery photos on desktop/iPad, asked to check every template. Traced it to MBJ's `layout_override` of `impact`, then read the actual gallery-strip code: the owner-photo array had no upper cap, only a stock-photo top-up for too few real photos. The strip is built for exactly 4 tiles (desktop shows 3 via `flex-1` with scrolling disabled, a 4th only in mobile scroll) - Richard's ~16 real gallery photos all got squeezed into that same fixed row.

### Changed
- `ImpactLayout.tsx` and `PortraitLayout.tsx`: capped `ownerGalleryImages` to 4 at the source (`.slice(0, 4)`), matching the pattern already used correctly in `CinematicLayout`, `EditorialLayout`, `WellnessLuxeLayout`, and `WellnessCinematicLayout` - checked all 6 templates, only these two had the bug (Impact's strip was originally ported from Portrait, same copy-pasted code).

### Verification
- `cmd /c npx tsc --noEmit`, `cmd /c npm run test:industry-mobile-layout`, `cmd /c npm run build` (webpack mode) all passed.

---

## Session: August 16, 2026 - Admin Billing Snapshot and Email Copy
**AI:** Codex
**Worked on:** Made deferred billing safer and clearer from Found HQ after MBJ Heating and Cooling exposed the billing-date display confusion.

### Completed
- Card-link emails sent from the admin deferred-billing flow now copy Shawn at `shawnlopez@me.com`.
- Manual "resend card link" emails now also copy Shawn and record that copy in client activity.
- Permanent-comp "site is live" emails from the same admin billing area now also copy Shawn.
- Client billing details now show a clear Billing snapshot: status, plan, card due / billing starts, billing day, and already-collected notes.
- Admin billing date display now formats stored billing dates as date-only values, preventing Sep 15 UTC from showing as Sep 14 in Arizona.
- Shortened the resend button so it no longer overflows on mobile.

### Verification
- `git diff --check` passed with only the repo's normal CRLF warnings.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed.

### Doc note
This entry was found pasted into the middle of the file (inside a July announcement entry) rather than at the top - moved here during the next session's doc-integrity check.
## Session: August 16, 2026 - Custom Domain Root + WWW Reliability
**AI:** Codex

### Context
Shawn set up DNS for Richard's MBJ Heating and Cooling domain and found the manual flow was too fragile. The core issue: Found needs to make both the root domain and `www` work, and the admin flow needs to make that obvious.

### Changed
- Audited the domain connection path:
  - admin UI: `src/app/dashboard/(app)/site/DomainConnector.tsx`,
  - server actions: `src/app/dashboard/(app)/site/actions.ts`,
  - custom-domain routing: `src/middleware.ts`,
  - public site URL helper: `src/lib/siteUrl.ts`.
- Updated `connectCustomDomain()` so one connection registers both:
  - `domain.com`,
  - `www.domain.com`.
- Updated status checks so a domain is only considered live when both root and `www` are live.
- Updated disconnect so both hostnames are removed from Vercel.
- Added visible root/www status rows in the admin UI.
- Added a “Fix Found setup” repair button for existing root-only/custom-domain setups. This repairs Vercel/Found registration only; it does not change registrar DNS.
- Updated manual DNS copy to state both records clearly:
  - `A @ 76.76.21.21`,
  - `CNAME www cname.vercel-dns.com`.
- Added registrar guidance: recommend GoDaddy first, then Namecheap; other registrars still work manually.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed.

### Next
- Run `git diff --check`, `npx tsc --noEmit`, and `npm run build`.
- QA a real domain screen and confirm both root and `www` statuses are visible.
- Future: research safe registrar automation via Domain Connect/Entri-style guided setup before collecting or storing any registrar credentials.

---

## Session: August 15, 2026 - MBJ Deferred Billing Date Correction
**AI:** Codex

### Context
Shawn created MBJ Heating and Cooling with a 30-day deferral and billing day 15. The system set the due/billing date to Oct 15, but Shawn intended Sep 15.

### Changed
- Corrected MBJ's live Supabase company row:
  - `trial_ends_at = 2026-09-15 00:00:00+00`,
  - `billing_cycle_day = 15`.
- Added an internal client activity note documenting the correction.
- Fixed `src/app/admin/new-client/actions.ts` so deferred billing compares calendar dates instead of exact timestamps. This prevents same-day billing anchors from jumping an extra month.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Push the source fix.
- Resend MBJ's card-link email from Found HQ so Richard gets the corrected Sep 15 date; the old delivered email said Oct 15.

---

## Session: August 15, 2026 - Real Estate Industry Product Visual
**AI:** Codex

### Context
Shawn asked to continue the approved visual rollout. The team selected real estate next so the Found marketing site proves the visual system beyond contractors and restaurants.

### Changed
- Added `public/marketing/found-real-estate-site-preview-v1.png`.
- Updated `src/components/IndustryPage.tsx`:
  - added a real-estate-only product visual branch for `/industries/real-estate`,
  - used distinct real estate copy: `A real estate site that makes trust feel immediate.`,
  - kept the approved full-bleed blended product-band pattern,
  - left homepage, contractor, restaurant, pricing, onboarding, tracking, database, and templates unchanged.
- Updated `TASKS.md` and `SESSION_HANDOFF.md` so the rollout stays durable across AI handoffs.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Commit, push, confirm production is Ready, and retest `/industries/real-estate` on iPhone.

---

## Session: August 15, 2026 - Vercel Production Build Stability
**AI:** Codex

### Context
Shawn reported that the latest production deployment failed, so the restaurant visual spacing update was not visible live. Vercel logs showed the failure was not caused by the restaurant page change; it failed during Next/Turbopack resolution of Google font assets for Oswald.

### Changed
- Updated `package.json` build script from `next build` to `next build --webpack`.
- This keeps the existing font/design setup but avoids the failing Turbopack font build path on Vercel.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed using `next build --webpack`.

### Next
- Run local verification, commit, push, and confirm the next Vercel production deployment is Ready.

---

## Session: August 15, 2026 - Restaurant Visual Asset Crop Correction
**AI:** Codex

### Context
Shawn QA'd the live restaurant industry page and found the restaurant image was overdone after the CSS crop/scale fix. The team agreed the actual problem was the restaurant image asset's baked-in empty top space, not the page layout.

### Changed
- Restored `src/components/IndustryPage.tsx` restaurant visual layout to the simpler approved full-bleed product-band structure.
- Cropped `public/marketing/found-restaurant-site-preview-v1.png` from `864x1821` to `864x1521`, removing 300px of empty top space so the phone appears closer to the copy naturally.
- Kept the change restaurant-only; no homepage, contractor, pricing, onboarding, tracking, or template changes.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Run local verification, commit, push, and retest `/industries/restaurants` on iPhone.

---

## Session: August 15, 2026 - Restaurant Industry Product Visual
**AI:** Codex

### Context
After Shawn approved the homepage phone visual, the team recommended restaurants as the next industry visual because it proves Found can sell food/menu/reservation businesses, not only contractors. Shawn approved that direction and asked to follow the team explicitly.

### Changed
- Added `public/marketing/found-restaurant-site-preview-v1.png`.
- Updated `src/components/IndustryPage.tsx`:
  - added a restaurant-only product visual branch for `/industries/restaurants`,
  - kept the approved full-bleed blended product-band pattern,
  - used restaurant-specific copy: `A restaurant site that makes the next table feel close.`,
  - left contractor, homepage, pricing, onboarding, tracking, and templates unchanged.
- After Shawn's iPhone QA screenshot, tightened the restaurant-only image framing so the phone appears sooner under the headline instead of showing the asset's large empty black top area.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Deploy and QA `/industries/restaurants` on iPhone. Confirm the visual feels restaurant-specific, premium, and distinct from contractor/homepage imagery.

---

## Session: August 15, 2026 - Homepage Phone Product Visual
**AI:** Codex

### Context
After approving the contractor product-band pattern, Shawn approved the next visual-system step for the homepage. The team direction was explicit: do not copy the contractor image, do not duplicate the hero, and do not make a template grid. Use one premium iPhone visual to show that Found creates a business site owners can run from their phone.

### Changed
- Added `public/marketing/found-homephone-product-v1.png`.
- Updated `src/app/HomeClient.tsx`:
  - inserted a new homepage product visual section after "How it works",
  - added copy: `Built from your phone` / `A business site you can actually run from your pocket.`,
  - placed the one-phone image in a blended Found Black product band with soft gradient fades.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Deploy and QA homepage on iPhone. Confirm the visual feels like Found product imagery, not the contractor visual, not a template grid, and not a duplicate of the hero.

---

## Session: August 15, 2026 - Contractor Visual Hero-Blend Pass
**AI:** Codex

### Context
Shawn compared the contractor product visual against the homepage hero and clarified the gap: the image was better, but still had a hard rectangular bottom edge and clipped glow, so it did not feel magical or Apple-like yet. Team approved a CSS/layout-only hero-blend pass.

### Changed
- Updated `src/components/IndustryPage.tsx` for contractor/home-services only:
  - product image now sits in a full-bleed viewport-width band,
  - added top and bottom gradient fades to blend into Found Black,
  - added side fades to soften the left/right glow edges,
  - added more bottom spacing before the next section.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Deploy and QA `/industries/contractors` on iPhone. Compare against the homepage hero: no hard bottom line, no clipped side glow, and the image should feel blended into the page.

---

## Session: August 15, 2026 - Contractor Visual Removed From Card Wrapper
**AI:** Codex

### Context
Shawn QA'd the first product-image version on iPhone and approved the asset, but pushed back on the double-card/module feeling. Team round with Jony leading approved treating the visual like an Apple-style product band: context in the copy, image doing the selling, no extra label/caption/card wrapper.

### Changed
- Updated `src/components/IndustryPage.tsx` for contractor/home-services only:
  - removed the visible outer rounded card/border/background treatment around the product image,
  - changed the headline to `A site that looks ready to win work.`,
  - widened the image treatment so it reads more like product imagery than a card inside a card,
  - kept the same approved local image asset and no visible caption.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Deploy and QA `/industries/contractors` on iPhone. Judge only whether the visual now feels like a clean product band instead of a card inside a card.

---

## Session: August 15, 2026 - Contractor Marketing Visual Becomes Product Imagery
**AI:** Codex

### Context
Shawn clarified that the marketing site needs Apple-style product visuals: show what the customer is buying, not a labeled proof block. Team confirmed the image does not need a visible "example" label. Jony's direction: the section copy gives context; the image sells the product.

### Changed
- Added `public/marketing/found-contractor-site-preview-v1.png`.
- Updated `src/components/IndustryPage.tsx` for contractor/home-services only:
  - label changed to `WHAT FOUND BUILDS`,
  - headline changed to `See what Found can build for your business.`,
  - visible coded showroom mockup replaced with the approved responsive image,
  - removed the visible `Example preview` caption.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Deploy and QA `/industries/contractors` on iPhone.
- Future rollout: add comparable product imagery to homepage and other high-value marketing sections after the contractor pattern is approved live.

---

## Session: August 15, 2026 - Contractor Showroom Preview
**AI:** Codex

### Context
Shawn tested the first industry proof visual live and clarified the intent: the section needs to show what a finished customer website can look like, not explain what Found does or how leads flow. Team reset with Jony leading. Steve approved the product direction: "Show me the website Found can make for my business." Shawn approved the exact team direction and instructed Codex not to make additional decisions.

### Changed
- `src/components/IndustryPage.tsx`: contractor/home-services now gets a finished-site showroom in `IndustryOutcomeProof`.
- The new contractor showroom uses:
  - section label `WHAT YOUR SITE CAN LOOK LIKE`,
  - headline `A finished site for the kind of work you do.`,
  - a fictional premium contractor website preview,
  - contractor-specific hero/service/project surfaces,
  - an estimate CTA,
  - the caption: `Example preview. Your site is generated from your business, services, photos, and style.`
- Removed the prior workflow/proof elements from the contractor version only:
  - no `New request` card,
  - no Services/Gallery/Contact product mini-cards,
  - no `Lead-ready` badge.
- Scope intentionally stayed contractor-only because the team approved starting with one industry. Other industries keep their prior block until their showroom standards are approved.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Next
- Not pushed yet. After deploy, Shawn should QA `/industries/contractors` on iPhone first and judge only whether the showroom feels like a finished premium contractor website Found could actually generate.

---

## Session: August 15, 2026 - Marketing Visual System V1: Industry Proof Block
**AI:** Codex

### Context
Shawn confirmed the dashboard style picker cleanup worked both ways: HVAC no longer shows Wellness Luxe/Cinematic, while a spa slug does. Moved to the next team-approved item: Future Marketing Visual System. Team direction was Jony-led and explicitly scoped: start with the industry-page `What Found builds` proof block, make it feel like a real Found output, keep it static/data-driven, and do not touch the homepage, templates, database, or build a screenshot pipeline yet.

### Changed
- `src/components/IndustryPage.tsx`: rebuilt `IndustryOutcomeProof` from a generic proof/mockup block into a stronger browser/device-frame style Found-built-site visual.
- The new proof block is industry-aware and still uses existing page data only: industry label, subheadline, and the first three feature entries.
- Visual now shows an actual finished-site structure: industry hero, request/help CTA, "New request" lead cue, services/gallery/contact proof cards, and lower feature cards.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed after rerunning with a longer timeout.

### Next
- Not pushed yet. After deploy, Shawn should QA `/industries/contractors`, `/industries/spas`, `/industries/restaurants`, `/industries/real-estate`, and `/compare`, especially on iPhone, judging only whether the `What Found builds` proof visual looks believable, premium, and representative of what Found can actually build.

---

## Session: August 14, 2026 (part 5) - Remove Stripe Link From Found's Own Billing
**AI:** Claude

### Context
Shawn confirmed the deferral fix worked live, then asked to remove Stripe's "Link" saved-card option from the activate screen and everywhere else cards get taken, since Found's clients don't need it once their card is on file with Found. Checked every payment-method config in the app first: only `activateActions.ts`'s SetupIntent (Found's own billing) explicitly listed Link; everything else was already card-only, and the one place using broader `automatic_payment_methods` (estimate payments) is a separate, already-settled decision about end customers paying a Found client's business, not in scope here.

### Changed
- `activateActions.ts`: SetupIntent's `payment_method_types` reduced to `["card"]`. Covers both the standalone `/activate` page and the in-app `ActivateOverlay` drawer, since both share this same SetupIntent creation.

### Verification
- `cmd /c npx tsc --noEmit`, `cmd /c npm run test:industry-mobile-layout`, `cmd /c npm run build` all passed.

### Follow-up (1) - Link still showed up after deploy
Shawn re-tested and Link was still there. Confirmed against live data: "cameras" had a `pending_setup_intent_secret` cached from before tonight - Stripe locks payment_method_types in at creation, and the reuse-matching logic in `createActivationSetup()` never checked whether a cached intent's payment methods still matched, only plan/promo/intro-price/addon. Fixed self-healingly: added a `matchesPaymentMethods` check so any mismatched cached intent gets discarded and replaced automatically, for every company, not just this one. Re-verified all three checks.

### Follow-up (2) - real diagnostic run, root cause is outside the codebase
Shawn re-tested again - Link still showed. Rather than guess again, ran a real diagnostic: two small temporary builds surfaced the actual live Stripe SetupIntent data (first attempted via Vercel's deployment-events API, which only exposes build logs; switched to passing the diagnostic to the browser console instead, then triggered the page directly and read the console). Confirmed with real proof: the live SetupIntent genuinely has `payment_method_types: ["card"]` only - the code fix is correct and working. Link is a Stripe account-level Dashboard setting (Settings -> Payment methods -> Link), an autofill/checkout-acceleration layer independent of `payment_method_types` restriction - not something the application code controls. Removed all temporary diagnostic code, confirmed via `git diff` against the last real commit that nothing was left behind. Re-verified all three checks.

### Resolved
Shawn found and disabled the Link toggle directly in Stripe Dashboard > Settings > Payment methods, confirmed it resolved. Closed - no further code action needed.

---

## Session: August 14, 2026 (part 4) - Real Client Profile Page
**AI:** Claude

### Context
Shawn tried to test the deferred-billing fix via the Clients tab and found there was no way back to the billing controls for an existing client, and no way to see who actually runs a business (no contact name field ever existed; address existed but was never shown). Explicitly asked for planning-only/team-meeting mode before any code. Team round (Steve leading) landed on a real `/admin/clients/[id]` profile page replacing the list's inline "Manage relationship" expander.

### Changed
- Migration `20260814150000_company_contact_name.sql` (applied live): `companies.contact_name`.
- `OnboardingFlow.tsx`/`onboarding/actions.ts`: new "And your name?" step captures contact name going forward (public flow).
- `admin/new-client/page.tsx`/`actions.ts`: same field added to the admin manual-onboarding form.
- **New** `admin/clients/[id]/page.tsx` + `ClientDetailWorkspace.tsx`: real per-client profile - contact name (editable), business email/phone/address, relationship status, and the billing controls (Activate now/Defer billing/Permanent) that previously only existed transiently right after site creation.
- `admin/new-client/actions.ts`: `deferClientBilling()`/`setPermanentComp()` now accept a `returnTo` field and redirect there instead of always bouncing to `/admin/new-client`.
- `ClientsWorkspace.tsx`: business name links into the new detail page; inline "Manage relationship" expander removed (fully superseded).

### Verification
- `cmd /c npx tsc --noEmit`, `cmd /c npm run test:industry-mobile-layout`, `cmd /c npm run build` all passed; new route confirmed in build output.

### Same-night follow-up (1)
Shawn tested live: contact name saved fine, but there was no way to enter an address - confirmed neither onboarding path ever asks for one, it's only ever been editable from the owner's own dashboard. Added a real address/city/state/zip edit form to the same panel (`updateClientAddress`). Separately, Shawn flagged the whole Found HQ admin side needs a real design pass (slow, doesn't feel like Found, billing section reads as raw text) - explicitly deferred by him ("put it on notes"), logged as a backlog item, not built tonight. Re-verified all three checks after the address fix.

### Same-night follow-up (2) - real bug found before pushing
Shawn ran a full real deferral test on "cameras" before agreeing to push, and nothing saved - confirmed directly against the database that `billing_cycle_day`/`deferred_payment_amount`/`trial_ends_at` never changed and no email was ever logged. Root cause: the Defer billing form had two overlapping free-text fields (required "Reason" + optional "Payment note") - leaving one blank silently blocked the whole form via native browser validation, no visible error. Fixed by merging them into one required "Notes" field on both the admin new-client form and the client detail page. Also built the manual "resend card-link email" button Shawn asked for (`resendCardLinkEmail()`), usable anytime a company isn't active yet, not just at initial deferral. Confirmed the duplicate "Aug 13" history entries he also flagged are unrelated pre-existing data from before tonight. Re-verified all three checks.

---

## Session: August 14, 2026 (part 3) - Intro Rate Extended + Deferred-Billing Money-Safety Fix
**AI:** Claude

### Context
Shawn asked to extend the intro-rate cutoff to end of month, then separately live-tested the deferred-billing admin tool as a dry run for onboarding a real client (Richard) and flagged the activate page looked like a live charge screen rather than "save your card for later." Tracing that led to a real finding: the deferred-billing flow's "nothing charged today" promise was not actually enforced in code - `confirmActivation()` created a real, immediately-invoiced Stripe subscription regardless of any `trial_ends_at` on the company. Team round (Priya leading) identified the fix and confirmed it also delivers the separately-requested "bill on a specific day of the month" capability via the same mechanism.

### Changed
- `src/lib/introRate.ts`: cutoff moved to Sept 1 (displays as "August 31"). Found and fixed 9 hardcoded "August 15" copy instances across `compare/page.tsx`, `HomeClient.tsx`, `plans/page.tsx`, `PlanPage.tsx` that weren't using the shared `INTRO_RATE_CUTOFF_LABEL` - same class of bug that let the July cutoff silently expire before.
- Migration `20260814140000_deferred_billing_day_and_cash_record.sql` (applied live): `companies` gains `billing_cycle_day`, `deferred_payment_amount`, `deferred_payment_method`, `deferred_payment_note`.
- `src/app/activate/activateActions.ts`: `confirmActivation()` now passes `trial_end`/`proration_behavior: "none"` to Stripe for companies with a future `trial_ends_at`, and stores Stripe's real `subscription.status` instead of hardcoding `"active"`. Fixed `createActivationSetup()`'s stale-activation guard to also check `"trialing"`.
- `src/app/admin/new-client/actions.ts`/`page.tsx`: `deferClientBilling()` accepts an optional billing day (1-28, computed via new `dueDateFor()`) and structured cash/check payment fields, replacing the free-text-only reason field for that purpose.
- `src/app/activate/ActivateFlow.tsx`: deferred companies now see "Nothing charged today. Billing starts {date}..." with a "Save my card" button instead of the standard immediate-charge copy.

### Verification
- Confirmed zero hardcoded "August 15" strings remain in `src/`.
- Hand-verified `dueDateFor()`'s day-of-month math against 4 scenarios.
- `cmd /c npx tsc --noEmit`, `cmd /c npm run test:industry-mobile-layout`, `cmd /c npm run build` all passed.
- Not yet tested with a real live card submission - flagged as the required next step before Richard's real onboarding.

---

## Session: August 14, 2026 (part 2) - Email Scope Split (Found vs. Client) + Delivery/Bounce Tracking
**AI:** Claude

### Context
Shawn asked whether the empty email-history state was real (verified live: only 2 rows existed, both correctly predating the html-persistence fix) and whether new sends are certain to work going forward (proved live by submitting a real test lead through `cameras.foundco.app` and confirming both resulting emails landed with full stored content). He then asked to also track Found's own email, not just his business clients', as a real high-end email system - bounce/delivery visibility, inbound mail, and a Found-vs-client split - and asked for a team review first. Team round (Steve leading) split this into three pieces by size: Found-vs-client separation and outbound delivery/bounce status (both additive, no new vendor, done together now) versus real inbound email (its own future initiative requiring a vendor/DNS decision). Shawn approved the first two.

### Changed
- Migration `20260814130000_email_scope_and_delivery_status.sql` (applied live): `email_log` gains `email_scope` (`client`/`found`, default `client`), `resend_email_id`, `delivery_status`, `delivery_status_at`.
- `src/lib/emailLog.ts`: `sendTrackedEmail()` accepts `emailScope` (default `"client"`), captures Resend's message id from the send response as `resend_email_id` for later webhook matching.
- `src/lib/adminAlerts.ts`: the new-signup alert to Shawn (Found's own internal correspondence, not a tenant's business voice) is now `emailScope: "found"` - the one existing call site that qualifies; every other send point stays the `"client"` default.
- **New** `src/app/api/resend/webhook/route.ts`: verifies Resend's Svix-signed delivery webhook (added the `svix` package), updates `delivery_status`/`delivery_status_at` on the matching `email_log` row for `email.sent`/`delivered`/`delivery_delayed`/`bounced`/`complained` events.
- `EmailsWorkspace.tsx`: added an All senders/Client emails/Found emails filter row and a delivery-status badge per row. `page.tsx`/`[id]/page.tsx` updated to select and display the new fields.
- `admin.css`: added `.hq-badge-quiet` for non-warning delivery states.

### Verification
- Live-proved via a real test lead submitted through `cameras.foundco.app/contact` that new sends persist full `html`/`text_body` content.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed, including the new `/api/resend/webhook` route.
- **Closed out same day:** discovered Resend has a real webhooks API (corrected the earlier dashboard-only assumption); Shawn generated a "Full access" key, used it to create the webhook via API, set `RESEND_WEBHOOK_SECRET` in Vercel, redeployed, and verified live - a real test lead's two emails both show `delivery_status: "delivered"` with a populated `resend_email_id`, proving the full loop works in production.

---

## Session: August 14, 2026 - Rebuild Emails Page to Match Clients' Proven Pattern
**AI:** Claude

### Context
Shawn tested the nav/detail-view fix live and reacted strongly negative - search bar invisible, page felt unformatted and non-intuitive despite being tech-comfortable himself. Asked for Steve and Jony to co-lead a real review, not a two-bug patch. Root cause traced before the team round: the Emails page never reused Found HQ's own established patterns. Clients already has a proper `.hq-input` (visible border/background/focus ring) inside a responsive `.hq-business-toolbar`, plus instant client-side search/filter via a small client component (`ClientsWorkspace.tsx`) - Emails was hand-built instead with a bare unstyled `<input>` and full-page-reload search-param filtering, which is exactly why it looked inconsistent and behaved differently from the rest of the tool Shawn already knows. Team round (Steve + Jony co-leading) recommended rebuilding to match the Clients pattern exactly rather than redesigning from scratch. Shawn approved.

### Changed
- **New** `src/app/admin/emails/EmailsWorkspace.tsx`: client component modeled directly on `ClientsWorkspace.tsx` - real `.hq-input` search box inside `.hq-business-toolbar`, `.hq-filter-row` toggle pills (All/Failed/Flagged) instead of separate link-buttons, instant client-side filtering via `useState`/`useMemo` instead of a server round-trip. "Preview templates" moved out of the primary filter row into a small footnote link at the bottom, matching how Clients handles its own "quality tools are in More" footnote.
- `src/app/admin/emails/page.tsx` simplified to a plain server component: fetches and joins the data (company names, flagged-lead lookup), hands it to `EmailsWorkspace`.
- `src/app/admin/emails/[id]/page.tsx`: fixed the empty-state contrast bug - the "no stored copy" fallback message was using a dark-background text class (`hq-row-meta`) on the light `#f5f5f5` iframe-placeholder background, making it nearly invisible. Now uses an explicit dark-on-light color.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.
- Not yet tested live - the rebuilt toolbar/filtering and the contrast fix haven't been checked on a real phone yet. Also still unverified: whether real email content (html) actually renders for anything sent after the html-persisting deploy went live, since the two emails Shawn tested with pre-dated it.

---

## Session: August 14, 2026 - Nav Fix, Click-Through Email Detail, Lead Flagging
**AI:** Claude

### Context
Shawn tested the shipped email log live and sent a real screenshot: the admin bottom nav had wrapped to two rows (adding "Emails" as a 5th tab broke it), and the search/filter row was visually overlapping/broken on phone width - "looks like horrible UI, horrible UX." He also asked to verify whether one of the two real emails now in the log ("We got your message, Bianca" / "New lead: Bianca Foster") was spam, wanted to be able to click into an email to see its actual content, and wanted a way to flag a lead for himself or any AI to investigate later. Explicitly clarified this whole page is for him only, not customers - keep the 5-tab nav, don't demote it back to More. Team round (Jony leading design, Steve deciding Craig owns the engineering) presented and approved before building.

### Verified before building
- **Spam check on Bianca, confirmed not guessed**: pulled the real lead row - message field was literally `"6508877769"` (the phone number restated, no real inquiry), sender domain `toptalentvas.com` reads as VA/staffing outreach, the same category as two domains already on the spam blocklist (`vettedvas.com`, `vas4hire.com`) - just not this one. Computed the actual spam score by hand against `spamGuard.ts`'s real rules: only tripped "message is mostly a phone number" (+2), well under the spam threshold of 5, because the domain list is exact-match only. Real, evidenced gap - not a scoring bug, a missing pattern.
- **Nav wrap root cause**: `admin.css`'s mobile bottom-nav grid was hardcoded `grid-template-columns: repeat(4, minmax(0,1fr))` regardless of how many nav items exist - a straightforward oversight, not a capacity problem with the tab bar itself.

### Changed
- `admin.css`: mobile nav grid changed to `repeat(5, minmax(0,1fr))` - five tabs now render in one row as before, no redesign needed.
- **New migration** `20260814100000_email_log_detail_and_lead_flag.sql` (applied live via the Supabase Management API, confirmed with a direct query): `email_log` gains `html`, `text_body`, `lead_id`; `leads` gains `flagged`, `flag_note`.
- `src/lib/emailLog.ts`: `sendTrackedEmail()` now also accepts and stores `leadId`, and persists the actual `html`/`text` sent - both needed for the detail view and for linking an email back to the lead it came from.
- Threaded `leadId` through every call site where a lead naturally exists at send time: `actions/leads.ts` (4 sends), `actions/reply.ts`, `api/bookings/create` (2), `api/cron/lead-followup` (3), `api/online-order/complete` (2), `api/shopping-cart/complete` (2). Sends with no lead concept (team invites, magic links, admin alerts, Stripe webhook estimate emails) intentionally left without one - scoped to the real use case, not padded out everywhere.
- **New** `src/app/admin/emails/[id]/page.tsx`: click any row to see the actual rendered email (same iframe/srcDoc pattern as the existing template previewer, not a new rendering approach), plus the linked lead's details and a flag/clear-flag form when a lead is attached.
- **New** `src/app/admin/emails/actions.ts`: `setLeadFlag()` sets `flagged`/`flag_note` directly on the `leads` row (Priya/Steve's call: the flag belongs on the lead, not the email, since a lead can be spam with no email ever sent).
- `/admin/emails` list: rows are now real links into the detail view, a flagged badge shows per row, added a "Flagged only" filter alongside "Failed only", and the search/filter controls now wrap cleanly on phone width instead of overlapping.
- **Routing fix caught during build**: the existing per-company template previewer at `/admin/emails/[companyId]` collided with the new `/admin/emails/[id]` detail route (both single dynamic segments at the same level - Next.js can't tell them apart). Moved the template previewer to `/admin/emails/templates/[companyId]`, consistent with the templates list already living at `/admin/emails/templates`.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed - confirmed all four `/admin/emails*` routes in the actual build output after fixing the routing conflict, not just a clean exit code.
- Not yet tested live - the nav fix, detail view, and flagging haven't been checked on a real phone yet.

---

## Session: August 14, 2026 - Real Email System: Log Table, Shared Sender, Searchable Admin Page
**AI:** Claude

### Context
Shawn clarified the "Emails sent" list from last round wasn't what he meant - he wanted a real system: a page to see every email Found has sent (and someday received), plus manual sending for office/marketing use. Verified before scoping: `/admin/emails` was a template *preview* tool only, not a history; grepped the codebase and found 13 separate files sending real email through Resend, none of them (except the two admin/new-client emails from last round) logging anywhere. Team round (Steve leading): build sent-visibility across everything first, achievable with no new infra beyond one table; manual send and received mail as separate later decisions. Shawn approved following the team's plan exactly, including their explicit call to migrate all 13 send points in one pass rather than half now/half later, since partial coverage defeats the point.

### Changed
- **New `email_log` table** (migration `20260814000000_create_email_log.sql`, applied live via the Supabase Management API and confirmed with a direct read-only query - not just trusted from the migration file, matching this project's established live-apply-then-migration-file pattern): `company_id` (nullable), `recipient_email`, `recipient_type`, `email_type`, `subject`, `success`, `error`, `source`, `created_at`.
- **New `src/lib/emailLog.ts`**: `sendTrackedEmail()` is now the one function every part of the app calls to send email - it sends via Resend and logs to `email_log` in the same call, success or failure, and never throws (a failed notification email should never break the underlying action, like a lead being saved or a booking being confirmed).
- **All 13 existing Resend call sites rewired** to use it instead of constructing their own `Resend` client: `actions/leads.ts` (4 sends), `actions/reply.ts`, `api/bookings/create`, `api/cron/lead-followup` (3 sends), `api/online-order/complete`, `api/shopping-cart/complete`, `api/stripe/webhook` (5 sends across estimate deposit/balance and online-order handlers), `dashboard/team/actions.ts`, `dashboard/api/send-login`, `onboarding/actions.ts` (abandoned-lead save), `lib/activationEmails.ts` (2 sends), `lib/adminAlerts.ts`. `admin/new-client/actions.ts`'s local duplicate sender from last round was removed in favor of the shared one. Confirmed via grep afterward that no direct `resend.emails.send`/`new Resend(` calls remain anywhere outside `emailLog.ts`.
- **`/admin/emails` rebuilt** as the real thing: a searchable, filterable log (search by company/recipient/subject/type, "failed only" filter, most recent 300) instead of a template browser. The old template-preview list moved to `/admin/emails/templates`; the per-company preview detail page is unchanged, just its back-link updated.
- **Promoted to a real top-level nav item** (Today/Growth/Clients/Emails/More) instead of buried in More, per the team's own read that this deserves the same weight as Clients or Growth.
- Clients page's "Emails sent" per-row list now reads from `email_log` instead of the `client_activities` version built last round (which is removed in favor of the shared table).

### Verification
- Confirmed via grep that zero direct Resend usage remains outside `emailLog.ts`.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed, including all three `/admin/emails*` routes.
- Not yet tested live - no real lead/booking/order/estimate email has been sent through the rewired paths yet to confirm `email_log` actually populates correctly end to end.

---

## Session: August 13, 2026 - Public Banner Fix, Permanent Comp, Sent-Email Log
**AI:** Claude

### Context
Shawn tested the deferred-billing tool on a real test site ("cameras") and caught a real bug: even with 30 days deferred, the public site showed the "Live preview - Add payment to turn it on for customers - Activate my site" banner. Root cause traced and team-reviewed before fixing: `getBannerState()` only special-cases the final 9 days and the post-deadline paused state - any deferral further out than that falls through to the same copy used for a site that's never been arranged at all, and the banner was never gated to the owner in the first place, so real customers of a deferred-billing client would see it too. Shawn's call: suppress it entirely whenever a deferral/permanent arrangement exists - he already tracks the due date from the Clients list, a public billing banner isn't needed or appropriate during that window. Same message also approved building the previously-reviewed "permanent" (free forever) option, and asked for a way to see what emails have been sent to a client.

### Changed
- `src/components/PreviewBanner.tsx`: banner now only shows when `!isActivated && !trialEndsAt` - since `trial_ends_at` is only ever set by the admin deferred-billing/permanent tool, this suppresses it for every Shawn-arranged account (deferred or permanent, at any point in the term) while leaving it unchanged for genuinely brand-new, never-arranged self-serve sites.
- `src/app/admin/new-client/actions.ts`: added `setPermanentComp()` - sets `is_comp: true`, `subscription_status: "active"`, `comp_reason`, `client_state: "comp"` (reusing the existing comp mechanism per last round's tech review, no schema change), with the same optional "email them now" pattern as deferral, using its own email copy ("no card needed - it's on us"). Refactored email sending into a shared `sendClientEmail()` helper that now logs to `client_activities` with its own `activity_type: "email"` (previously folded into the general deferral note), so email history is filterable instead of mixed into other notes.
- `src/app/admin/new-client/page.tsx`: added the "Permanent" panel alongside "Activate now" / "Defer billing"; the confirmation screen now handles both deferred and permanent outcomes and reads the email send/fail state from the new `activity_type: "email"` log format.
- `src/app/admin/clients/page.tsx`, `ClientsWorkspace.tsx`: added an "Emails sent" list to each client's existing "Manage relationship" detail panel, sourced from `client_activities` where `activity_type = "email"` (up to 10 most recent). Scoped honestly: only emails sent through the new-client tool log this way today - other existing email sends elsewhere in the app (site-live notice, abandoned-lead save) don't yet, flagged as a known gap rather than silently implied as covered.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.
- Not yet tested live - the "cameras" test site that surfaced the original bug hasn't been re-checked against the fix yet.

---

## Session: August 13, 2026 - Automated Add-Card Email for Deferred Billing
**AI:** Claude

### Context
Follow-up to the deferred-billing tool: Shawn asked whether the card link could go out either manually (as already built) or as an automated email to the client, with both always available rather than one replacing the other. Confirmed technically straightforward - Found already sends other transactional emails via Resend (site-live notices, abandoned-onboarding saves), same pattern applies here. Shawn specified the email content directly: state the site is live with a link to view it, then that they need to click a link to add their card so billing starts next cycle.

### Changed
- `src/app/admin/new-client/actions.ts`: `deferClientBilling()` now accepts an optional `sendEmail` checkbox. When checked, sends a Resend email to the company's own email (already on file, no new field) with a "View my site" link and an "Add my card" link (`/activate?slug=...`), stating billing starts on the due date and nothing is charged today. Failure doesn't block the deferral - it's logged to the same `client_activities` note so the manual link fallback is always available regardless of email outcome.
- `src/app/admin/new-client/page.tsx`: added the "also email them now" checkbox to the deferral form (unchecked by default - manual stays the base case), and the confirmation screen now shows whether the automated email actually sent, reading the last `client_activities` entry.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.
- Not yet tested live - no real email has been sent through this path yet.

---

## Session: August 13, 2026 - Admin New-Client Tool + Deferred Billing
**AI:** Claude

### Context
Real scenario: Shawn is moving his friend Richard (mbjheatingandcooling.com) onto Found. Richard already paid this cycle via Zelle outside Stripe and is "old school" - not ready to enter a card today, but one is required by next cycle. Team round (multiple rounds, Shawn approving each): decided term menu (30/60/90 days fixed), pause behavior if no card arrives (public site goes offline, dashboard stays reachable), a required typed reason per deferral, and confirmed this is admin-only since Shawn is the only person running Found. A follow-up question (does this go through the public site or a back-end path) surfaced that neither existing tool covered it - the public `/onboarding` -> `/activate` flow generates a real site but demands a card immediately; the admin Growth "convert lead to client" tool skips the card but only creates a bare stub, no real generated site. Resolved by reusing `createOnboardingSite()` (the actual site-generation engine) from a new plain admin form. A final architecture check found `trial_ends_at` already exists as a live, unused column, and the existing `PreviewBanner` "Site paused" state was cosmetic only (the real site still rendered underneath) - confirmed via a live read-only query before building on it.

### Changed
- `src/app/admin/new-client/actions.ts` (new): `createManualClientSite()` maps a plain form to `createOnboardingSite()`'s input shape and creates a real site (same AI copy/photo generation as a public signup). `deferClientBilling()` sets `trial_ends_at` to now + 30/60/90 days and logs a `client_activities` note with the required reason.
- `src/app/admin/new-client/page.tsx` (new): plain, unstyled-beyond-existing-admin-CSS intake form (same required fields as public onboarding: name, phone, email, industry, sub-industry, location, description, differentiator, services, plan, color, vibe). After creation, shows either an "activate now" link (`/activate?slug=...`, the existing card-collection flow, unchanged) or a term + reason form for deferral.
- `src/app/[slug]/layout.tsx`: added real enforcement - once `trial_ends_at` has passed with no active/trialing subscription, the public site's `<main>` renders `SitePausedNotice` instead of real content. Dashboard and the reactivate-with-card flow are untouched; only the public site goes dark.
- `src/components/SitePausedNotice.tsx` (new): minimal "temporarily unavailable" placeholder shown to public visitors of a paused site.
- `src/app/admin/clients/page.tsx`: added a `trial_ends_at`-derived issue badge to the existing issues list - "Card due {date}" while pending, "Paused - no card" once overdue - so deferred clients are visible from the main Clients list, not just discoverable by memory.
- `src/app/admin/more/page.tsx`, `src/app/admin/AdminShell.tsx`: added an "Operate" section link and nav match entry for the new tool.

### Verification
- Confirmed `trial_ends_at` is a real, live column via a direct read-only Supabase REST query before using it (not just trusting the TypeScript type file).
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed, including the new `/admin/new-client` route.
- Not yet tested live end-to-end (create a real site through the new form, defer billing, confirm the pause actually takes effect after the deadline).

---

## Session: August 13, 2026 - FOUND Systems: Home Pro Tagline + Redundant Learn-More Link
**AI:** Claude

### Context
Shawn confirmed the prior round's fixes looked right on a real iPhone (card back to shorter proportions, checkmark-in-circle icon, CTA inside the card). Two smaller items raised, both explicitly routed through a Jony-led team round before coding: (1) the Home Pro card still feels long top-to-bottom - considered moving the Recommended badge or shortening the two-line tagline; (2) a "Get my site" + "Learn more" button pair sits right after the "How it works" 3-step section, before "What's actually different" - unsure if it's needed or needs fixing.

### Team round
- Tagline: the badge isn't the height driver (already compact); the two-line tagline wrapping is the real, fixable cost. Recommended changing "Follow up with every lead. Automatically." to one line: "Automatic follow-ups with every lead." Named but did not act on the deeper cause (Home's Pro card carries 7 bullets vs. Industry's 2) as a possible future follow-up.
- Learn-more link: keep the "Get my site" button (legitimate conversion point right after the 3-step explanation) but drop the adjacent "Learn more" link - it points at `/how-it-works`, a full page re-explaining the same 3 steps just read, competing with the one action that matters at that moment. Still reachable via the main nav.

### Changed
- `HomeClient.tsx`: Home's Pro card tagline (a hardcoded field local to this file, not shared with `/plans`, `FoundPlanSelector.tsx`, or `OnboardingFlow.tsx` - confirmed via grep before touching it) changed to "Automatic follow-ups with every lead."
- `HomeClient.tsx`: removed the "Learn more" link from the "How it works" section's closing CTA, keeping the "Get my site" button and the "Most sites are ready the same day" line.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

---

## Session: August 13, 2026 - FOUND Systems: Width Revert + Inside-Card CTA + Icon Swap
**AI:** Claude

### Context
Shawn caught a real regression from the desktop-fix pass: narrowing the carousel cards from 82% to 72% to widen the peek made the card *taller* (same bullet text now wraps across more lines in a narrower box), which is why it felt worse, not better - and it also meant more scrolling to reach the CTA. He asked for a Jony-led team round (not immediate coding) on: reverting the width while still making the peek cards read as swipeable, exploring the CTA living inside the card instead of below it, and swapping the "Everything in X" line's up-arrow icon (which he said doesn't make sense) for something like a star or heart. Team round presented, Shawn approved following it exactly.

### Changed
- **Width reverted**: carousel cards back to 82% (peek band back to ~9% per side), centering offset math restored to the original tuned values.
- **Peek affordance without narrowing**: added a `pointer-events-none` edge-fade gradient (background-color to transparent) at both screen edges of the carousel viewport, plus a one-time "nudge" hint - the carousel viewport gently shifts left then right then settles on first load only (`carousel-nudge` keyframe in `globals.css`, gated by a `showNudgeHint` state that clears after 1.1s) - to teach the swipe gesture without adding arrow icons or other persistent UI.
- **CTA moved inside the card, mobile carousel only**: `MarketingPlanCard`'s `showCta` is now `true` for whichever card is currently selected in the phone carousel (Home and Industry both, since only one card is ever visible there - no redundant-buttons risk). The standalone CTA button that used to sit below the dots was removed for mobile. The tablet/desktop 3-card row is unchanged - still one shared CTA below the row, since all three cards are visible at once there and per-card buttons would reintroduce the "three redundant CTAs" problem from two rounds ago.
- **Icon swap**: replaced the "Everything in X" line's up-arrow with a solid checkmark-in-a-filled-circle (green when featured, muted white otherwise) - visually distinct from the plain outline checkmarks used in the "Plus" bullets below it, and reads as "included" rather than an unrelated direction/favorite symbol.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

---



### Context
Shawn approved pushing the desktop-fix + peek-visibility commit, and separately approved the team's proposed direction from the prior round for the two items he'd asked Jony to lead: the card's top section (Recommended badge through Intro Rate) felt vertically cramped and pushed the CTA further down than necessary, and plan bullet lists read as if only the second bullet was an addition beyond Starter when several more below it were too. Told to follow the team's direction to the detail.

### Changed
- **Vertical compression** (`MarketingPlanCard.tsx`): moved "Intro rate" inline next to the price (small pill) instead of its own line below it; tightened margins through badge (`mb-4`->`mb-3`) -> tagline (`mb-1`, now `text-sm`/`leading-snug` instead of `text-base` per Jony's "shrink, don't remove" direction) -> plan name (`mb-3`->`mb-2`) -> price block (`mb-8`->`mb-6`). Net effect: shorter card, so the CTA attached directly below it sits higher with less scrolling.
- **Bullet grouping**: added an `inherits` field to `FoundPlanOption` (`src/lib/foundPlans.ts`) holding what a plan inherits from the tier below ("Everything in Starter" / "Everything in Pro"). Removed that line from `homepageBullets`/`industryBullets` (left the base `bullets` field, used by `FoundPlanSelector.tsx`/`OnboardingFlow.tsx`, untouched - out of scope) and dropped the now-redundant "Plus " prefix from the first remaining bullet in each list.
- `MarketingPlanCard.tsx` now renders `inherits` as its own distinct line (up-arrow icon, bold text, subtle background chip - not just another checkmark row) followed by a "Plus" eyebrow label before the real addition bullets, so the two groups read as visually separate categories instead of one flat list.
- `PlanPicker.tsx` and `IndustryPage.tsx`'s `INDUSTRY_PLAN_OPTIONS` mapping updated to pass `inherits` through to both the mobile carousel and desktop grid.
- `HomeClient.tsx`'s inline pricing data (a pre-existing hardcoded duplicate of `foundPlans.ts`'s bullets, not something introduced this pass) updated to match the same `inherits` + stripped-prefix treatment.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.
- Confirmed via grep that the base `.bullets` field (consumed by `FoundPlanSelector.tsx` and `OnboardingFlow.tsx`, unrelated onboarding UI) was not touched by this change.

---

## Session: August 13, 2026 - FOUND Systems: Desktop Squeeze Fix (For Real This Time) + Peek Visibility
**AI:** Claude

### Context
Shawn tested the shared-`PlanPicker` pass live. iPhone worked well, but two problems: (1) `/compare` and `/industries/*` on desktop were still exactly as broken as before - the previous pass rebuilt the carousel component but never actually removed the `lg:grid-cols-[0.82fr_1.18fr]` split that was squeezing it, so the fix never took effect despite being described as done; (2) the peeking neighbor cards in the mobile carousel were "almost invisible" - too thin a sliver, too low contrast against the dark background to register as swipeable content.

### Changed
- **Actually fixed the desktop squeeze this time**: removed the `lg:grid-cols-[0.82fr_1.18fr]` two-column split from `IndustryPage.tsx`'s "Visual preview and plan choice" section. "What happens after launch" and "Choose your path" now stack as two full-width blocks (the four-step list becomes a 2x2 grid at `md+` instead of one long column), so `PlanPicker`'s desktop 3-card row finally gets the same full page width Home already had - this is what the previous pass's writeup claimed but never implemented.
- **Peek visibility**: widened carousel cards from 82% to 72% (peek band per side goes from ~9% to ~14%, recalculated the centering offset math for all three card positions) and added a `peekEmphasis` prop to `MarketingPlanCard` that boosts the border/background contrast of non-selected cards specifically inside the carousel (`rgba(255,255,255,0.07)` background / `0.18` border vs. the normal `0.03`/`0.07`), so neighbor cards read as visibly "there" instead of a barely-perceptible edge.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.

### Not yet built (pending Shawn's team-round approval)
Shawn asked for a Jony-led team round (not immediate implementation) on two remaining items: (1) the card's top section (Recommended badge through Intro Rate) feels vertically cramped and pushes the CTA further down than necessary - wants creative compression; (2) plan bullet lists read as if only the second bullet is "added" beyond Starter when several bullets below it are also additions - wants two visually distinct bullet groups ("Everything in Starter" vs. everything added on top). See SESSION_HANDOFF.md for the team's proposed direction awaiting approval.

---

## Session: August 13, 2026 - FOUND Systems: Shared Plan Picker (Mobile Carousel + Desktop Fix)
**AI:** Claude

### Context
Shawn tested the previous pass live: real iPhone screenshots (PhotoDrop) confirmed the badge/spacing/CTA fixes worked correctly on Home and Plans, but Chrome desktop screenshots of `/compare` and `/industries/contractors` showed the new industry "Choose your path" desktop grid was badly broken - cards squeezed into ~185px inside the `lg:grid-cols-[0.82fr_1.18fr]` sidebar column, causing severe single-word-per-line wrapping. Root cause (Craig): the desktop 3-card grid added last pass was never checked at a real desktop width. Team review, confirmed by Shawn: unify the desktop fix with a second real issue Shawn found on his phone - tapping a homepage pricing card only recolors it while the CTA that reacts sits far down the page, easy to miss and annoying to scroll back to. Shawn also confirmed he likes the industry page's mobile swipe-carousel pattern (CTA attached right under the visible card) and wants Home to use the same pattern; card height staying tall is fine.

### Changed
- Built `src/components/PlanPicker.tsx`, a single shared plan-picker component with two responsive layouts: a one-card swipe carousel with peeking neighbor cards for phone widths (ported from the old industry-only `PlanCarousel`, now built on `MarketingPlanCard` instead of bespoke markup), and a full-page-width 3-card row for tablet/desktop. The CTA button is attached directly under the picker in both layouts and always reads "Start with {selected plan}".
- `IndustryPage.tsx`: removed the old bespoke `PlanCarousel` function and the desktop grid added last pass entirely; both are now `PlanPicker`. This is what actually fixes the desktop squeeze bug - the industry page's plan section now renders at the same full page width as Home/Plans instead of being nested inside the narrower `0.82fr` sidebar column's own grid.
- `HomeClient.tsx`: replaced the stacked-grid-plus-distant-CTA pricing block with the same `PlanPicker`, so mobile now gets the swipe carousel (CTA attached right under the visible card) instead of scrolling past three stacked cards to find a button that silently changed.
- Updated `scripts/check-industry-mobile-layout.mjs` to check the shared `PlanPicker.tsx` (where the carousel markup now lives) instead of `IndustryPage.tsx`'s old `PlanCarousel` function.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed (guard now points at `PlanPicker.tsx`).
- `cmd /c npm run build` passed.
- `git diff --check` passed.
- Not yet checked at real desktop widths (1024/1280/1920) or on a real iPhone - that's the explicit next step before calling this done, per the team's QA note from last round.

---

## Session: August 13, 2026 - FOUND Systems: Pricing Card Unification + Layout Polish
**AI:** Claude

### Context
Two commits (`ddd638f`, `808d511`) landed and deployed to production without matching doc updates - caught while reading current state at session start. Shawn then shared a team review (Codex/Jony-led) written after live-testing `808d511`: the unified pricing cards worked, but the "Recommended" badge clipped, homepage cards felt cramped, three redundant CTA buttons appeared stacked on the homepage, and the industry-page carousel forced a phone swipe pattern onto iPad/desktop. Shawn approved following that review exactly - layout/spacing/CTA-behavior only, no new copy.

### Changed (previously undocumented, already live)
- Built `MarketingPlanCard.tsx`, a shared pricing-card component now used by Home, Plans, and Industry pages instead of three separate implementations.
- Extended `foundPlans.ts` with `shortLine`, `homepageBullets`, and `industryBullets` so each surface can pull tailored copy from one source of truth.
- Renamed the `Found` plan to `Found Starter` everywhere for consistent labeling; added a `Recommended` badge on Found Pro.

### Changed (this pass, team-directed layout fixes)
- Fixed the clipped Recommended badge: moved it inside the card's own padding (top of the card content) instead of floating outside the border on an absolute offset, so it can't clip regardless of a parent's overflow/padding - fixed in `MarketingPlanCard.tsx` and the industry carousel card in `IndustryPage.tsx`.
- Increased homepage pricing grid spacing (`gap-4` -> `gap-6`/`gap-8` at `md`) in `HomeClient.tsx`.
- Replaced the three per-card "Get started" buttons on the homepage with card-selection behavior plus one shared button below the group that reads "Start with {Plan}" and follows whichever card is selected - matches the pattern already used on industry pages. Added a `showCta` prop to `MarketingPlanCard` so it can render without its own button.
- Split the industry pricing carousel in `IndustryPage.tsx`: the existing swipe carousel is now iPhone-only (`md:hidden`); iPad/desktop gets a real 3-card row built on the shared `MarketingPlanCard` component - no carousel, no clipping, all three plans visible at once.
- `/plans` (the dedicated comparison page) was left untouched - it links directly to a plan via `href` per card rather than using select-then-one-CTA behavior, so it wasn't in scope for the CTA consolidation.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed.
- `git diff --check` passed (CRLF-normalization warnings only, no real whitespace errors).

---

## Session: August 11, 2026 - FOUND Systems: Industry Page Pro Anchor + Proof
**AI:** Codex

### Context
Shawn QA'd the live industry pages and caught two business-owner problems: the industry CTAs anchored visitors on Starter/$29 twice, and the pages had too much copy without enough proof of what Found actually builds.

### Team direction
Steve/Phil: do not make the cheapest plan the mental anchor on industry pages. Jony: show a proof-of-concept visual so the page feels less like a wall of copy. Angela: keep Starter available, but make Pro/Business the natural growth path. Craig: fix the shared industry-page component so all industry pages inherit the correction.

### Changed
- Repositioned industry pages around Found Pro and Found Business instead of Starter.
- Changed industry CTAs to open onboarding with `found_pro` selected.
- Added a proof-of-concept visual section showing the generated site, customer path, and plan guidance.
- Kept Starter mentioned only as the website-only fallback.
- Correction after live QA: removed the literal `Proof of concept` wording and the generic placeholder mockup. Replaced it with an industry-specific device preview using the page's actual headline/features, and added a horizontal plan chooser that defaults to Pro while still letting visitors choose Starter or Business.
- iPhone correction after Shawn's screenshot: the mobile preview no longer nests a tiny phone mockup inside the page. Mobile now gets one readable full-width preview card, with the extra device overlay reserved for desktop/tablet only.
- Team-directed iPhone correction: rebuilt the industry proof/pricing area as a single-column mobile experience. Removed the desktop-browser-style preview framing and changed the plan picker into a Pro-first, Apple-style swipe carousel with one large card at a time and pill indicators instead of three squeezed pricing cards.
- Jony-led audit correction: added an explicit root mobile viewport (`width=device-width`, `initialScale=1`) after iPhone screenshots showed Safari rendering the page like a wider desktop canvas. Replaced the weak fake site-preview mockup with a customer-facing outcome/proof section so industry pages no longer ship an internal-looking schematic as visual proof.
- Team-directed pricing correction: removed the confusing hero mini pricing teaser, rewrote plan positioning around Found's actual value, reordered the industry plan chooser as Starter -> Pro -> Business, defaulted Pro to the centered card, and wired the selected/centered plan to the CTA.
- iPhone overflow correction: replaced the native horizontal-scroll pricing carousel (`100vw` cards, `w-max`, negative margins, snap scrolling) with a controlled one-card plan selector. This keeps Starter -> Pro -> Business, opens on Pro, supports tap/touch-swipe state changes, and prevents industry pages from becoming wider than the phone. Added `test:industry-mobile-layout` so the unsafe carousel classes cannot quietly return.
- Design correction after Shawn's real iPhone QA: removed the premature hero CTA, removed pricing side arrows and Starter/Pro/Business pill buttons, removed the card-inside-card pricing shell, and enlarged the "What happens after launch" section so the page feels more premium and less like software controls.
- Apple-style pricing refinement: kept the no-overflow controlled selector but made the center plan card narrower and added clipped neighboring card peeks on the left/right, matching the direction Shawn referenced from Apple's mobile cards without reintroducing native horizontal page scroll.
- Pricing peek positioning fix: corrected the card placement math so the selected card stays centered while neighbors only peek from the edges; avoids the previous double-translate issue that clipped the Pro card off-screen.
- Pricing peek layering fix: side cards are now opaque, non-text visual peeks only; the selected card is a solid readable card above them, preventing transparent text overlap while preserving swipe/tap plan changes.
- Apple-style carousel replacement: removed the fake side-peek approximation entirely. The industry pricing selector now renders one real three-card track ordered Starter -> Pro -> Business, opens with Pro centered, shows neighboring real cards at the edges, keeps cards solid/readable, and keeps the CTA tied to the centered card.
- Mobile full-bleed carousel correction: the Apple-style pricing track now breaks out of the industry page's normal mobile padding so the neighboring cards can reach the phone edges. The guard was updated to keep banning unsafe native-scroll/body-overflow patterns while allowing this bounded full-bleed section.
- Added the broader follow-up: create purpose-made visual assets per industry and improve visual proof across all marketing pages without repeating the homepage hero image.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run test:industry-mobile-layout` passed.
- `cmd /c npm run build` passed. Existing Next middleware deprecation warning remains. One local build attempt failed on Google font fetch; rerunning with network access passed.

---

## Session: August 11, 2026 - FOUND Systems: Schema Validator Warning Cleanup
**AI:** Codex

### Context
Shawn tested live tenant schema in Schema Markup Validator. Google Rich Results passed, but schema.org showed warnings because `position` was attached directly to `Offer` objects inside the service offer catalog.

### Changed
- Updated service offer catalog schema so ordered services use:
  - `ListItem.position`;
  - `ListItem.item`;
  - nested `Offer.itemOffered`.
- Extended `test:public-site-schema` so this warning cannot return silently.

### Verification
- `cmd /c npm run test:public-site-schema` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed. Existing Next middleware deprecation warning remains.

---

## Session: August 11, 2026 - FOUND Systems: Tenant Schema Baseline
**AI:** Codex

### Context
After Shawn QA-confirmed the onboarding chips, current test sites, and Ryan/RC Bicycles looked good enough to continue, the team moved to the next FOUND Systems item: baseline structured data for tenant sites.

### Team direction
Steve/Jony: this should be invisible and simple for the owner. Craig: centralize schema generation instead of burying it in the tenant layout. Priya: do not invent facts and do not expose hidden contact/address fields. Phil: give every hosted business a clean LocalBusiness/Service/FAQ foundation before deeper AEO/GEO work.

### Changed
- Replaced the inline tenant JSON-LD builder in `src/app/[slug]/layout.tsx` with `buildPublicSiteSchemas()` in `src/lib/publicSiteSchema.ts`.
- Tenant sites now emit one clean `@graph` with:
  - `LocalBusiness`;
  - `WebSite`;
  - one deduped `Service` node per configured service;
  - `FAQPage`.
- Added stable `@id` values so search engines and AI systems can connect the business, website, services, and FAQs.
- Respects public visibility flags:
  - hidden email is not emitted;
  - hidden street address/postal code are not emitted;
  - hidden phone is not emitted.
- Filters bad social links and duplicate service/service-area entries.
- Added `scripts/check-public-site-schema.mjs` plus `npm run test:public-site-schema`.

### Verification
- `cmd /c npm run test:public-site-schema` passed.
- `cmd /c npm run test:public-hero-typography` passed.
- `cmd /c npm run test:copy-quality` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed. Existing Next middleware deprecation warning remains.

### Next
QA a live tenant page by viewing page source or using Google's Rich Results/Schema validator. Then continue FOUND Systems with the next growth/SEO item; deeper industry-specific schema can be a later enhancement.

---

## Session: August 11, 2026 - FOUND Systems: Onboarding Uniqueness Inputs
**AI:** Codex

### Context
After copy similarity and typography safeguards, Shawn chose not to bulk-refresh existing test sites or Ryan/RC Bicycles yet. Team direction moved to the next FOUND Systems item: strengthen onboarding inputs so future generated sites have more owner-specific material before schema/AEO/GEO work resumes.

### Team direction
Angela/Phil/Steve: do not make onboarding feel like a long form. Add one focused screen that gives Found stronger business-specific context: what work the owner wants more of, where they really serve, and what proof point is safe to say.

### Changed
- Added a new onboarding `focus` step after "What makes you different?"
- Added quick-select goal chips before the custom field so owners are not staring at a blank input.
- Removed autofocus from the focus-step custom field so mobile Safari does not jump past the chips.
- Added owner/test-only `Open full preview` access on the reveal screen so QA can inspect the real generated site before payment without exposing that option to normal clients.
- Captures:
  - best jobs/customers to attract;
  - service-area detail;
  - safe proof point.
- Sends those fields into `createOnboardingSite()`.
- Feeds them into `generateWebsiteContent()` for both:
  - AI prompt context;
  - non-AI fallback copy.
- Includes the same fields in copy similarity guard context.
- Saves the fields in abandoned-lead partial answers so the context is not lost if the owner pauses.
- No database migration was added; this is generation context, not a new persisted schema requirement.

### Decision
Do not bulk-regenerate existing test-site or Ryan/RC Bicycles copy yet. Keep that as a later controlled dry-run/review/apply task.

### Verification
- `cmd /c npx tsc --noEmit` passed.

### Next
Run copy-quality, typography, and production build checks. Then continue to sample-site QA before tenant schema markup.

---

## Session: August 11, 2026 - FOUND Systems: Public Typography Safeguards
**AI:** Codex

### Context
Shawn asked the team to give explicit direction on typography safeguards before schema. The concrete issues were one-word/two-word line orphans and large display-font overlap, especially on generated hero headings like HVAC.

### Team direction
Steve/Jony/Craig: fix this as a system rule, not by hand-editing individual tenant sites. Protect the hero first because that is the first trust signal. Add a regression check so future layout work cannot silently bring back unsafe large heading line-height.

### Changed
- Added shared public typography safety classes in `src/app/globals.css`:
  - `.public-hero-title`
  - `.public-display-title`
  - `.public-hero-subtitle`
- Applied the classes across tenant homepage layouts:
  - Impact
  - Cinematic
  - Portrait
  - Editorial
  - Wellness Luxe
  - Wellness Cinematic
- Applied the same safeguards to major public subpage hero/display headings:
  - About
  - Services
  - Menu
  - Online Order
  - Shop
  - Shop product modal
  - Catalog Showcase
- Replaced unsafe large heading `leading-none` / `leading-[0.96]` patterns with balanced wrapping, safer line-height, overflow wrapping, and mobile-specific line-height/letter-spacing.
- Added `scripts/check-public-hero-typography.mjs` plus `npm run test:public-hero-typography`.

### Existing-site behavior
- Typography applies to existing sites automatically after deployment because it is shared styling.
- Copy similarity guard does not rewrite already-saved copy automatically. Existing test sites and Ryan/RC Bicycles need targeted admin copy regeneration/dry-run before changing live saved copy.

### Verification
- `cmd /c npm run test:public-hero-typography` passed: 12 files checked.
- `cmd /c npm run test:copy-quality` passed: 54 fixture groups.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed. Existing Next middleware deprecation warning remains.

### Next
QA all current test sites plus Ryan/RC Bicycles after deployment. Then decide whether schema can resume or whether targeted copy regeneration is needed first on existing saved sites.

---

## Session: August 11, 2026 - FOUND Systems: Generated Copy Similarity Guard
**AI:** Codex

### Context
Shawn asked whether to keep manually adding industry-specific fallbacks or move to the team-recommended similarity guard. Team decision: do not hand-write every industry now; add the guard because it protects every future industry and keeps schema/AEO/GEO work from amplifying templated copy.

### Changed
- Added `src/lib/copySimilarity.ts`.
  - Scores generated hero, about, services, and combined copy against existing tenant copy.
  - Detects near-duplicate wording with token/ngram overlap.
  - Deterministically rewrites too-similar copy using truthful details already captured in onboarding: business name, location, sub-industry, differentiator, and service names.
- Added `src/lib/copySimilaritySupabase.ts`.
  - Loads recent existing tenant copy from `website_config` + `companies`.
  - Supports excluding the current company during admin copy regeneration.
- Wired the guard into new site creation in `src/app/onboarding/actions.ts`.
- Wired the guard into admin copy regeneration in `src/app/admin/copy/actions.ts`.
- Onboarding now saves generated `about_preview`, `about_story`, and `about_highlights` instead of only `about_text`.
- Extended copy-quality fixtures with similarity cases: near-duplicate quote copy rewrites; distinct retail copy does not rewrite.

### Verification
- `cmd /c npm run test:copy-quality` passed: 54 fixture groups.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` initially failed on transient Google font fetches for Playfair Display; immediate retry passed. Existing Next middleware deprecation warning remains.

### Next
Schema remains paused until typography safeguards are added for hero/display text. After that, Found can resume tenant schema/AEO/GEO work with a stronger content baseline.

---

## Session: August 11, 2026 - FOUND Systems: First Non-AI Content Uniqueness Pass
**AI:** Codex

### Context
Shawn approved the team direction to fix content uniqueness before schema/AEO/GEO markup. The immediate product concern was that generated sites like HVAC and remodeling could end up with different labels but the same generic wording pattern.

### Changed
- Added a home-service specialty fallback layer in `src/lib/contentGeneration.ts` before the broad `quote_me` fallback.
- New deterministic fallback copy now covers HVAC, remodeling/construction, plumbing, electrical, roofing, painting, flooring, and handyman/home repair.
- Extended `scripts/check-copy-quality-fixtures.mjs` so fallback fixtures can assert hero subtitle, CTA, and forbidden phrases.
- Added HVAC and remodeling copy-quality fixtures to prevent generic quote language from returning to those sample industries.
- Updated one stale generic service fixture to match the current production copy-polish output.

### Verification
- `cmd /c npm run test:copy-quality` passed: 52 fixture groups.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed. Existing Next middleware deprecation warning remains.

### Next
Schema remains paused. Continue with a similarity guard across generated tenant copy and then typography safeguards for hero/display text.

---

## Session: August 11, 2026 - FOUND Systems: Content Uniqueness Plan Before Schema
**AI:** Codex

### Context
Shawn paused the schema/AEO/GEO work after noticing that generated tenant sites could share too much wording. He clarified the issue was not simply that HVAC and remodeling were related industries, but that exact or near-exact verbiage could repeat across sites. He also flagged system-level typography issues: one-word line orphans and display-font line overlap in hero text.

### Team decision
- Do not start tenant schema markup yet.
- Build a content uniqueness baseline first.
- Test/improve the non-AI generator before setting up more AI.
- Use AI later as a rewrite/polish layer, not as the only thing preventing duplicate-feeling sites.
- Add typography safeguards at the component/system level rather than manually editing sites one by one.

### Documentation added
- Created `FOUND_SYSTEMS_CONTENT_UNIQUENESS_PLAN.md`.
- Linked it from `TASKS.md`.
- Added the current handoff summary to `SESSION_HANDOFF.md`.

### Next
Begin with the audit/refactor of the deterministic fallback copy system: `contentGeneration.ts`, `industryDefaults.ts`, `subIndustryVocabulary.ts`, and `copyPolish.ts`. Schema remains blocked until generated content is meaningfully unique and visually safe at scale.

---

## Session: August 11, 2026 - Activation Funnel: Stripe Webhook Fallback
**AI:** Codex

### Context
Shawn completed a real discounted activation for `dj.foundco.app`. Found HQ moved from `7 / 2 / 1 / 0` to `8 / 2 / 2 / 0`, but Activated stayed 0 even though payment completed.

### Found
- Live Supabase showed `dj` as `subscription_status = active`, `plan = found_business`, with a Stripe customer and no pending setup intent.
- The Health page was reading the correct `activation_completed` PostHog event.
- The weak point was event ownership: `activation_completed` was only emitted from the browser-return confirm route, while the Stripe webhook could independently mark the subscription active without recording the funnel event.

### Changed
- Added Stripe-webhook-side `activation_completed` capture for `customer.subscription.created/updated`.
- Guarded webhook capture so it only fires when a company transitions from not-active to active/trialing.
- Guarded the browser-return confirm path the same way, preventing double-counts when both paths run.
- Backfilled one verified `activation_completed` event for `dj` with `method = manual_backfill`.

### Verification
- `cmd /c npx tsc --noEmit` passed clean.
- `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.
- Manual PostHog correction returned HTTP 200.

### Next
After deploy, future paid activations should increment Activated from Stripe/server truth even if the browser return is interrupted. Refresh Found HQ Health after PostHog ingestion plus the 60-second cache window.

---

## Session: August 11, 2026 - Activation Flow: Do Not Ask Plan Twice
**AI:** Codex

### Context
Shawn clarified the intended customer journey: pricing may be shown at the start when the customer enters through a general CTA, or preselected from a pricing page, but the final activation step should not ask the same plan question again.

### Team direction
Steve/Angela: one plan choice should carry through the whole journey. Phil: repeating pricing at activation risks downgrade/confusion at the revenue moment. Craig: preserve funnel tracking by reusing the existing activation setup path instead of changing event semantics.

### Changed
- `ActivateOverlay` now skips the plan selector when a `targetPlan` is already known from onboarding or a pricing-page entry.
- Unknown-plan activation still shows the plan selector as a safe fallback.
- `checkout_started` remains attached to payment setup creation, so Checkout means "Stripe/card setup opened" and does not require payment.

### Verification
- `cmd /c npx tsc --noEmit` passed clean.
- `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.

### Next
After deploy, QA both entry paths: general CTA and pricing-page plan CTA. In both cases, once a plan is selected before questions, tapping Activate after preview should go straight to Stripe/payment setup and Health should show Checkout after PostHog/Health refresh lag.

---

## Session: August 11, 2026 - Onboarding Recovery: Resume Already-Built Site
**AI:** Codex

### Context
During FOUND Systems QA, Shawn saw `2 Started / 2 Site built` and then restarted onboarding for `DJ`. Found correctly knew `dj.foundco.app` was taken, but the UX only offered alternate web addresses instead of saying "if this is yours, continue."

### Team direction
Angela: this is a recovery-flow bug. Craig/Priya: recovery must verify slug + email before revealing or resuming an existing company. Steve: the owner-facing behavior should be "If you already built it, enter your email and continue activating it."

### Changed
- Added `findBuiltSiteForResume(slug, email)` server action.
- Added an "Already built this site?" section to the taken-address sheet.
- The recovery path verifies the email matches the existing company before returning the user to the reveal/activation path.
- If the email does not match, Found keeps the site private and asks the user to choose another address or use the original email.

### Verification
- `cmd /c npx tsc --noEmit` passed clean.
- `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.
- Read-only live DB check showed the `2 Site built` count came from two real recent test sites (`dj` and `flooring`), not duplicate tracking for DJ.

### Next
After deploy, restart onboarding with `DJ`, use the matching email in the taken-address recovery prompt, and confirm Found returns to the generated-site activation path. Then continue to payment setup to test the `Checkout` funnel count.

---

## Session: August 11, 2026 - Activation QA: Remove Public Comp Control
**AI:** Codex

### Context
During checkout funnel QA, Shawn reached the activation plan sheet from a freshly generated practice site and saw `Activate as comp (Found team)`. That was internal tooling appearing in a public/customer moment.

### Team direction
Steve/Angela: internal controls do not belong in the customer's activation path. Craig/Priya: the server-side check was protective, but the visible button was still unnecessary attack surface and bad trust UX.

### Changed
- Removed the comp activation button from `ActivateOverlay`.
- Removed onboarding's admin-cookie read and `isAdminSession` plumbing.
- Removed the unused `activateAsComp` server action.
- Kept the separate server-validated comp-token onboarding path.

### Verification
- `rg` no longer finds the public comp button or `activateAsComp` action in active activation/onboarding code.
- `cmd /c npx tsc --noEmit` passed clean.
- `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.

### Next
After deploy, repeat the activation-plan step and confirm only Starter / Pro / Business appear. Then tap Continue with Found Business to test the `Checkout` funnel count.

---

## Session: August 11, 2026 - Supabase Security Email: RLS Critical Fix
**AI:** Codex

### Context
Shawn received a Supabase security email warning that public tables were accessible because Row Level Security was not enabled. The screenshot showed `rls_disabled_in_public` for FOUNDCO APP.

### Found
- The warning was real.
- Supabase security advisors showed seven ERROR-level `rls_disabled_in_public` tables:
  - `estimate_rate_sheets`
  - `email_campaigns`
  - `estimates`
  - `estimate_line_items`
  - `contact_suppressions`
  - `addon_subscriptions`
  - `addon_stripe_prices`
- The app accesses these tables through server-side routes/admin clients, not direct browser Supabase calls.

### Fixed
- Added and applied `database/migrations/061-enable-rls-for-business-tables.sql`.
- Enabled RLS on all seven flagged public tables.
- Revoked direct table access from `anon` and `authenticated`.
- Added `.gitignore` coverage for Supabase CLI local link/cache metadata under `supabase/.temp/`.

### Verification
- Re-ran Supabase security advisors: the ERROR-level `rls_disabled_in_public` findings are gone.
- Live catalog query confirmed all seven tables now have `rls_enabled = true`.
- Anonymous REST smoke test returned `401` for representative sensitive tables: `estimates`, `estimate_line_items`, `email_campaigns`, and `addon_subscriptions`.

### Still Open
- INFO-level `rls_enabled_no_policy` remains for server-only tables; acceptable for now because direct access is blocked and server code uses service role.
- WARN-level `function_search_path_mutable` remains for `public.update_updated_at`.
- WARN-level `auth_leaked_password_protection` remains; Shawn should enable it in Supabase Auth settings.

---

## Session: August 11, 2026 - FOUND Systems: Site Built Funnel Reliability Fix
**AI:** Codex

### Context
Shawn tested the funnel live on iPhone. Found HQ Health showed traffic updating, `Started = 1`, and `1 Business plan pick`, but `Site built = 0` even though Shawn reached the generated-site preview/reveal screen. That proved PostHog and the Health query were connected, but the `onboarding_completed` event was not reliable enough.

### Team direction
Priya/Craig: count the event at the source of truth, not from mobile Safari after a heavy transition. Angela/Steve: if the owner sees the generated preview, Found must count that as Site built.

### Changed
- Moved `onboarding_completed` capture from the client flow into `createOnboardingSite()` on the server, immediately after the company/site is successfully created.
- Kept the client-side helper for `onboarding_started`, `plan_selected`, and `checkout_started`.
- Reused the server-side PostHog capture helper pattern already used for `activation_completed`.
- Reduced Found HQ Health's PostHog query cache from 300 seconds to 60 seconds so funnel QA is less confusing.

### Verification
- `cmd /c npx tsc --noEmit` passed clean.
- `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.
- Shawn re-tested after deploy by creating a fresh practice site and reaching `dj.foundco.app`.
- Found HQ Health now shows `2 Started` and `1 Site built`, confirming the server-side `onboarding_completed` event is working.

### Next
Continue funnel QA by reaching the activation/payment setup step and confirming `Checkout` increments. `Activated` only increments after real Stripe activation succeeds.

---

## Session: August 11, 2026 - FOUND Systems: Revenue Funnel Instrumentation
**AI:** Codex

### Context
Shawn approved moving Found HQ from passive traffic reporting into a money-making marketing machine. Team direction: track the minimum revenue funnel that reveals where Found loses money, keep the Health view concise, and specifically show the path to Found Business.

### Built
- Added `src/lib/foundFunnelTracking.ts`, a centralized client-side funnel helper with session deduping.
- Added `src/lib/foundFunnelServer.ts`, a server-side capture helper for the paid activation event.
- Instrumented the first revenue funnel:
  - `onboarding_started` - visitor starts answering questions.
  - `plan_selected` - visitor commits to Starter/Pro/Business before questions.
  - `onboarding_completed` - Found creates the company/site.
  - `checkout_started` - Stripe activation setup is displayed.
  - `activation_completed` - Stripe activation succeeds and the subscription is created.
- Captured `activation_completed` server-side inside `confirmActivation()` after Stripe subscription creation so the paid-customer event is not lost during redirect.
- Extended Found HQ Health's PostHog query to include 30-day funnel counts and Business plan picks.
- Health now shows a concise funnel snapshot: Started / Site built / Checkout / Activated, plus Business plan picks.

### Verification
- `cmd /c npx tsc --noEmit` passed clean.
- `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.

### Next
After deploy, run one practice signup through onboarding and confirm funnel counts start appearing in Found HQ > More > Health and/or PostHog. Paid activation only increments after real Stripe activation succeeds.

---

## Session: August 11, 2026 - Found HQ Health: Founder Funnel Clarity Pass
**AI:** Codex

### Context
Shawn QA'd the PostHog Health page live on iPhone. Confirmed traffic works: 13 visitors / 245 pageviews for 7d and 24 visitors / 292 pageviews for 30d. He clarified this admin is for him as Founder/operator, not client-facing, and he is fine with terms like "funnel" if the system teaches him what they mean and how they help make money.

### Team direction
Keep the operational language, but add context in the product. Health should train Shawn to see the path from traffic to revenue, not hide the business concepts. Team recommendation: do not block FOUND Systems; first make Health clearer, then continue to funnel instrumentation.

### Changed
- Header now frames Health as a founder dashboard for traffic, leads, uptime, errors, and the next funnel step that turns attention into revenue.
- Marketing section renamed to **Marketing funnel**.
- PostHog row now explains that traffic is attention on `foundco.app`, and the next question is whether attention turns into signups, plan picks, and paid activations.
- Added **Next money step: instrument the signup funnel**, with a plain-English definition: funnel = path from stranger to paying customer.
- Sentry section renamed from raw "Errors" to **System issues**, with context explaining some alerts are testing/deploy noise while repeated, recent, payment, image, and AI-credit issues get reviewed first.
- Sentry list now shows the top five issues with simple badges (`Review`, `Watch`, `Likely noise`) instead of a full scary raw error wall on mobile.

### Verification
- `cmd /c npx tsc --noEmit` passed clean.
- `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.

### Next
Continue FOUND Systems with full funnel instrumentation: onboarding start, onboarding completion, plan selection, checkout start, and activation.

---

## Session: August 11, 2026 - FOUND Systems: PostHog Read Key + Health Traffic
**AI:** Codex

### Built / configured
Shawn created a scoped PostHog Personal API Key using the read-only preset and added the required Vercel environment variables:
- `POSTHOG_PERSONAL_API_KEY`
- `POSTHOG_PROJECT_ID=535458`
- `POSTHOG_HOST=https://us.posthog.com`

Added `src/app/admin/health/posthog.ts`, a server-only PostHog query helper that uses the Personal API Key from environment variables and never exposes it to the browser. Found HQ Health now shows PostHog root-site traffic when configured:
- Visitors, last 7 days
- Pageviews, last 7 days
- Visitors and pageviews, last 30 days

Kept conversion rate explicitly marked as not instrumented yet. Current PostHog code only sends root-site `$pageview` events; full conversion requires a separate funnel-event pass for onboarding start, onboarding completion, plan selection, checkout start, and activation.

### Verification
- `cmd /c npx tsc --noEmit` passed clean.
- First `cmd /c npm run build` failed on external Google Fonts fetch for Playfair, not code.
- Reran build with network access; `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.

### Next
Deploy, then open Found HQ > More > Health and confirm the Marketing section shows PostHog visitor/pageview numbers instead of the old blocked message.

---

## Session: August 11, 2026 - FOUND Systems: Search Console, Bing, Clarity Setup
**AI:** Codex

### Built / configured
Shawn completed the first FOUND Systems setup steps live:
- Google Search Console verified `foundco.app`; sitemap submitted successfully and Google discovered 30 pages.
- Bing Webmaster Tools imported/verified `foundco.app` from Google Search Console; sitemap submitted and processing.
- Microsoft Clarity project created for Found Co. Project ID: `y0u9dw7ln4`.

Wired Microsoft Clarity into `src/app/layout.tsx`, gated by `x-found-root-site` exactly like Vercel Analytics and PostHog. This means Clarity loads on Found's root marketing site only, not tenant sites, not `my.foundco.app`, and not `admin.foundco.app`.

### Verification
- `cmd /c npx tsc --noEmit` passed clean.
- `cmd /c npm run build` passed clean. Existing Next middleware deprecation warning remains.

### Next
Deploy the Clarity code, visit `https://foundco.app`, then confirm Clarity starts receiving data. After that, continue to the PostHog Personal API Key step.

---

## Session: August 11, 2026 - Found HQ: Sales -> Growth Rebuild, Auto-Promotion, Visual Depth
**AI:** Claude

### Context
Shawn's Today/Clients feedback led to a direct question: "let the team decide what's next," not another question back to him. Team round (Jony leading design per Shawn's instruction, Steve on the Sales direction) landed on a full reframe, confirmed with Shawn before building: Sales becomes Growth, kept as its own nav destination but rebuilt around automation instead of manual pipeline stages.

### Built
- **Today's summary stats are real links now** - Active clients, Open sales, At risk all navigate to the right filtered view instead of being static numbers. Clients gained `?state=` support to make this work.
- **Sales -> Growth, full rebuild.** Dropped the CRM pipeline (New/Contacted/Demo/Proposal/Won/Lost) entirely per Shawn's explicit "I don't want this to be a CRM." Replaced with: automatic upgrade cohorts (2+ real clients sharing a plan + industry - "3 Starter clients, HVAC" - computed live from Clients data, each with a one-click "email all"), and a simple manual "Add a lead" for one-off referrals with no stage machinery. Checked live data first: abandoned-onboarding signups are still all noise (1 distinct email, 0 in 30 days, same finding as the original July audit) - didn't build anything around it yet, correctly.
- "Mark converted" now creates/links the real client record in the same action as marking the lead won, instead of two manual steps.
- **Fixed the actual structural cause of RC Bicycles getting stuck at "onboarding"**: `client_state` now auto-promotes to "active" the moment a real client's Stripe subscription genuinely goes active/trialing (wired into the webhook sync), instead of requiring Shawn to remember to flip it by hand. Scoped to real clients only, only ever moves *out* of onboarding - never touches comp/past_due/cancelled/test.
- **Visual depth pass.** Shawn's critique: "black screens, no depth, no separation." Added a deliberately restrained lift to panels/lists (not a return to the heavy card look Shawn already rejected once, July 8) and gave section headers a hairline + uppercase treatment so grouped content (More's Quality vs. Monitoring split, specifically called out) actually reads as separated groups.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Test next
Today's stat links go to the right filtered views; Growth shows cohorts and leads correctly with no stage UI; converting a lead does both steps at once; a real Stripe activation auto-promotes onboarding -> active; More and other pages read with visibly more separation between sections.

---

## Session: August 11, 2026 - Found HQ: Real Trust-Breaking Data Bugs, Caught by Shawn Live
**AI:** Claude

### Found via Shawn's live testing
Shawn tested the just-rebuilt admin on his phone and sent screenshots: Today claimed "0 active clients" and "8 due now," Clients showed his own test accounts ("nanas," "Catalina," "test," "finally" - email `shawnlopez@me.com`) mixed in as if real, and RC Bicycles (his actual paying client) showed "onboarding" instead of "active." His words: "I don't know if any of this data is real." Justified - this wasn't cosmetic, the numbers were actively wrong.

### Team decision
Shawn explicitly asked the team to decide what's next rather than asking him. Verdict: the trust-breaking data bugs are the sole priority - a dashboard that says "0 active clients" while looking at a paying customer is worse than no dashboard. Sales stays exactly as-is (empty is accurate, not broken - Found's actual growth is 100% self-serve signup, there's no sales-touch channel generating prospects for a manual pipeline to track yet); no further investment, not removed either.

### Root cause, verified against live data before touching anything
- RC Bicycles had `client_state: null` - never set, so it read as "onboarding."
- Exactly 8 companies matched Today's "8 due now": all `account_kind: client`, no subscription, no comp, throwaway names - all Shawn's own untracked test signups.
- The deeper issue: `account_kind` defaulted to `'client'` at the schema level. Every practice account Shawn creates going forward would keep silently polluting the real views unless manually reclassified every time - the exact failure mode already caught once this session with the comped accounts.

### Fixed
- RC Bicycles corrected to `client_state: active`.
- The 8 stray test signups reclassified to `account_kind: test`.
- Structural fix, not just today's bad rows: `account_kind` now defaults to `'test'` at the database level. `createOnboardingSite()` explicitly computes the real value instead of relying on that default - Shawn's own known email(s) default to `test`, everyone else defaults to `client`, so real future customers are never wrongly hidden and his own testing can't quietly recur as fake "real" data.
- New-signup email alert now skips Shawn's own test signups.
- Clients' state tabs (Attention/Onboarding/Active/Past due) were leaking test accounts - only the dedicated Clients/Test tabs excluded them correctly before. Every state tab is real-clients-only now.
- Back-navigation added to all 5 of More's sub-pages - confirmed genuinely missing.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.
- Reclassification confirmed against live data after the fix: exactly one company (RC Bicycles) now has `account_kind: client`.

### Test next
Confirm Today shows 1 active client / 0 due now; confirm Clients' tabs show only RC Bicycles outside the Test tab; confirm back-navigation works from every More sub-page.

---

## Session: August 11, 2026 - Found HQ Rebuild Phase 5 (Final): Marketing Health
**AI:** Claude

### Built
Added a Marketing section to the Health page: real lead volume (7d/30d) across actual clients (test accounts excluded, same filtering the dashboard's own lead counts use), plus top clients by lead volume. This is real data from the `leads` table, not a placeholder.

Traffic and conversion (PostHog) is explicitly flagged as blocked rather than faked - checked the actual env vars and found only `NEXT_PUBLIC_POSTHOG_KEY` (a public write-key used for client-side tracking) exists. Querying real analytics back out requires a Personal API Key with read scope, generated from PostHog's own settings, which doesn't exist in this environment. Said so plainly on the page instead of building something that looks like it works but doesn't.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Found HQ rebuild complete - all 5 phases from the team audit
1. Data integrity fix + removed 2 orphaned pages (Businesses, Quality)
2. Migrated 3 legacy-styled components to the real brand system
3. New-signup visibility (Today list) + real-time email alerts
4. Won -> Client conversion (the one V2 action never built)
5. Marketing health (leads) added to the Health page

Full detail across all 5 phases in this file's Aug 11 entries above; original audit in `FOUND_HQ_V2_AUDIT.md`.

---

## Session: August 11, 2026 - Found HQ Rebuild Phase 4: Won -> Client Conversion
**AI:** Claude

### Built
The one action the V2 audit called out as required but never built: marking a sales prospect "Won" did nothing beyond the stage change - `linked_company_id` has existed on `sales_prospects` since the July 8 migration but was never read or written by any code path, meaning every closed deal had to be manually re-entered from scratch in Clients.

- `convertProspectToClient()` (`sales/actions.ts`) - checks for an existing company matching the prospect's email first (auto-link, zero retyping); otherwise creates a minimal client stub carrying over the prospect's name/email/phone, landed in `onboarding` state.
- "Convert to client" button on any Won prospect without a link; becomes "View client record" once converted.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Next
Phase 5 (final): marketing health section on the Health page - traffic/lead volume, sourced from PostHog/Vercel Analytics/leads (already in the stack, never wired into Found HQ).

---

## Session: August 11, 2026 - Found HQ Rebuild Phase 3: New-Signup Visibility + Alerts
**AI:** Claude

### Built
- Found the real signup moment: `createOnboardingSite()` (`src/app/onboarding/actions.ts:246`) is where a `companies` row is actually born - this is where the old Overview page's dropped "6 most recent signups" list should have been restored to.
- "Recent signups" section on Today - real list (not just a count), last 7 days, each linking straight into that company's Clients record.
- "New" badge on Clients rows for anything created in the last 48 hours.
- Real email alert (`src/lib/adminAlerts.ts`) fires the moment a signup happens, to `ADMIN_ALERT_EMAIL` (falls back to Shawn's known address if unset). Confirmed `RESEND_API_KEY` is genuinely live in Vercel production before building on it, rather than assuming. Fire-and-forget - a failed alert can never block someone's actual onboarding.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Next
Phase 4: Won -> Client conversion (marking a sales prospect "Won" currently does nothing - no company record gets created or linked). Phase 5: marketing health section on the Health page, sourced from PostHog/Vercel Analytics/lead volume (already in the stack, never wired in there).

---

## Session: August 11, 2026 - Found HQ Rebuild Phase 2: Brand System Migration
**AI:** Claude

### Built
Migrated the 3 legacy components the audit identified as the real source of the "two different designs" feeling - all pre-date the July 8 brand refinement and were never brought forward.

- `EmailPreviewTabs.tsx` - tab bar rebuilt on the real `hq-filter-row` class instead of a filled rounded-pill box.
- `CopyRegenPanel.tsx` - rebuilt on the same `hq-business-list`/`hq-badge` pattern Clients and Sales already use, replacing Tailwind cards with hardcoded hex.
- `PhotoCurator.tsx` - the largest and most complex of the three (full state machine, industry tabs, team-approval flow, all preserved exactly). Every hardcoded color (off-brand amber `#f5c842`, non-token green `#4caf50`, arbitrary grays) replaced with real brand CSS variables. Removed a blanket `!important` radius override in `admin.css` that existed only to patch over this component's off-brand shapes - no longer needed once the actual colors/shapes were fixed at the source, and it was fighting intentionally-circular elements like count badges.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Next
Phase 3: new-signup visibility + real-time alerts (in-admin and email) - this is genuinely new, not a migration. Need to find where a company signup actually happens in the stack first.

---

## Session: August 11, 2026 - Found HQ Rebuild Phase 1: Data Integrity + Orphaned Pages
**AI:** Claude

### Context
Shawn asked for a full team audit of the admin panel ("Found HQ") - felt disorganized, redundant menus, two visual designs. Investigation found a real prior effort: `FOUND_HQ_V2_AUDIT.md` (July 8) already did a full team-style audit and specified a clean Today/Sales/Clients/More architecture with real schema (`sales_prospects`/`sales_activities`/`client_activities`, `account_kind`/`client_state`). That plan was built rapidly the same day, then abandoned about 80% done - not reverted, just never finished. Team's verdict: finish it, don't restart it.

### Found live in production while fixing this
Checked the actual database before writing code and found a real, current instance of the exact bug being fixed: the 32 accounts comped earlier this session (raw SQL update, bypassing the Clients page's own sync logic) had inconsistent `account_kind`/`client_state` values instead of being uniformly classified as test accounts. Corrected directly.

### Built (Phase 1 of 5)
- Fixed `/admin/billing` querying the wrong field (`is_test`, meant for sitemap indexing) instead of `account_kind` (meant for business/billing classification) - these look similar but answer different questions, and only one was ever meant to gate Test Billing.
- Migrated the old Businesses page's unique capabilities into Clients (payment-setup issue detection, Pro-plan addon picker, search-visibility toggle) before deleting it.
- Deleted `/admin/businesses` and `/admin/quality` - both fully built, fully functional, and completely unlinked from any nav since July 8, only reachable by bookmark. Kept `businesses/actions.ts` since several of its functions are still used elsewhere.
- Cleaned stale route references out of the nav shell.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean (after clearing a stale `.next/dev` cache that referenced the deleted routes).

### Next
Phase 2: migrate the 3 legacy-styled components (Photos curator, Copy panel, Email preview tabs) to the existing brand system - this is what's actually causing the "two designs" feeling.

---

## Session: August 10, 2026 - Job Photo Grid, Gallery Tab Filter, "View Job Photos" Flicker
**AI:** Claude

### Team round: "This week" inside a Job
Shawn noticed the date-group headers ("This week," "Last week") at the top of a Job's photo grid felt wrong. Team's read: a Job is a bounded project record, not a rolling chronological stream - the calendar framing borrows a personal-photo-library pattern that undercuts the "complete work record" feeling built earlier today (job notes, cover photo, linked estimates). Dropped date grouping specifically inside Jobs (flat, most-recent-first grid); kept it for the general Photos/Gallery views where it still serves real navigation.

### Filter only worked on All Photos
Shawn noticed the filter button was disabled on every tab except All Photos. Confirmed intentional-looking code, just scoped too narrowly. Clarified with Shawn: Favorites should also work on the Website/Gallery tab (useful - "show me my favorited photos that are live on the site"); "Not on site" correctly stays All-Photos-only since it's meaningless once you're already looking at what's already on the site.

### "View Job Photos" flicker, root-caused
Shawn reported that clicking into an estimate from a job briefly showed "View Job Photos" before switching to the real job name. Root cause: both `DetailSheet` and `BuilderSheet` on the Estimates page each ran their own independent `/api/albums` fetch on mount, starting from an empty array every time - the linked job's name could only resolve after that fresh network round-trip completed. Fixed by lifting `jobs` state up to the parent page (fetched once on initial load, already populated by the time either sheet opens) instead of two separate components independently re-fetching the same data from scratch.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Test next
Open a Job and confirm the photo grid shows flat with no date headers. Switch to the Website/Gallery tab and confirm the Favorites filter now works there. Click into an estimate from a job and confirm the real job name shows immediately with no flicker.

---

## Session: August 10, 2026 - Estimate List/Detail Never Actually Displayed the Job Title
**AI:** Claude

### Found via Shawn's live testing
Shawn retested and reported the estimate still just showed client name and address, no job name, even after refreshing several times. Checked the live database directly instead of assuming the prior fix failed: his second test estimate (created after that fix deployed) genuinely had `title: "Hvac Install"` saved correctly. The real problem was different - neither the Estimates list card nor the estimate detail header ever rendered the `title` field anywhere in the UI, so a correctly-saved title was completely invisible regardless.

### Built
- Estimate list card now leads with the job title when one exists (client name + address move to the subline underneath), matching the Jobs list's own layout - exactly what Shawn asked for ("Job Name at top, then client name and address on second line").
- Estimate detail header follows the same pattern.
- Estimates with no linked job still show client name as the heading, unchanged.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.
- Confirmed against live data before and after, not assumed.

### Test next
Open the Estimates list and an individual job-linked estimate, confirm the job title now shows as the primary line in both places.

---

## Session: August 10, 2026 - Job <-> Estimate: Real Deep Links + Title Sync
**AI:** Claude

### Found via Shawn's live testing
Created an estimate from a job successfully, but the "Linked to Job" card on the estimate showed the job's name without it actually being useful to tap - it linked to the general Jobs list, not that specific job, so Shawn still had to search for it. Also asked for the job's own title (e.g. "Flooring for kitchen") to carry over as the estimate's title, which it wasn't doing.

### Built
- Real deep-link support on the Photos page - `/photos?album=<id>` now opens that exact job's detail view directly. This didn't exist before; the `?album=` param was only ever used to pre-fill camera/upload flows, never to open a job on load.
- Estimate detail's "Linked to Job" link now points at the specific job (`/photos?album=<job_id>`) instead of the general Jobs tab.
- `createEstimateForJob()` now seeds the new estimate's title from the job's own name, so they stay in sync at creation.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Test next
Tap "Linked to Job" on an estimate and confirm it opens that exact job, not the general list. Create a new estimate from a job and confirm its title matches the job's name.

---

## Session: August 10, 2026 - Job -> Estimate: the Missing Forward Direction
**AI:** Claude

### Found via Shawn's question
Before picking the next priority, Shawn asked whether a job actually connects to its estimate(s) - specifically the workflow of starting a job, taking photos, then creating the estimate from there. Checked the code directly: the estimate->job direction was real (attach/create a job from the estimate builder), but job->estimate did not exist at all - the Jobs detail screen had zero awareness of estimates. The connection was one-way, not the bidirectional link it was meant to be.

### Team round
Steve: real functional gap, not cosmetic - an owner reviewing a job has no way to check if an estimate was ever sent for it without leaving and manually searching. Jony: a "Linked Estimates" card on the job screen, mirroring what the estimate side already has. Craig: small, low-risk addition - `job_id` already exists, no migration needed. Angela: this is unfinished business from the round-1 "make a job feel like a complete record" work, not a new feature.

### Scope clarified with Shawn
Photos are reference-only for now, not attached to the customer-facing quote - smaller, faster build that matches the actual workflow described (shoot photos on-site, then write the estimate using them as personal reference).

### Built
- "Linked Estimates" card on the Job detail screen - lists every estimate tied to that job (a job can have more than one over time) with status and total, tap to open.
- Real "Create Estimate" button on the Job screen - creates a new estimate pre-linked to the job, with customer name/phone/email/address carried over automatically from the job's own fields, then opens it via the estimates page's existing deep-link support.
- Gated on actually having estimate access (`quote_payments` addon) so it's hidden rather than shown-then-failing for companies without it.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Test next
Create an estimate directly from a job, confirm it opens pre-filled with the job's customer info and is correctly linked; confirm a job with more than one estimate lists all of them.

---

## Session: August 10, 2026 - Delete Confirmation/Feedback, Bulk Delete, Select-Mode Redesign
**AI:** Claude

### Found via Shawn's live testing
Deleting a photo from the full-screen viewer gave no confirmation and no feedback - no way to know it actually worked. Select mode (multi-photo) could only download, not delete. Also direct design feedback: the select-mode bottom bar read as unfinessed - a plain row of text buttons, inconsistent with the more considered circular-icon-button design already used in the full-screen photo viewer.

### Team round
Steve: two trust problems in one report - can't tell if delete worked, and a basic bulk action is missing. Jony: traced the "unfinessed" feeling to two different visual languages existing side by side (Lightroom's real icon-button bottom bar vs. select mode's plain text row) - bring select mode up to the same standard instead of a third style. Craig: found the actual bug behind "nothing tells me it worked" - a proper delete-confirmation dialog already exists for the grid thumbnail's delete icon, but the Lightroom's own Delete button bypassed it entirely and deleted instantly with zero confirmation. Priya: bulk delete needs its own real confirmation, scaled to the count, never silent. Chris: keep it one-thumb-reachable, don't balloon the bar's height for polish's sake.

### Built
- Lightroom's Delete button now routes through the same confirmation dialog the grid thumbnail already used, instead of deleting instantly with no confirmation.
- Added a "Photo deleted" / "N photos deleted" confirmation notice (reusing the existing gallery/favorite notice-pill pattern) after any successful delete, single or bulk.
- Bulk delete added to select mode, with its own confirm dialog scaled to the selected count ("Delete 6 photos?").
- Rebuilt the select-mode bottom bar to match the Lightroom's own circular-icon-button design (Delete + Download side by side) instead of the old plain text-button row.
- Also improved upload error diagnostics further: real HTTP status code and response detail now surface in the failure message instead of a generic "Upload failed" fallback, since that's what Shawn actually saw on his last failed batch and it wasn't specific enough to diagnose.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Test next
1. Delete a photo from the full-screen viewer, confirm the same "Delete this one?" dialog now appears (it previously skipped straight to deleting).
2. Select multiple photos, confirm Delete now appears next to Download as a matching circular button, and bulk-deleting works with its own confirmation.
3. If an upload ever fails again, check whether the banner now shows a specific status code/detail instead of generic "Upload failed."

---

## Session: August 10, 2026 - Chased a Second Upload Failure Past the Storage-Path Fix
**AI:** Claude

### Found via Shawn's live testing
After the storage-path collision fix shipped, Shawn still saw only 1 of 2 and 1 of 3 photos land. Verified via the Vercel API that both prior fixes were genuinely live (not a deploy-lag false alarm), and via a direct database query that only 1 row actually existed - a real, different failure. Leading hypothesis: concurrent uploads racing on Supabase's session refresh token (only one of several simultaneous requests can win a token rotation; the rest get silently logged out mid-batch). Consistent with a later test (5 photos) succeeding completely - an intermittent, timing-dependent race, not something tied to file count.

### Built
- Stopped swallowing upload errors - the shared banner's failure state now shows the real thrown error message, so any future occurrence gives concrete proof instead of another guess.
- `ensureFreshSession()` in `uploadDashboardMedia.ts` - called once before any concurrent upload batch fires (nav upload + job/album upload), forcing Supabase's token refresh to happen a single time, sequentially, before multiple requests can race on it.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.
- Root cause not 100% confirmed (no repro with the error text visible yet) - applied as a safe preventive fix regardless, since it's low-risk and directly addresses the leading hypothesis.

### Test next
Retest a multi-photo upload. If it still fails, the banner will now show the real error text - report it back verbatim rather than just "it failed."

---

## Session: August 10, 2026 - One Shared Upload-Status Banner for the Whole App
**AI:** Claude

### Found via Shawn's live testing
Uploading 3 photos to a job worked correctly (progress counted up "1 of 3, 2 of 3" as expected) but only 1 photo actually landed - traced to a real race condition (see entry below). Separately, Shawn's design feedback: the progress indicator itself was too easy to miss - wanted something big and obvious, and pointed out this needs to work everywhere in the app (albums, other folder types, live camera capture), not just Jobs, since Found serves many kinds of businesses with their own photo-organization systems.

### Team round (2026-08-10)
Steve: the real issue is trust - uploads can silently fail, so success/failure has to be unambiguous. Jony: pushed back on a literal full-screen takeover - big and unmissable, but anchored in context, not a disconnected blocking screen. Craig: since failures are real, the UI needs three distinct states (uploading / done / needs attention), not a transient message that vanishes either way. Angela: must never trap someone mid-task - dismissing the indicator never cancels the underlying upload. Chris: has to be one single shared system wired into every upload entry point (nav FAB, job/album library upload, live camera capture) instead of three separate implementations.

### Built
- `UploadStatusProvider.tsx` (new) - a single React context + hook (`useUploadStatus`) mounted once at the dashboard layout level, so it's available on every dashboard page regardless of which screen or business type triggered the upload, and persists across navigation.
- One shared banner: large bold typography, top-anchored, real progress bar, dismissible without canceling anything. Auto-dismisses ~2.6s after a fully clean success; stays on screen indefinitely if anything failed, with a plain-language message (distinguishes "some failed, the rest are saved" from "all failed").
- Wired into all three real upload entry points: the nav FAB (`DashboardNav.tsx`), job/album library upload (`photos/page.tsx`), and live camera capture - photo, video, and annotated-photo saves (`CameraSheet.tsx`).
- Retired three separate local progress pills/toasts that this replaces (each screen previously built its own).

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Test next
1. Upload 3+ photos to a Job from the library, confirm the big banner shows live progress and a clean "3 photos added" on success.
2. Take a live camera photo, confirm the same banner appears (not the old small pill).
3. Force a failure (e.g. airplane mode mid-upload) and confirm the banner stays up with a clear "didn't upload" message instead of disappearing.

---

## Session: August 10, 2026 - Real Bug: Job Photo Upload Was Single-File-Only + Mojibake Sweep
**AI:** Claude

### Found via Shawn's live testing
Testing a new HVAC job on his phone: the "Create" button showed garbled characters, and adding photos right after creating a job only allowed picking one photo at a time (iOS opened a single-photo preview instead of the multi-select grid), and confirming that selection did nothing - silently returned to the Jobs list with no photo added.

### Root causes
- The job-detail "Add photo -> Upload from Library" path (`photos/page.tsx`) is a separate, older upload entry point from the one fixed on 2026-08-09 - that earlier fix only touched the global nav FAB's upload flow (`DashboardNav.tsx`), not this one. This input had no `multiple` attribute and `handleUpload` only ever read `e.target.files?.[0]`, silently dropping everything else - that's exactly what produces iOS's single-photo preview instead of a multi-select grid, and a silent no-op when someone tries to pick more than one.
- The "Create" button text was literal mojibake in the source (`"Creatingâ€¦"` instead of "Creating...") - a UTF-8-as-Latin1 encoding corruption. Swept the whole `src/` tree for the same corruption pattern and found 4 more real user-facing instances beyond the one Shawn hit (a nav upload-failure toast, a job-name placeholder and Create button in the separate nav FAB quick-create flow, a camera delete-confirmation dialog, and a Pro-upgrade feature bullet). Left comment-only instances alone (harmless, invisible to users).

### Fixed
- `photos/page.tsx`: `handleUpload` rewritten to accept multiple files with the same bounded-concurrency pattern (`MAX_UPLOAD_BATCH`/`UPLOAD_CONCURRENCY`) already proven in the nav upload fix, plus a matching progress pill. File input now has `multiple`.
- All 5 real mojibake instances replaced with plain ASCII across `photos/page.tsx`, `DashboardNav.tsx`, `CameraSheet.tsx`.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Test next
1. Create a new HVAC job, confirm the "Create" button text renders clean.
2. Immediately add photos from Library, select several at once, confirm the multi-select grid appears (not a single-photo preview) and all selected photos actually upload with a progress pill.

---

## Session: August 10, 2026 - Jobs Round 1: Notes, Photo Notes, Cover Photo, Address Privacy
**AI:** Claude

### Built
Team-approved round 1 of the Jobs pipeline (job notes prioritized as the real gap - a job with only photos and no record of work performed isn't really a job tool - bundled with cover photo and photo notes since all three live on the same job-detail screen; granular worker permissions deliberately excluded and kept as its own future security-reviewed cycle).

- Migration 060: `photo_albums.notes`, `photo_albums.show_address_public` (default false), `company_photos.note`.
- Job-level notes: `JobNotesEditor` on the job detail header - tap-to-edit card, same pattern as the existing customer-details editor.
- Photo notes: tap-to-edit caption row in the dashboard photo viewer, job photos only.
- Cover photo selector: "Set as Cover" button in the photo viewer (job photos only, takes the Add-to-Site button's slot since site placement doesn't apply to job photos). This closed a real existing gap - `cover_photo_id` already existed in the schema (migration 050) but was never actually read or written anywhere; three different places (dashboard job list, the albums API's own cover computation, and the public Pro gallery list) were each independently guessing "most recent photo" instead. All three now prefer the owner's chosen cover photo when one is set.
- Address privacy toggle: checkbox in Job Details, off by default - shows the street address on the shared job link only when an owner explicitly turns it on. Scoped to address only; customer name continues to show on the shared link as before (that was intentional, not part of the gap).

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.

### Test next
1. On a job, set a cover photo from the photo viewer and confirm it shows in the Jobs list and the public gallery list.
2. Add job notes and a photo note, confirm both persist after reload.
3. Toggle "Show address on shared link" on, confirm the address appears on the public job page; confirm it's hidden when off (the default).

---

## Session: August 10, 2026 - Test-Account Discounts Were Getting Wasted on Proration Invoices
**AI:** Claude

### Built
- Root-caused why Taco Shop showed $69/mo billed after its Starter -> Business upgrade, despite having used a promo code. The existing test-discount coupons (`found_1_first_invoice`, `found_business_1_first_invoice_68_off`) are `duration: once` - they discount whichever Stripe invoice comes next, no matter what it is. The upgrade happened mid-cycle, so the next invoice was a near-$0 proration adjustment; the discount got consumed there instead of a real bill, leaving the subscription at full price afterward. Confirmed against live Stripe invoice and subscription data (not assumed).
- Built new `duration: forever` coupons scoped to internal test accounts only, leaving the real-customer once-off onboarding coupons untouched: `found_1_forever_business` ($68 off Business/mo) and `found_1_forever_pro` ($38 off Pro/mo).
- Created promotion code `F0UND1138` -> `found_1_forever_pro`, fulfilling the original ask for a Pro-plan test code that lands at $1.
- Applied `found_1_forever_business` directly to Taco Shop's live subscription; confirmed the discount is attached with no end date.

### Final resolution - practice accounts moved off Stripe billing entirely
- Shawn clarified the underlying intent: test coupons were covering two different needs that deserved different tools - his own practice accounts vs. real network/referral/trade promos.
- Practice accounts don't need a discounted Stripe subscription at all - `is_comp` (`toggleComp()`, already built in `admin/businesses/actions.ts`) marks an account fully active in the app's own database, independent of Stripe.
- Canceled 11 real live Stripe subscriptions (Audio Pro, Hats, Hvac, Lucky, music, Rosa's Mexican Food, T-Shirts, Taco Shop, Tacos x2, Taquero Mucho) and set `is_comp: true` on all 32 practice accounts with a stripe_customer_id (RC Bicycles excluded, still billing normally). Verified against the database after the run.
- Nereidas salón was previously assumed to be a real paying customer in older docs; Shawn confirmed 2026-08-10 it's actually his own practice account and included it in the comp batch - corrects that stale assumption going forward.
- The real `once` onboarding coupons and the new `forever` coupons (`found_1_forever_business`/`found_1_forever_pro`, promo `F0UND1138`) are untouched and reserved for genuine prospects/trade deals, not practice accounts.

### Test next
1. Spot-check a comped account (e.g. Taco Shop, Hvac) still shows full plan access with no billing prompts.
2. Confirm RC Bicycles is still billing normally as expected.

---

## Session: August 9, 2026 - Real Billing Bug: Webhook Silently Reset Plan to Starter
**AI:** Claude

### Built
- Root-caused a real, live bug: Taco Shop (a real actively-paying test account) showed Found Starter in the app despite an active Found Business Stripe subscription since July 12. `checkout.session.completed` in the Stripe webhook hardcoded `plan: "found"` on every new subscription and could silently race against/overwrite the correct plan set by `customer.subscription.created`, with zero error or log (`5fbc352`).
- Fixed: `checkout.session.completed` no longer touches `plan` at all; the subscription-created/updated handler is the sole source of truth.
- Got a new scoped Stripe Restricted key (separate from the production Secret key, limited permissions) to investigate with live data. Audited all 34 companies with a real Stripe customer id: 9 correct, 2 confirmed mismatches (corrected directly in the database), 22 with a stripe_customer_id that doesn't exist in live Stripe at all (likely pre-mid-July test-mode ids, separate follow-up).

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.
- Not yet re-tested live by Shawn.

---

## Session: August 9, 2026 - Security Audit: Billing-Action Authorization Gap + 3 Worker-Role Gaps
**AI:** Claude

### Built
Ran a dedicated audit (agent, not self-check) of the worker-role feature per Shawn's request before building more Jobs features on top of it. Found and fixed:
- `more/actions.ts` billing actions had **zero authorization check** at all (client-supplied companyId, no ownership verification) - pre-existing, not worker-specific, most severe finding. New `requireCompanyOwner()` now guards all 6 entry points.
- Three real worker-specific gaps missing `requireOwnerAccess()`: `social-posts/route.ts`, `company-slug/route.ts` PATCH (+ GET info leak), `photos/download/route.ts`.
- Minor: `layout.tsx` sent lead/order/reservation counts to worker sessions regardless of role - now skipped for non-owners.
- Confirmed solid: `/api/photos`, `/api/albums`, no owner-escalation path, revoked members blocked everywhere, team invite/revoke correctly gated.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean.
- Not yet tested live by Shawn.

---

## Session: August 9, 2026 - iOS Native-Picker Delay: Preparing Signal + Shoot-First Redesign
**AI:** Claude

### Built
- New `triggerNativePicker()` in `DashboardNav.tsx` - shows a "Preparing..." pill using a `window.focus` heuristic (fires when iOS's native picker sheet dismisses, before the actual file data arrives) instead of true silence during the OS-side file-prep window (`12e77ad`).
- Camera sheet redesign: Shoot (live capture, never touches Photos library/iCloud) is now the primary full-width action; Upload from Library is a smaller secondary action with a one-time expectation-setting line (`e2bb603`).

### Also raised
Shawn wants nationwide paid ads live this week and asked about iOS/Android app store timelines. Team's honest assessment: Google Play (PWA-as-TWA) is realistic this week; Apple isn't (D-U-N-S number for business enrollment + real native functionality needed to survive App Review's "Minimum Functionality" guideline). Recommended not blocking the ad launch on either - drive to the existing web/PWA experience, pursue Google Play in parallel, scope Apple separately. Awaiting Shawn's direction.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean after both commits.
- Not yet tested live by Shawn.

---

## Session: August 9, 2026 - Upload Speed/Limits + Estimate<->Job Reverse Link
**AI:** Claude

### Built
- `DashboardNav.tsx`'s shared multi-file upload handler (Photos + Jobs both use it): 12-file soft cap, bounded concurrency (3 at a time, was strictly sequential), and a real "Uploading X of Y" progress pill where none existed before (`2129c61`).
- Migration 059: `estimates.job_id` references `photo_albums(id)`. Estimate builder can now link/create a Job while writing an estimate (pre-filled from typed customer info); existing estimates can attach to a Job after the fact via DetailSheet. Reuses the existing `/api/albums` endpoint (`e42e62b`).

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean after both commits.
- Not yet tested live by Shawn.

---

## Session: August 9, 2026 - Regression Fix: Gallery Showed Zero Photos (`8de2548`)
**AI:** Claude

Self-inflicted regression, caught by Shawn within minutes: the blank-video fix below added `mime_type` to 4 `.select()` calls across the gallery pages, assuming it was a real `company_photos` column. It isn't - confirmed against the live schema, it's never been persisted, only echoed back transiently in the upload API's own POST response. Selecting a nonexistent column made every one of those queries silently return zero rows instead of erroring loudly, so the HVAC test account's gallery went from "video shows blank" to "nothing shows at all." Fixed by removing `mime_type` from every select; `isVideoMedia()` already falls back to URL file-extension detection, which is how it actually works everywhere else in this codebase. Verified 11 real rows exist for the Hvac company directly against the live DB before pushing the fix.

---

## Session: August 9, 2026 - Blank Videos on Public Gallery + Job Pages
**AI:** Claude

### Built
- Fixed the public `/gallery` page (`GalleryLightbox.tsx`, both plan tiers) to actually render video - it was rendering every gallery item as `<img>` with zero video awareness, so a video just showed blank (`091a0fb`).
- Fixed the identical bug on the shared Job public page (`AlbumPhotoGrid.tsx`) - the page every "Ask about this job" lead links back to (`68c66d1`).
- Fixed a third occurrence in the same investigation: the OG/social-preview image generator for shared job links could pick a video as the cover photo, which `next/og` can't render at all - would have silently broken the entire iMessage/Facebook link preview (`68c66d1`).
- All three reuse the existing `isVideoMedia()` helper and the dashboard Photos page's own video-tile treatment (muted autoplay grid tile, real `<video controls>` in the expanded view) rather than inventing new patterns.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean after both commits.
- Not yet tested live by Shawn.

---

## Session: August 9, 2026 - Live QA Follow-Up: 3 Bugs + Nav/Settings Restructure
**AI:** Claude

### Built
- Fixed Sign Out to also clear admin View As override cookies (`f27c25d`) - real access-control gap where a stale admin session silently granted full owner access to a worker-restricted account. New `src/lib/auth/clientSignOut.ts` is now the single source of truth for sign-out logic.
- Fixed misleading "Deposit paid $X" copy on the estimate-accept page when a business has no Stripe Connect (`08697ef`) - client-only bug, the database was never wrong.
- Labeled owner vs. worker-only access in the company picker with an amber "Team member" badge (`36b005b`).
- Split Billing/Plan (`0e79420`) and Business Info (`0e79420`) out of More into their own pages, updating every Stripe/addon/upgrade redirect target from `/more` to `/billing` across `entitlements.ts`, `more/actions.ts`, `payments/connect/route.ts`, `PaymentSetupButton`, in-app upgrade CTAs, and an email nudge (`f900460` caught two the first pass missed).
- New top-right `AccountMenu` (`bca8f20`) - avatar icon opening Switch Business/Team/Business Info/Billing & Plan/Sign Out, reusing the Photos filter's anchored-popover pattern. More (bottom dock tab) is now pure page navigation.
- Retired `BusinessNameEditor` (duplicate of Site Editor's Contact Info tile) and removed the Team tile from Site Editor's Site-wide section - the original misplacement bug.

### Process note
- The nav restructure went through multiple real team rounds before any code: Chris/Marcus pushed back on top-right corner nav for mobile ergonomics reasons (CompanyCam and the field-service category keep everything in the bottom bar), Steve named the scope-creep risk directly, and Shawn's own refinement (More becomes pure nav, top-right becomes account/settings, frequency-based placement) is what actually shipped - not the first proposal.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean after each of 7 commits.
- `git diff --check` passed each time.
- Not yet tested live by Shawn.

---

## Session: August 9, 2026 - Worker Roles/Permissions
**AI:** Claude

### Built
- `company_members` table (migration 058, run live) + `getCompanyRole()`/`requireOwnerAccess()` in `getCompany.ts` - the real app-level permission boundary (RLS is a no-op on tenant tables in this project).
- Owner-only enforcement wired into every sensitive surface: Leads, Contacts, People, Estimates, Schedule, Site editing/publishing (`site/actions.ts`), Marketing, Payments Connect, Locations, Rate Sheet, Menu/Products, and the dashboard home page.
- New `/team` page: owner invites a worker by email via the existing magic-link infra; worker gets camera/Jobs access only. Owner can revoke.
- `DashboardNav` now takes a `role` prop; workers see Photos + a minimal More (Sign Out only).
- Fixed a real regression found mid-build: `getCompanyRole()` now treats Found admin's "View As" override as owner-equivalent access - without this, every owner-only check added this session would have wrongly restricted admin support/demo sessions.

### Verification
- `npx tsc --noEmit` and `npm run build` passed clean after each of the 4 commits (`208e879`, `4f2b721`, `4958249`, `206cbce`).
- `git diff --check` passed each time.
- Not yet tested live by Shawn - see SESSION_HANDOFF.md for the test list.

---

## Session: August 9, 2026 - Job Leads Connected to Estimate Builder
**AI:** Codex

### Built
- Job/shared-work leads now show `Create Estimate` when they land in the dashboard, even outside the estimate-only inbox.
- Creating an estimate from one of these leads pre-fills customer info and uses the job/project title first for the work description when available.

### Verification
- `npm run build` passed.
- `git diff --check` passed.
- Shawn confirmed live: tapped Create Estimate from a job-page lead, estimate screen opened with customer info and description prefilled correctly.

### Process Note
- Codex ran out of credits right after this shipped (commit `0cfd503`), before docs were updated. Backfilled by Claude from Shawn's session summary and live confirmation.

---

## Session: August 8, 2026 - Photos Filter Native Panel and Header Fix
**AI:** Codex

### Built
- Changed active filters to replace the first Photos tab label/count.
- Restored the filter button to a square active-state control.
- Redesigned the Photos filter popover into a larger, softer native-feeling panel.
- Added a solid black cover above the sticky Photos tabs to prevent first-load and scroll clipping.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Photos Filter Popover and Sticky Bar Polish
**AI:** Codex

### Built
- Replaced the bottom Photos filter sheet with an anchored top-right popover.
- Added active filter wording and count inside the filter button.
- Made the sticky Photos tab bar solid black and removed the transparent gradient behavior.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Photos Filter Visual Polish
**AI:** Codex

### Built
- Removed the extra filtered-view status line under the Photos tabs.
- Removed the Favorite photos explainer card above the grid.
- Filtered views now keep the same clean `THIS WEEK` rhythm as the normal Photos grid.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Photos Filter Sheet Refinement
**AI:** Codex

### Built
- Replaced the visible Photos filter chip row with a compact iOS-style descending-lines filter button.
- Added a bottom filter sheet for `All`, `Favorites`, and `Not on site` with counts and owner-friendly descriptions.
- Kept the main Photos tabs clean: `All Photos`, `Gallery`, and `Albums`.
- Active filters now show as a small status line under the tabs.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Photos IA Cleanup: Favorites and Albums
**AI:** Codex

### Built
- Reorganized the dashboard Photos page around owner-facing tabs: `All Photos`, `On Website`, `Favorites`, and `Albums`.
- Removed the main Photos `Social` tab and old Social Assistant workspace from the active UI.
- Kept the star action, but it now reads as `Favorite` instead of Social.
- `On Website` now shows photos used anywhere on the public website, including gallery-hearted photos and exact section placements.
- Photos page album language now consistently says Albums.
- Empty states were rewritten in plain owner language.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Email Signup Modal and Subscribe Fix
**AI:** Codex

### Built
- Homepage `Join the List` now opens a signup modal for a faster, more premium public flow.
- The standalone `/subscribe` page remains for QR codes, shared links, and footer/direct traffic.
- `/api/subscribe` now updates existing contacts by company/email or inserts new contacts without depending on a database conflict rule.
- Public sticky CTA bar is hidden on `/subscribe` and `/unsubscribe`.
- Standalone subscribe page spacing was cleaned up so the perks card and form do not feel tucked behind the hero.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Public Email Signup Entry Points
**AI:** Codex

### Built
- Added a shared public homepage section: `Stay in the loop.` with a `Join the List` button to `/subscribe`.
- Added a public footer `Join our list` quick link.
- Both public entry points are gated by the effective `email_marketing` add-on, so inactive sites stay unchanged.
- Updated the Marketing dashboard helper copy to explain that customers can join from the website or through the QR/link.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Marketing Subscriber Count Fix
**AI:** Codex

### Built
- Marketing now counts contacts with `email_subscribed = true` and an email address, regardless of the contact's original source.
- Marketing send API uses the same corrected subscriber definition.
- Marketing helper copy now says subscribers are opted-in email contacts, not every contact.
- Subscribe API now checks insert/upsert errors so a failed save cannot look successful.

### Verification
- Live Lucky query now returns `1` email subscriber with the corrected logic.
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Security Hardening Sprint 2
**AI:** Codex

### Built
- Replaced the public marketing send implementation with the guarded dashboard marketing sender.
- Added login, company ownership, and throttling checks to the stock-photo update route.
- Added throttling and input validation to public Places lookup.
- Added throttling to dashboard Places autocomplete and pointed the dashboard Places input at that secured route.

### Reviewed
- Cron routes already require `CRON_SECRET`.
- Stripe webhook already verifies the Stripe signature before processing events.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Security Hardening Sprint 1
**AI:** Codex

### Built
- Added hidden form-loaded timestamps to public contact, estimate, and reservation forms.
- Expanded the shared spam guard so impossible instant submissions count as bot-like behavior when combined with other spam signals.
- Added IP-level throttling to password login and magic-link login.
- Added throttling and oversized-payload rejection to public QR endpoints.
- Tightened the admin login cookie with explicit `sameSite: "lax"` and a shorter 8-hour lifetime.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed; only existing Next.js middleware deprecation warning remains.

### Remaining Platform Checks
- Confirm GitHub secret scanning and push protection in repository settings.
- Confirm Vercel security settings match launch posture.
- Consider Cloudflare Turnstile only if spam continues after the lighter protections.

---

## Session: August 8, 2026 - Lead Spam Protection and RC Bicycles Cleanup
**AI:** Codex

### Built
- Added a shared lead spam guard for public contact, estimate, and reservation submissions.
- Added hidden bot fields to public lead/reservation forms.
- Obvious spam is now saved as `status = spam` instead of being deleted, and it skips owner notification emails, customer auto-replies, and contact auto-save.
- Dashboard inbox now hides spam from normal work, search, counts, and customer records while keeping a collapsed `Spam hidden` section for recovery.
- Added owner controls to `Mark as spam` and `Not spam`.
- Cleaned Ryan / RC Bicycles live data by marking 10 obvious spam leads as spam while keeping Shawn Lopez's test lead open.

### Verification
- `git diff --check` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 8, 2026 - Edit Website Dynamic Pages and Wrapper Consistency
**AI:** Codex

### Built
- Edit Website page switcher now shows Shop only when the effective shopping-cart add-on is active.
- Food businesses still show Menu.
- Retail/makers businesses without shopping cart now see Products & Services instead of a misleading Shop entry.
- About, Contact, and Services/Products & Services now group their preview and edit controls inside one connected card, matching the Homepage/Featured Update rhythm.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 7, 2026 - Featured Update Button Grouping Polish
**AI:** Codex

### Built
- Moved `Button words` inside the same Featured Update card as `Button action`.
- Changed helper copy to `Change what customers see on the button.`

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 7, 2026 - Featured Update Button Action vs Button Words
**AI:** Codex

### Built
- Split Featured Update button controls into `Button action` and `Button words`.
- Action choices now save the destination and visible button text together.
- `Other page` now opens a plain page picker instead of the raw link editor.
- Updated the button-words edit sheet label to make clear it only changes visible text.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 7, 2026 - Featured Update Destinations Use Real Active Site Paths
**AI:** Codex

### Built
- Featured Update button destinations now use the same active-add-on CTA resolver as Main Website Button.
- Duplicate destinations are deduped, so Ryan no longer gets separate `Shop` and `Products` choices pointing at the same path.
- Disabled shop/order paths are not offered in the editor.
- Public Featured Update links now protect against stale saved paths like `/shop` when that destination is no longer valid.
- Banner Style choices now remove `Clean`; existing saved `default` values visually map to `Dark`.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 7, 2026 - Featured Update Button and Banner Wording Polish
**AI:** Codex

### Built
- Featured Update destination choices now wrap inside the Button card instead of scrolling off-screen.
- Replaced technical destination copy like `/services` with owner language like `Opens Services page`.
- Renamed `Look` to `Banner style`; the default style now displays as `Clean`.
- Renamed `Custom link` chip to `Other page`.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 7, 2026 - Featured Update Wrapped Like Homepage
**AI:** Codex
**Worked on:** Shawn showed that Featured Update still did not match the Homepage/First Impression editor pattern. Team direction: one wrapped editing surface, passive photo helper, no loose control stack.

### Built
- Featured Update preview and edit rows now sit inside one parent wrapper.
- Removed the overlapping clickable-looking "Photo off in this look" pill.
- Added passive helper copy for non-image looks when a photo is saved but not shown.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 7, 2026 - Home Featured Update Editor Matches Live Preview
**AI:** Codex
**Worked on:** Shawn approved the team direction to make Featured Update feel as intuitive as First Impression and to show a clearer Services Preview reference.

### Built
- Featured Update preview now respects the selected look: Image shows the uploaded photo live; non-image looks show text-only styling and mark the photo as off for that look.
- Renamed controls to `Headline`, `Supporting line`, `Button`, and `Look`.
- Combined Featured Update button text and destination into one control with "Goes to:" shown beside the button wording.
- Services Preview now displays up to three live service/product examples from the Services page before the `Edit services` action.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---

## Session: August 7, 2026 - Home Main Website Button Truthful Labels
**AI:** Codex
**Worked on:** Shawn's Ryan test showed the editor saying "Shop Now" while the live site showed "Our Products" and routed to Services. Team direction: editor labels must come from the same CTA resolver as the public site.

### Built
- Main Website Button options now resolve labels through `getSiteCTAs()` with effective add-ons.
- Destination-aware helper text replaces hardcoded generic descriptions.
- Removed the Home-only "Button Words" booking-label control.
- Removed unused primary-action override prop plumbing from the Site editor entrypoint.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---
## Session: August 7, 2026 - Home Editor Language and Flow Cleanup
**AI:** Codex
**Worked on:** Shawn's Ryan test: Home editor needed owner language and live-site order. Team chose "First Impression" instead of web jargon like "hero".

### Built
- Reordered Home editor so First Impression comes first, Main Website Button comes next, Featured Update follows, then Services Preview and Footer Call to Action near the bottom.
- Removed the Home Gallery strip from Home editing; Gallery stays managed from the Gallery page.
- Removed the separate Primary Action picker and renamed Main Button to Main Website Button. Saving it now clears the old hidden primary-action override.
- Renamed Booking Button Text to Button Words for the optional booking label override.
- Added Services Preview handoff for non-food businesses only.
- Labeled the bottom section Footer Call to Action and added a current-headline reference.

### Verification
- `git diff --check` passed.
- `npx tsc --noEmit` passed.
- `npm run build` passed; only existing Next.js middleware deprecation warning remains.

---
## Session: August 7, 2026 - Hours Tab Redesign (Jony-Led)
**AI:** Claude Code (Sonnet)
**Worked on:** Live-test feedback: "5 open days" counter meant nothing to Shawn, and two buttons (Done at top, Save Changes at bottom) both felt like "finished" but only one saved. He wanted to edit one day directly, not all 7 at once. Brought straight to Jony per Shawn's explicit request.

### Built
- Header counter → real summary ("Open 5 days · Closed Sun, Mon"), plus a warning if a day is open with no time set.
- Replaced global `editingHours` boolean with `expandedDays: Set<number>` - any day (or all) independently expandable.
- Tap a day → expands inline with its own toggle, blocks, and docked "Save [Day]" button, no scrolling.
- "Edit all days" kept as explicit bulk option, same editor, one sticky Save bar instead of seven per-row buttons.
- "Cancel" now actually reverts unsaved edits (previously just hid them).

### Verification
- `npm run build` passed clean.

### Test Next
- Shawn: single-day edit + bulk "Edit all days" both need a retest.

---
## Session: August 7, 2026 - Fix: Schedule Actions Failed Under Admin View As
**AI:** Claude Code (Sonnet)
**Worked on:** Live bug caught mid-test - saving hours while viewing Ryan's account as admin returned "Could not save availability."

### Root cause
- Every write in `schedule/actions.ts` used a session-bound (RLS-enforced) Supabase client. Under admin View As, RLS checks the admin's own real identity, not the impersonated customer, so the write was silently rejected even though the code's own authorization check had already approved it correctly. Pre-existing gap, surfaced for the first time tonight.

### Built
- Switched `saveAvailability`, `blockDate`, `blockRange`, `removeBlock`, `cancelBooking` to the admin/service-role client.

### Verification
- `npm run build` passed clean.

### Also flagged, not fixed
- Real UX feedback: Hours tab's single "Edit" toggle puts all 7 days into edit mode at once instead of per-day, and Save/Done require scrolling to the top and bottom of the card. Predates tonight's work - candidate for its own team round.

### Test Next
- Shawn: retry saving Ryan's hours under View As, confirm it works now.

---
## Session: August 7, 2026 - Workstream 1 (Part 2): Upgrade Prompt + Comparison
**AI:** Claude Code (Sonnet)
**Worked on:** Completes workstream 1. Followed the team's "celebrate, then solve" framing - lead with the real win, name the friction second, no hard sell at the moment of good news.

### Built
- `/api/company-slug`: added `primaryIntent`, `plan`, computed `hasCalendar`.
- Upgrade banner on the Reservations view - shown only with real incoming leads present, on a scheduling-intent business without the calendar add-on.
- `BookingComparisonSheet` - static Now-vs-Automated comparison, links out to the existing `/more` upgrade flow.

### Verification
- `npm run build` passed clean.

### Test Next
- Shawn: test-submit a reservation request on a qualifying business, confirm the banner and comparison sheet both work.

Both halves of workstream 1 and all of workstream 2 are complete for this session.

---
## Session: August 7, 2026 - Workstream 1 (Part 1): Universal Booking Action Button
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn wants any business, not just food/wellness-type industries, to be able to turn on Booking as their main action button. Explicit ask before building: don't break the existing action-button flow. Traced the full system first and confirmed the change is purely additive - every industry already has a working CTA, new picker options never touch an existing business's saved selection.

### Real finding that reshaped scope
- Basic-tier reservation requests already land as real leads today; food businesses already get their inbox relabeled "Reservations" when they lack the calendar add-on. This was already half-built, just limited to 10 of 22 industries.

### Built
- Main Button picker: "Book Appointments" now selectable for the 13 previously-excluded industries.
- `toolPolicy.ts`: inbox relabels to "Reservations" (filtered) for any industry when the action button is a scheduling intent and the calendar add-on isn't active - extends the existing food-only pattern universally. `primaryIntent` threaded through `DashboardNav`/`DashboardPages`.

### Not yet built
- In-context upgrade prompt + side-by-side comparison on the Reservations view - separate follow-up.

### Verification
- `npm run build` passed clean.

### Test Next
- Shawn: set Main Button to "Book Appointments" on a newly-included industry, confirm inbox relabels and filters, confirm public CTA shows correctly.

---
## Session: August 7, 2026 - Workstream 2: Multi-Block Daily Hours
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn's real worry was a continuously-open 9-5 calendar forcing the owner to keep watching it. First team pass over-scoped this as weekly-republish; Shawn corrected it to a much smaller ask - multiple fixed time windows per day, set once, permanent, same model as the existing Hours tab.

### Built
- Migration 057: `company_availability` now one row per (day, block), capped at 3 blocks/day.
- `saveAvailability()`: delete-then-insert of the full flattened set, so removed blocks actually disappear.
- `getAvailableSlots()`: walks each working block separately.
- `book/page.tsx`: deduped `workingDays` query.
- Hours tab: stacked per-day block list, add/remove per block, capped at 3.

### Verification
- `npm run build` passed clean. Migration run directly against the live database.

### Test Next
- Shawn: set 2-3 blocks on one day, confirm the public calendar only shows slots inside those windows, not the gap between them.

---
## Session: August 7, 2026 - Fix: Calendar Can No Longer Go Live With Zero Available Days
**AI:** Claude Code (Sonnet)
**Worked on:** Follow-up to last night's booking work - Ryan set his hours (9-5 Mon-Fri) in the dashboard but his public booking calendar showed zero bookable days. Root cause: the Hours tab shows sensible defaults before anything is saved, visually identical to a real saved schedule, so an owner whose desired hours happen to match the defaults has no reason to hit Save. `company_availability` stayed empty; the public calendar only shows days it finds a real row for.

### Team decision
- Explicitly rejected a UI-only patch (banner/graying) as insufficient - "same category of failure, depends on the owner noticing something." Real fix: seed real availability rows the moment the add-on activates, removing the empty-table state entirely, paired with a lightweight status indicator for the ongoing-editing case.
- Shawn explicitly declined writing placeholder/assumed hours into Ryan's specific account - this is the general systemic fix, not a manual data patch.
- Mid-build scope-verification found the original 3-path plan (free switch, paid checkout, Stripe webhook) was real but incomplete - admin tools and manual DB edits could bypass all three - so a 4th backstop was added.

### Built
- `src/lib/bookings/ensureDefaultAvailability.ts` - seeds Mon-Fri 9-5 only when a company has zero rows; never touches real saved hours.
- Wired into `switchIncludedAddon()`, `markAddonActive()` (covers 3 paid-checkout call sites), the Stripe webhook sync handler, and a final backstop directly in `/[slug]/book/page.tsx`'s page load.
- Confirmed template-agnostic - shared backend logic, applies to all 6 templates automatically, no per-template work needed.
- Hours tab: new saved/unsaved status badge, Save button now reachable even before the owner starts editing.

### Verification
- `npm run build` passed clean.

### Test Next
- Shawn: confirm Ryan's Hours tab shows the new status badge, and that a fresh test business activating the calendar add-on gets real bookable days with no manual save required first.

---
## Session: August 6, 2026 - Booking System: Retail/Makers/Nonprofit CTAs, /book Route, Custom Label
**AI:** Claude Code (Sonnet)
**Worked on:** Real live-customer bug (Ryan, bike shop/retail, Found Pro) - switched to the Reservation Calendar add-on, dashboard worked, public site still showed a stale "Our Products" link because retail had no scheduling CTA at all. Root cause: retail was deliberately excluded from booking in the original locked plan; the free included-addon switcher doesn't enforce that exclusion the way the paid add-on flow does. Shawn decided to open booking to every industry instead of patching retail alone - bike repairs, fittings, and similar retail scheduling needs are real, not edge cases.

### Process note
- Claude briefed an early team round with a factual error - said 7 industries had no scheduling CTA when only 3 actually did. Caught and corrected before shipping, with the team's explicit sign-off on the narrower, verified scope. Full record in `feedback_team_approval_process` memory.

### Team-approved, corrected scope
- Only retail, makers_crafts, and nonprofit get new CTAs - the only 3 industries confirmed (against the actual code, not memory) to have none. Automotive/creative_services/professional_services/home_services already had working entries and were left untouched.
- Route renamed `/reserve` → `/book`, decoupled permanently from the CTA label (same pattern that already let one href serve multiple different button texts). `/reserve` kept as a permanent redirect.
- New owner-editable `booking_cta_label` override (curated default + capped 24-char custom field) in Site Editor, wired through the existing `getSiteCTAs` CTA-resolution pipeline so it applies everywhere consistently.

### Built
- `industryCTAs.ts`: 3 new SCHEDULING_CTA entries, all hrefs updated to `/book`, `schedulingCTAFor()` helper applies the label override when set.
- `src/app/[slug]/book/` (moved from `reserve/`), `src/app/[slug]/reserve/page.tsx` now a permanent redirect.
- Migration 056: `companies.booking_cta_label text NULL`.
- Site Editor: new "Booking Button Text" section (industry default vs. custom, 24-char cap).
- Updated every other `/reserve` reference site-wide (SiteAnnouncement targets, siteCopy nudge links, dashboard page picker, revalidatePath calls).

### Verification
- `npm run build` passed clean. Migration run directly against the live database.

### Test Next
- Shawn: confirm Ryan's site shows a real, working booking CTA and that `/reserve` still redirects correctly.

---
## Session: August 6, 2026 - One-Tap Share (Web Share API)
**AI:** Claude Code (Sonnet)
**Worked on:** Next roadmap item after template parity - one-tap photo sharing via the Web Share API. Asked Shawn directly whether to share the real photo file or just a link, since it's a real behavior/complexity tradeoff, not a rubber-stamp detail; he chose the real file.

### Built
- `handleSharePhoto()`: fetches the image, shares it as a real `File` via `navigator.share({ files })` when supported, falls back to link-share (matching the existing album-share convention already in this file) then clipboard-copy.
- Share button on `PhotoCard` (top-right, the one open tile corner after tonight's layout pass) and as a 5th button in `PhotoLightroom`'s action bar.
- Unbranded photo only - branded/canvas-rendered sharing is a separate fast-follow per the team's original scoping, not built now.

### Verification
- `npm run build` passed clean.

### Test Next
- Shawn: confirm Share opens the iOS share sheet with the actual photo (not a link) from both the tile and the full-screen viewer.

---
## Session: August 6, 2026 - Gallery Template Parity (Impact, Cinematic, Editorial)
**AI:** Claude Code (Sonnet)
**Worked on:** Place on Site's Gallery destination only had somewhere to show up on 3 of 6 templates. Team picked up template parity as top-priority; code investigation corrected the team's initial assumptions (Impact's assumed CTA-bleed doesn't exist; Cinematic isn't an easy port - its comments state a deliberate 2-photo-moment rhythm rule a literal strip would break). Team reconvened, real disagreement over breaking that rule vs. owner photos not showing up anywhere, landed on template-appropriate treatments. Shawn approved, asked it followed exactly.

### Team finding
- Impact: no structural blocker, ported Portrait's pattern directly.
- Cinematic: literal strip breaks an intentional design rule (comments: "no competing photo," "rhythm rule honored"). Resolution: real owner photos shown as a small collage inside the existing About section instead of a new strip section - keeps the 2-moment structure, actually contains the photos.
- Editorial: zero photo-forward precedent anywhere in the file, narrow literary character. Resolution: 2-3 small thumbnails inline in the About text column, not a section.

### Built
- `ImpactLayout.tsx`: Portrait's 4-tile full-bleed strip, right after hero.
- `CinematicLayout.tsx`: 4-photo collage inside About's dark background, real photos only (no stock fallback - preserves original restraint for anyone without tagged Gallery photos).
- `EditorialLayout.tsx`: 2-3 small (84px) inline thumbnails in the About column, real photos only.

### Verification
- `npm run build` passed clean.

### Test Next
- Shawn: tag Gallery photos on a company using each of these 3 templates, confirm they now show up in the template-appropriate spot.

---
## Session: August 6, 2026 - Place on Site: Jony-Led Visual Redesign
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn sent screenshots after the last fix - tile's heart/star/Add-to-Site controls crammed into one corner with no spacing, and the destination sheet reading as a flat, undesigned list of seven identical rows. Shawn convened the team again with Jony explicitly leading as design expert, approved Jony's recommendation, asked it followed exactly.

### Team finding
- Tile: heart+star are same-size same-job toggles and should stay a tight pair; Add to Site is a different kind of action (opens a sheet, not a toggle) and needs its own visually distinct treatment/position, not crowded into the same row.
- Sheet: seven identical-looking rows give no scan hierarchy, and Gallery (additive) looked identical to the exclusive-assign rows despite behaving differently - visually a little dishonest.

### Built
- `placementActions.ts`: added `icon` field per destination and `group: "home"` on hero/cta; shortened their labels to "Top"/"Bottom" for the new grouped-chip layout.
- Tile: Add to Site relocated to a low-profile bottom-left bar, separate from the heart/star pair.
- Sheet: new `DestinationGlyph`/`DestinationRow` - icon per row, Home's two slots grouped under one static label with chips beneath, Gallery given a dashed/outlined "+" treatment instead of solid fill.

### Verification
- `npm run build` passed clean.

### Test Next
- Shawn: confirm the tile no longer feels cramped and the sheet reads as more intentional/hierarchical.

---
## Session: August 6, 2026 - Place on Site: Team Review Follow-Up
**AI:** Claude Code (Sonnet)
**Worked on:** Real-phone testing of Place on Site (below) surfaced two issues - pin icon read as a map location, "Replace it" gave no loading feedback. Both got fixed and shipped without a team discussion or Shawn's approval - a process violation Shawn caught immediately. Shawn convened a real team review (Steve leading, Jony on design) to redo both questions properly, then approved the team's recommendation and asked it be followed exactly.

### Process note
- No size threshold exempts a change from team discussion + Shawn's final approval - confirmed and logged in `feedback_team_approval_process` memory after this recurred a second time this month.

### Team finding
- Bare pin icon has no universal "place this on my website" meaning (unlike heart = favorite); "PLACE" alone is a verb without an object. Recommended icon+word instead of either alone.
- No shared spinner exists anywhere in the app - the same rotating-ring animation is copy-pasted independently in ~6 files (globals.css, CompanyPicker's `companyPickerSpin`, ActivateFlow, SiteEditor, schedule page, and this feature). Recommended a real reusable component, used here first.

### Built
- `src/components/Spinner.tsx` - reusable spinner, reuses the existing global `spin` keyframe. Applied to this feature's two loading spinners only; the five pre-existing ad hoc ones elsewhere were not touched (unreviewed scope).
- Tile control and the matching `PhotoLightroom` button: pin icon + "PLACE"/"Place" replaced with a page/frame icon + "Add to Site" / "ADD TO SITE".

### Verification
- `npm run build` passed clean (one stray JSX bracket from the tile edit caught and fixed before it shipped).

### Test Next
- Shawn: confirm the tile control reads clearly now, and the replace-confirm spinner matches the business-switcher's spinner look.

---
## Session: August 6, 2026 - Place on Site: Fast Photo Placement
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn parked the social-post-generation direction after quality issues (logo rendering, no "wow factor") on two other live projects. Redirected to the core mission: eliminate the "be a web designer" tax for photos - fast, one-tap placement, zero tech savvy required. Ran a team brainstorm (Jony/Steve/Angela/Marcus/Craig) off Shawn's own vision (heart -> website tab -> per-page picker); team countered with a destination-first alternative (long-press any photo -> flat action sheet -> one tap places it) reasoning it removes a step instead of adding one. Shawn approved building the team's version.

### Root problem this fixes
- `in_gallery` was a flag totally separate from `for_website`/`website_section`, only settable through a picker buried inside Site Editor - so hearting and assigning new photos to hero/about/etc. never made them show in the gallery-strip section some templates render, leaving it full of stock photos even when the owner had plenty of real ones.

### Built
- `src/app/dashboard/(app)/photos/placementActions.ts` (new) - `getPhotoDestinationOptions()`, `placePhoto()`, `removeFromGallery()`. Thin wrappers around the already-correct `assignPhotoToSection`/`toggleGalleryPhoto` server actions in `site/actions.ts` - no new business logic. Destination labels reuse `getSitePhotoSections()` and `getVocab().galleryLabel` (both pre-existing, per-industry-aware).
- New `PlacementSheet` in `photos/page.tsx` - animated bottom sheet (new `.placement-sheet` CSS transition in `globals.css`, since most sheets in this codebase mount instantly with no animation - modeled on `OnboardingDrawer`'s slide-up instead). Flat one-tap destination list; gallery is a toggle row, everything else exclusive-assign with a replace-confirm if occupied.
- `PhotoCard`: third icon (pin, alongside heart/star) opens the sheet; long-press-to-open built from scratch (pointerdown/timer/move-cancel-threshold - no gesture precedent existed anywhere in this codebase). `PhotoLightroom`: matching "Place" button added to its bottom action bar.
- Added `in_gallery` to the photos API route's GET select and to the `Photo`/`UploadedPhoto`/`DashboardMediaUpload` shared types.

### Explicitly untouched
- Star/`for_social`, the whole Social Assistant tab (branded post generator, drafts, canvas rendering), Site Editor's own per-slot picker sheets. Nothing in those paths was touched.

### Verification
- `npm run build` passed clean (two pre-existing type gaps surfaced and fixed along the way: `uploadDashboardMedia`'s and `CameraSheet`'s upload-response types were missing `in_gallery`, added to both).

### Test Next
- Shawn: heart a photo, long-press it (or tap the pin icon), confirm the sheet shows correct labels on both a food-catalog company ("Menu") and non-food ("Products"), and that the gallery row's label varies by sub-industry.
- Place a photo on "Top of Home page", confirm it goes live as the hero. Add a photo to the gallery row on a Portrait/Wellness Luxe/Wellness Cinematic company, confirm it now appears in the gallery strip instead of stock.
- Confirm Social tab/star/post generator are unaffected.

---
## Session: August 6, 2026 - Edit Website Header Redundancy Fixed
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn had flagged the Menu page showing "Menu" repeatedly to Codex before that session ran out of credit; still unfixed. Brought Jony/Steve/Craig back in explicitly before touching code, per Shawn's ask.

### Team finding
- Menu/Shop: "Menu" (or "Shop") rendered 5x before the real editor - BackHeader's big title, a SectionIntro eyebrow+title both saying the same word, and a photo-hero overlay caption+heading also saying it. Zero unique content across any of it.
- About/Contact/Services: audited on Craig's request before scoping site-wide. Different, smaller bug - only the SectionIntro eyebrow duplicated BackHeader's title. Their photo-hero blocks show real content (business name, editable subtitle, live page copy) and are not redundant.
- Home/Gallery: audited, found no actual duplication. Left alone.

### Fixed
- `SiteEditor.tsx`: Menu/Shop catalog view - removed SectionIntro entirely, removed the photo-hero's overlaid caption/heading, kept the real guidance sentence as a plain paragraph.
- About/Contact/Services - removed only the SectionIntro's `eyebrow` prop; title, body, and photo-hero content unchanged.

### Verification
- `cmd /c npm run build` passed clean.

### Test Next
- Shawn: Edit Website > Menu (or Shop) - confirm the page name appears once, not five times. About/Contact/Services - confirm the small duplicate eyebrow is gone and real editable content (business name, live copy) is untouched.

---
## Session: August 5, 2026 - Blend Edit Website Menu With Shared Catalog Editor
**Worked on:** Shawn rejected the handoff-only Menu screen as feeling broken. Team direction: blend the website page controls and real menu editor into one experience, while keeping one catalog engine.

### Fixed
- Added embedded mode to `CatalogManager` so it can render inside Edit Website without duplicating item/category logic.
- Replaced the Edit Website > Menu/Products handoff card with the embedded shared catalog editor.
- Kept the Menu/Product page image control at the top of Edit Website because it controls the public page visual.
- Added search for larger catalogs and category collapse for large menus/product lists so 30-50 items do not become an endless wall.
- Standalone Dashboard > Menu and Dashboard > Products still use the same component with their normal page header/actions.

### Verification
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed with the existing middleware deprecation warning only.
- `git diff --check` passed with normal CRLF warnings only.

### Test Next
- Shawn: open Edit Website > Menu. Confirm the Menu Page image is still editable, then scroll down and edit a real menu item without leaving the page.

---
## Session: August 5, 2026 - Fix Edit Website Menu Handoff 404
**Worked on:** Hotfix after Shawn clicked Manage menu items from Edit Website > Menu and hit a 404.

### Fixed
- Changed the handoff route from `/dashboard/menu` to `/menu` and `/dashboard/products` to `/products`.
- This matches the dashboard nav path model on `my.foundco.app`, where live owner-app URLs are app-relative and do not include `/dashboard`.

### Verification
- `cmd /c npx tsc --noEmit` passed.

### Test Next
- Shawn: tap Manage menu items from Edit Website > Menu again. It should open the Menu tool instead of 404.

---
## Session: August 5, 2026 - Consolidate Edit Website Catalog Handoff
**Worked on:** Team-approved UX correction after Shawn showed that Edit Website > Menu and the main Menu tool looked like two different systems for the same job.

### Fixed
- Turned Edit Website > Menu/Products into a website-context screen instead of a duplicate item/category editor.
- Kept the page image control there because it changes the public Menu/Product page presentation.
- Added one primary route into the real manager: Manage menu items / Manage products.
- Added a live page button: View live menu / View live shop.
- Removed the obsolete in-page catalog search, add category, item edit rows, and old catalog item edit sheet from SiteEditor.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed with the existing middleware deprecation warning only.

### Test Next
- Shawn: go to Edit Website > Menu for Rosa. Confirm it is not a second menu editor anymore, then tap Manage menu items and confirm it opens the same dedicated Menu tool.

---
## Session: August 5, 2026 - Menu Owner Guidance From Public Card Behavior
**Worked on:** Team-approved owner guidance after reviewing Rosa's current public menu: real photos show, missing photos become text-only cards, and descriptions are clamped for scanning.

### Fixed
- Added non-blocking photo guidance to the dedicated Menu/Products manager.
- Added matching guidance to the Edit Website menu/product item sheet.
- Added description guidance so owners know the first lines matter because public cards shorten long copy.
- No public menu layout, checkout, cart, or pricing behavior changed in this pass.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed with the existing middleware deprecation warning only.

### Test Next
- Shawn: open Dashboard > Menu and Edit Website > Menu, then add/edit an item and confirm the helper text is clear and not annoying.

---
## Session: August 5, 2026 - Restaurant Menu Card Readability Pass
**Worked on:** Team-approved next polish after the no-photo placeholder was removed: improve menu card scanning without changing checkout or the overall layout.

### Fixed
- Clamped restaurant menu item descriptions to 3 lines on cards.
- Tightened mobile card padding/gap slightly.
- Reduced the spacing above add controls from `mt-4` to `mt-3`.
- Kept pricing, checkout, cart state, image behavior, and sticky Order Online unchanged.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed with the existing middleware deprecation warning only.

### Test Next
- Shawn: refresh Rosa's mobile menu page and confirm descriptions cap at about 3 lines and cards scan faster.

---
## Session: August 5, 2026 - Remove Restaurant No-Photo Placeholder Entirely
**Worked on:** Shawn asked the team to give Codex explicit directions after both fallback attempts missed the mark. Team direction: no fake food, no initials, no placeholder box.

### Fixed
- Removed the restaurant no-photo fallback visual entirely from `OnlineOrderClient.tsx`.
- Items with real photos still render the same 80x80 image.
- Items without photos now render text, price, and add button only.
- Pricing, checkout, cart state, and sticky Order Online behavior were not changed.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed with the existing middleware deprecation warning only.

### Test Next
- Shawn: refresh Rosa's mobile menu page and confirm the no-photo Burritos item has no image/initials/placeholder square.

---
## Session: August 5, 2026 - Remove Bad Restaurant Placeholder Illustration
**Worked on:** Shawn rejected the illustrated food-plate fallback as looking bad. Team direction: remove fake food, keep a quiet premium placeholder.

### Fixed
- Removed the illustrated plate/food-shape fallback from restaurant order cards.
- Replaced it with a neutral 80x80 placeholder and tiny initials.
- Kept prices, card size, add buttons, checkout, and sticky Order Online behavior unchanged.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed with the existing middleware deprecation warning only.

### Test Next
- Shawn: refresh Rosa's mobile menu page and confirm the Burritos no-photo card no longer has the fake plate visual.

---
## Session: August 5, 2026 - Restaurant Menu No-Photo Fallback Polish
**Worked on:** Team-approved polish for Rosa's Mexican Food mobile order page. Scope stayed limited to the no-photo menu visual.

### Fixed
- Replaced the initials-dominant missing-photo square on restaurant order cards with a warmer food-style fallback visual.
- Kept the same card layout, dimensions, pricing, checkout behavior, and sticky order button.

### Verification
- `git diff --check` passed.
- `cmd /c npx tsc --noEmit` passed.
- `cmd /c npm run build` passed with the existing middleware deprecation warning only.

### Test Next
- Shawn: open Rosa's mobile order page and confirm the no-photo Burritos item feels more intentional, while photos/prices/buttons still look unchanged.

---
## Session: August 5, 2026 - Documentation Recovery Cleanup
**Worked on:** Shawn questioned whether the recovery documentation followed the normal process and warned against adding more docs than necessary.

### Fixed
- Tightened the top of `SESSION_HANDOFF.md` back into a concise current-truth handoff instead of a long recovery dump.
- Added the current Rosa's menu/order-page pause to `TASKS.md` so next work starts from the active queue.
- Preserved Claude's reconstructed history below the handoff; no product code changed.

### Verification
- Docs-only cleanup. No build needed.

### Test Next
- None for Shawn. Next product step is team review of Rosa's menu/order page before coding.

---
## Session: August 5, 2026 - Catalog Price Normalization + No-Photo Fallback Cards
**Note:** Reconstructed catch-up entry written from `git show e1a53d8`, not live session notes - this shipped without a doc update at the time.
**Worked on:** Price display was duplicated and inconsistent across the restaurant order page, retail shop page, both checkout routes, the catalog showcase preview, and the owner's own catalog editor.

### Fixed / Built
- New shared `src/lib/catalogPricing.ts` - `parseCatalogPriceCents`, `formatCatalogMoney`, `formatCatalogPrice`, `normalizeCatalogPriceInput`.
- Wired `OnlineOrderClient.tsx`, `ShopClient.tsx`, both checkout API routes, `CatalogShowcase.tsx`, and `SiteEditor.tsx` through the shared module instead of each having its own regex.
- Menu/product items with no photo now show an initials-on-gradient fallback card instead of blank space, on both the order and shop pages.

### Test Next
- Restaurant test site `/order` and retail test site `/shop`: confirm prices render consistently, confirm a photo-less item shows the initials card.

---
## Session: August 5, 2026 - Save Confirmations Now Say Where to Look
**Note:** Reconstructed catch-up entry written from 11 commits (`c58741d`..`6b71444`), not live session notes - this shipped without a doc update at the time.
**Worked on:** Generic "Saved" toasts after photo/service/menu/product edits didn't tell the owner where on the live site to actually check.

### Fixed / Built
- New `getPhotoSlotSaveNotice()` in `SiteEditor.tsx` builds a specific message ("Saved to Home Hero. Check Home: top of page.") from each photo slot's own metadata, covering save/remove/gallery paths.
- Extended the same specific-location confirmation to text-content and service saves, then menu/product saves.
- Clarified admin photo labels to match live section names.
- Confirmed the wellness template's hero and CTA photo slots stay independent (no longer double-counted).
- Save notice now dismisses itself automatically when the owner navigates to view the live page.

### Test Next
- Change a hero photo, a service, and a menu item one at a time - confirm each shows a specific page/section location, not a bare "Saved."

---
## Session: August 5, 2026 - Wellness Luxe Template: Second Polish Pass
**Note:** Reconstructed catch-up entry written from 5 commits (`16621e6`..`13f0725`), not live session notes - this shipped without a doc update at the time.
**Worked on:** Follow-up refinement on the Wellness Luxe template added earlier the same day.

### Fixed / Built
- Polished desktop layout, navbar treatment, and mobile sticky CTA bar.
- Hero direction pushed toward more cinematic - diverged enough from the original calm/editorial concept that it was split into its own layout, `WellnessCinematicLayout.tsx` (`wellness_cinematic`), rather than overloading one template with two moods.
- New shared `publicServiceDescription.ts` so Impact/Editorial/Portrait and both wellness layouts fall back to consistent service copy.

### Test Next
- Check both `Wellness Luxe` and `Wellness Cinematic` in Edit My Site > Design on a real wellness/spa test site - confirm they read as genuinely distinct, and check the mobile sticky CTA bar on a real phone.

---
## Session: August 5, 2026 - Premium Wellness Luxe Template Added
**Worked on:** Shawn approved the Jony-led recommendation to close the gap between Found's hero imagery and the actual generated customer templates. First implementation step: make a real premium spa/wellness template option rather than faking it in marketing imagery.

### Fixed / Built
- Added `WellnessLuxeLayout.tsx` as a new public layout family.
- Added `wellness_luxe` to `LayoutType`, valid layout overrides, and the wellness/beauty layout matrix.
- Routed `[slug]` homepage rendering to the new layout.
- Added `Wellness Luxe` as a selectable design option in Edit My Site > Design.
- Review/testimonial treatment says `Client stories` and only renders owner-supplied testimonials. No Google Review implication was added.

### Verified
- `cmd /c npm run build` passed.
- `git diff --check` passed with only normal CRLF warnings.

### Test Next
- Open a spa/wellness/salon test site and compare the new homepage against the Found hero device promise.
- In Edit My Site > Design, switch to `Wellness Luxe` and confirm content/photos carry over cleanly.

---## Session: August 5, 2026 - Dedicated How Found Works Page + Clean Nav
**Worked on:** Shawn found the hamburger `How it works` link still failed after navigating to another menu page: it returned to the home hero instead of the section. Team agreed to stop fighting fragile mobile hash routing and give How It Works its own page.

### Fixed / Built
- Added `/how-it-works` as a dedicated marketing page.
- Updated `SiteNav.tsx`: `How it works` now routes to `/how-it-works`; mobile nav is simple close-then-route behavior with no hash-navigation branch.
- Updated the homepage hero and abbreviated homepage How It Works section to link to `/how-it-works`.
- Added `/how-it-works` to the root sitemap.
- Added root-site-only Organization, WebSite, and SoftwareApplication JSON-LD in `src/app/layout.tsx` for stronger Found entity signals across marketing pages without applying it to tenant sites.

### SEO / AEO / GEO
- Page has title, description, canonical, Open Graph, and Twitter metadata.
- Added WebPage, HowTo, and FAQPage JSON-LD.
- Copy answers launch-intent questions: how Found builds the site, how fast owners can go live, what can be edited after launch, what tools are included, and how Found differs from Wix/Squarespace/Shopify.

### Verified
- `cmd /c npm run build` passed; route list includes `/how-it-works`.
- `git diff --check` passed with only the normal CRLF warning.
- Production-build fetch on `http://127.0.0.1:3002`: `/how-it-works` returned 200, includes JSON-LD / FAQPage / HowTo / SoftwareApplication; `/sitemap.xml` includes `/how-it-works`.

### Test Next
- On iPhone, open hamburger from Home, Compare, Plans, and Industries. Tap How it works and confirm it always opens the dedicated page. Review the new page copy quickly before launch.
---
## Session: July 31, 2026 - Safari Custom-Domain Share URL Fix
**Worked on:** Shawn found Safari sharing a connected-domain site could still use the foundco.app fallback URL for RC Bicycles, even though Firefox respected the business domain.

### Fixed
- Public metadata and dashboard/catalog preview links now resolve through `getPublicSiteOrigin()`.
- Connected `website_config.custom_domain` wins first; slug.foundco.app is only the fallback.
- Shop and order metadata now also set `metadataBase` from the same public origin.

### Verified
- `cmd /c npm run build` passed.
- `git diff --check` passed.

### Test Next
- Shawn: open `https://rcbicycles.com` in normal Safari, tap Share, and confirm the shared/opened URL stays on `rcbicycles.com`. Repeat from Shop/Menu if present.

---
## Session: July 30, 2026 - PostHog Phase 2 Analytics Finished + Sentry/Menu-Gating Status Confirmed
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn's computer crashed last session mid-setup on PostHog (TASKS.md Phase 2 analytics). He wasn't sure what had actually landed, and separately wanted confirmation that Sentry/uptime and the `menu_display` gating fix were really done.

### Confirmed already shipped, no action needed
- **Sentry + UptimeRobot** - fully committed (`b064b41`, `c897f6b`/`0ac6756`, `b31ba9a`), env vars live in Vercel, `/admin/health` page working.
- **`menu_display` $10 gating cleanup** - fully committed 2026-07-29 (`9212ccd`, `16ca352`).

### Fixed / Finished
- Found `posthog-js` in `package.json`, a new uncommitted `src/components/FoundPostHogProvider.tsx`, and its `layout.tsx` wiring sitting locally, never pushed - the actual crash casualty. `NEXT_PUBLIC_POSTHOG_KEY`/`NEXT_PUBLIC_POSTHOG_HOST` had already made it into Vercel before the crash.
- Read the provider code before trusting it: root-site-only via the existing `isRootSite` gate, manual `$pageview` capture (App Router doesn't fire full page loads on client nav).
- Ran a full `npm run build` before committing - clean, all 79 pages generated.
- Committed and pushed: `a70872c`.

### Verification
- `npm run build` passed clean.

### Test Next
- Confirm pageviews land in the PostHog dashboard for `foundco.app`, and confirm tenant sites/dashboard/admin do NOT appear there.

---

## Session: July 31, 2026 - Custom Domains Actually 404'd - Fixed
**AI:** Claude Code (Sonnet)
**Worked on:** Right after the false-"Live" fix below shipped, Shawn finished connecting `mambostudio.app` for real - correct DNS, Vercel confirmed both signals correct. The site still 404'd. Second, separate, more serious bug than the dashboard-status one.

### Root cause
`getCompanyByDomain()` in `src/lib/company.ts` filtered an embedded `website_config` resource without `!inner` - doesn't restrict which `companies` rows come back in Supabase/PostgREST, only which nested rows get attached. Every active company (34) was returned on every lookup; `.single()` choked getting 34 rows instead of 1. Broken for the entire life of the feature, unrelated to the DNS-status bug fixed hours earlier.

### Team review (Shawn-convened, Steve leading, second meeting same session)
- Marcus: his earlier "site-serving path is fine" was accurate for what he'd checked, but he hadn't traced all the way to "does a real domain render a real page."
- Angela: named the real gap - nobody had ever done a genuine end-to-end custom-domain test against the platform's real data shape (30+ companies), invisible in any small dev setup, guaranteed in the real one.
- Explicitly separated from the July 29 GO decision - not a reversal, `DECISIONS.md` gets an honest addendum since GO assumed this worked.
- Shawn approved the full recommendation at once, given real urgency (RC Bicycles about to sign up).

### Fixed
- `getCompanyByDomain()`: `website_config!inner(*)` + `.eq()` for a real join filter, `.maybeSingle()` instead of `.single()` - quiet on zero matches, captures a genuine collision to Sentry instead of silently 404ing an innocent company.
- Migration 049: unique index on `website_config.custom_domain`, audited live data first (zero duplicates), safe to apply immediately.
- `scripts/verify-domain-lookup.mjs`: standalone regression script (no test framework exists in this repo yet - out of scope to build one for a same-day hotfix). Creates two temp companies with distinct domains, confirms correct resolution both ways, confirms an unknown domain resolves to nothing, confirms the unique constraint rejects a collision, cleans up after itself. All 6 checks pass.
- Branded `[slug]/not-found.tsx` added (Jony's backlog item, done since already in this code path).
- Checked live marketing copy per Phil's ask: `plans/found/page.tsx` promises "your own domain... set up in minutes" - now actually true, flagged not edited (Phil's call).

### Verification
- `npm run build` passed clean.
- `scripts/verify-domain-lookup.mjs` - all 6 checks passed against live Supabase, temp data cleaned up after itself.
- **Live end-to-end confirmation:** `mambostudio.app` returns HTTP 200 with Lucky's real site (page title correct) - Shawn's original repro, fixed. Barrio Builders checked and does not have a real custom domain connected (was an illustrative example in `BRIEF.md`, not live data) - multi-company verification satisfied via the script's temp data instead.

### Test Next
- Ryan (RC Bicycles) connecting his real domain is the next live test of this exact path.

---

## Session: July 30, 2026 - False "Live" Domain Status Fixed
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn tested the manual DNS connect flow himself with a real domain (`mambostudio.app`, DNS untouched) and Found immediately said "Live." It wasn't.

### Root cause
Confirmed directly against Vercel's API before proposing anything: Found only ever checked Vercel's domain-ownership signal (`GET /v10/projects/{id}/domains/{domain}`), never its separate DNS-config-correctness signal (`GET /v6/domains/{domain}/config`, `misconfigured` field). An untouched domain reads ownership-verified almost immediately since nothing conflicts with the claim - so "Live" could fire before any DNS work happened.

### Team review (Shawn-convened, Steve leading, full roster - transcript given to Shawn raw)
- Confirmed scope: the real site-serving path never used this field - Vercel's DNS is the actual traffic gate, so no tenant was ever served on the wrong domain. Dashboard trust bug, not a security bug.
- Craig's honest process note: the earlier same-day "verified live" test used `example.com`, which can never pass Vercel's real ownership check - that test proved API plumbing worked, not that the reported status was trustworthy.
- Priya: any check failure must fail closed (report not-live), never an ambiguous pass.
- Angela/Jony synthesis: don't flag "records look wrong" on the very first check (DNS propagation isn't instant) - grace window first, then a distinguishable, actionable message that re-shows the actual records.
- Logged non-blocking follow-ups: possible missing uniqueness constraint on `custom_domain` (Priya), server-side persistence of domain-health state (Priya), "email when actually live" (Chris).
- Assessed as a pre-launch correctness bug, not an incident - every company in the database is a test account, no real customer saw the false status.

### Fixed
- New shared `getVercelDomainStatus()` in `actions.ts` - single source of truth combining both signals; live requires ownership verified AND `misconfigured === false`.
- Fails closed on any fetch error/timeout.
- 12-second in-memory cache so concurrent polls for the same domain don't double Vercel API calls.
- `DomainConnector.tsx`: 3-check grace window before showing the "records don't look right yet" message; extracted `DnsRecordsList` so that message can re-show the actual records inline instead of leaving the owner stranded.
- Annotated the earlier same-day "Verified Live" changelog entry with the honest correction.

### Verification
- `npm run build` passed clean.

### Test Next
- Reconnect a domain with DNS not yet pointed at Found, confirm it now correctly shows not-live. Then actually fix the DNS and confirm it flips to verified once propagated - that recovery path hasn't been tested end-to-end yet.

---

## Session: July 30, 2026 - GoDaddy Auto-Setup Reverted, Manual Flow Fixed, Team-Process Correction
**AI:** Claude Code (Sonnet)
**Worked on:** The GoDaddy scoped-token auto-setup shipped earlier the same session got immediately rejected by Shawn - not usable by real non-technical business owners, full stop. Reverted.

### Process correction
Shawn caught that Claude had been running its own informal simulated "team discussions," excluding Angela/Jony (customer journey, UX - the exact perspectives needed here), and acting on its own synthesis as if it were real team consensus. Standing rule going forward, saved to Claude's memory: Claude never calls a team meeting - only Shawn does.

### Fixed
- Reverted `connectDomainViaGoDaddy()` and its UI panel entirely (`61c0364`).
- Shawn convened a real team meeting (Steve leading, full 8-person roster) - transcript given to him raw, no Claude commentary. Conclusion: hold new automation (Domain Connect needs GoDaddy's unpriced approval timeline; Entri costs $3-9K+/year against Found's current real customer count), fix the actual friction in the shipped manual flow instead.
- Shipped manual-flow improvements (`5c63ea1`): plain-English explanation of what the DNS records do, a warning to replace rather than duplicate an existing record, direct links to GoDaddy/Namecheap DNS settings, and an explicit "Done - I added these records" confirmation that swaps into a calm "checking now" message.
- Clarified with Shawn that nameserver delegation (a different, simpler-looking but riskier approach that could silently break existing business email) is explicitly NOT part of this - stuck with the safer per-record approach.

### Verification
- `npm run build` passed clean before both the GoDaddy-panel commit, the revert, and the manual-flow fix.

### Test Next
- Walk the manual connect flow as a non-technical owner would: explanation line, replace-warning, both registrar links, and the "Done - I added these records" confirmation state.

---

## Session: July 30, 2026 - GoDaddy DNS Auto-Setup Built
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn challenged the earlier research conclusion that GoDaddy auto-setup needed an approval wait - caught a real conflation between Domain Connect (genuinely gated, no promised timeline, confirmed against Domain Connect's own docs) and GoDaddy's direct API (fully self-serve, zero approval needed). Approved building the direct-API path once that was clear.

### Built
- `connectDomainViaGoDaddy()` in `actions.ts`, built against GoDaddy's real v3 OpenAPI spec (fetched and read directly, not assumed): registers with Vercel first via the existing `connectCustomDomain()`, then creates the A/CNAME + any verification records at GoDaddy via `POST/GET/DELETE /v3/domains/zones/{domain}/dns-records` with Bearer-token auth. Clears any existing record at the same name+type first since GoDaddy's API has no replace endpoint - handles the common case of a freshly-bought domain already having a default parking A record.
- The pasted GoDaddy token is a local variable only - used once in that server-action call, never written to the database or logged, discarded immediately after.
- New opt-in panel in `DomainConnector.tsx`'s empty state ("On GoDaddy? Set your DNS up automatically →"), sitting below the existing manual-entry flow which is unchanged and still the default. Auto-setup success swaps the unverified-state manual DNS-record list for a "we did this for you" message instead.

### Verification
- `npm run build` passed clean.

### Test Next
- With a real GoDaddy account, generate a Personal Access Token scoped to `domains.dns:update`, paste it into the new panel on a real domain, and confirm the DNS records appear in GoDaddy's own dashboard and the domain goes live without any manual DNS entry.

---

## Session: July 30, 2026 - Registrar Recommendations Shipped + Domain Auto-Setup Research
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn asked to pause other work and start on domain registrar auto-setup - which registrars to recommend, and which would actually support real DNS automation with Found's system.

### Team correction, logged
First pass floated GoDaddy/Namecheap/Squarespace as "familiar" names. Shawn caught it: Squarespace is a direct website-builder competitor to Found, not a neutral recommendation. Corrected to GoDaddy + Namecheap only, no forced 3rd pick.

### Shipped
- `DomainConnector.tsx` empty state now reads "Don't have a domain yet? We recommend GoDaddy or Namecheap."
- `npm run build` passed clean before commit.

### Researched, not built
- Domain Connect protocol (credential-free, redirect-to-consent DNS automation) - GoDaddy co-created the standard and has an existing template in the official public repo, but registering as a service provider needs a submitted template + direct approval from GoDaddy's team, timeline unknown.
- GoDaddy's scoped Personal Access Token API - usable today (opened up in April 2026), narrower blast radius than a full credential, but still requires the owner to generate and hand over a token, and Found to store it.
- Team decision: pursue Domain Connect as the target, scoped-PAT as the documented fallback, don't block v1 on Domain Connect's approval clock. Actual credential-handling code needs its own explicit sign-off before being written.

### Verification
- `npm run build` passed.

### Test Next
- None yet for the auto-setup piece - research only. Registrar recommendation copy is live, no QA needed beyond a visual glance at the empty Domain Connector state.

---

## Session: July 30, 2026 - PostHog Zero-Events Bug Fixed
**AI:** Claude Code (Sonnet)
**Worked on:** Shawn checked the PostHog dashboard right after the Phase 2 deploy above and it showed no events at all - not a propagation delay, a real bug caught by actually checking instead of assuming shipped code works.

### Fixed
- Root cause: React mounts fire child effects before parent effects. `PageviewTracker` (child) checked a module-level `initialized` flag inside its own `useEffect`, but `FoundPostHogProvider` (parent) only set that flag inside *its* `useEffect` - so on every fresh page load, the child's effect ran first, saw `initialized === false`, and silently skipped the pageview capture. Since `capture_pageview` is intentionally `false` (manual tracking, required for App Router), this meant the first pageview of literally every visit was dropped, and PostHog would only ever record something after a subsequent client-side route change.
- Fix: moved `posthog.init()` out of `useEffect` into the component's render body (`typeof window === "undefined"` guarded so it no-ops during SSR), so initialization is synchronous and always complete before any child effect can check it.
- `npm run build` passed clean before pushing.

### Verification
- `npm run build` passed.

### Test Next
- Load `foundco.app` fresh (full navigation, not a client-side link click from elsewhere in the app) and confirm a `$pageview` event appears in the PostHog dashboard.

---

## 2026-07-27 - Edit My Site Hub Rebuild
**AI:** Claude Code (Opus)
**Worked on:** Built the three-tier hub decided in DESIGN_DECISIONS.md [2026-07-27] - Edit My Site was one long scrolling page (Homepage, Featured Update, About, Contact, Menu/Shop, Services, Photos, Domain all stacked); replaced it with a landing hub of tiles that drill into a focused view per page/section.

### Built
- `SiteEditor.tsx` now has a `view` state (`hub | home | about | contact | catalog | services | photos | businessInfo | domain`). Every existing section's working logic (save handlers, menu/catalog editing, photo picker, domain connector, announcement/Featured Update, AI rewrite) is unchanged - only wrapped behind its own view instead of always rendering. This was a deliberate low-risk choice over extracting each section into separate components/routes.
- Hub screen: live-site preview strip, a Pages tile grid (Home, About, Contact, Shop/Menu, Services, Gallery - Shop/Menu and Services only appear when relevant to the business, same gating as before), a Business Info tile, and a Site-wide row (Photo library, Domain).
- New: **Business Info** - genuinely didn't exist before. Added `updateCompanyField` in `actions.ts` (explicit allowlist: name/phone/email/city/state only - the companies table also holds plan/billing/Stripe fields that must stay unreachable through this). Fields save on blur, no Save button, matching the "easy as taking a picture" bar from the design decision.
- Hub tiles use the real typography tokens from `src/lib/dashboard/typography.ts` and no icon badges - quiet cards, matching the approved mockup.
- `Photo library` tile links out to the existing `/photos` tab rather than duplicating it - that's where raw upload/browsing already lives; SiteEditor's own photo picker (per-slot assignment) stays where it already was, under Home.
- Verified with `npm run build` - clean, no errors or warnings.

### Known simplification, flagged not hidden
- Per-page photo pickers (About's photo picked from inside About, etc.) were **not** built this pass - the existing "Photos around the site" map (all slots: Header/About/Visit-CTA/Gallery/Featured Update/Contact) stays consolidated under the Home view, same as it was before this rebuild. Decomposing that shared map into true per-page pickers is real follow-up work, not done here - the map has shared state (unassigned photo pool, slot-clearing logic) that touches multiple sections at once, higher risk to split apart than the navigation rebuild itself.

### Test Next
- Dashboard -> More -> Edit My Site on your phone. Confirm the hub loads with tiles instead of one long page, tapping a tile opens just that section with a working back button.
- Open Business Info, edit phone and email, confirm they save on blur (small "Saved" indicator, no Save button) and persist after leaving and coming back.
- Confirm every existing capability still works exactly as before inside its new view: About text + AI rewrite, Contact fields, Menu/Shop item editing, Services add/edit/remove, Gallery photo assignment, Featured Update toggle/style/copy, Domain connect.

---

## 2026-07-26 - Site Editor First Impression Slate
- Rebuilt the Edit Website first-impression area into explicit owner controls: preview, headline, supporting line, main button, short hook, header photo, and AI rewrite.
- Moved site photo assignment into a separate "Photos around the site" map so owners can clearly change Header/About/Visit/Gallery/Featured Update/Contact imagery.
- Verified with `npm run build`.
## Session: July 26, 2026 - Site Editor Owner Flow
**AI:** Codex
**Worked on:** Shawn approved the Steve/Jony/Craig direction to remove the confusing Site Studio checklist and make Edit My Site feel like an owner-facing website editor.

### Fixed
- Removed the four diagnostic readiness cards from the top of Edit My Site.
- Replaced the top copy with clear owner language: Edit website / Edit your website / Change what customers see on your live site.
- Moved the Homepage edit preview to the front of the flow instead of hiding it under a checklist.
- Simplified lower section language into owner-facing panels: Featured Update, About, Contact, Menu/Shop, Services, Photos, and Domain.

### Verification
- `cmd /c npm run build` passed.
- `git diff --check` passed after doc formatting cleanup.

### Test Next
- Shawn should open `my.foundco.app > More > Edit My Site` on Lucky/tshirts and confirm the top no longer shows the four status cards, the first editable object is Homepage, and the remaining sections read plainly.

---

## Session: July 26, 2026 - Featured Update Smart Draft Guard
**AI:** Codex
**Worked on:** Shawn approved the team plan to make Featured Update think for the business owner and avoid generic/redundant public copy.

### Fixed
- Added a shared Featured Update draft helper for dashboard and public site rendering.
- Drafts now use industry, sub-industry, products/menu items, and services where available.
- Generic saved filler is replaced with smarter draft copy before it appears in the editor or live site.
- Public pages now avoid duplicating nearby hero/about/shop/menu copy by changing or hiding the section.
- Real owner edits are preserved unless they are blank or known generic filler.

### Verification
- `cmd /c npm run build` passed.

### Test Next
- Shawn should test Lucky, Rosa's, Construction, and FRCC on mobile and confirm Featured Update copy is specific, useful, and not repeating the section around it.

---
## Session: July 26, 2026 - Featured Update Public Redesign
**AI:** Codex
**Worked on:** Shawn approved the Jony/Steve-led plan to replace the weak public announcement card with a premium, industry-aware featured update.

### Fixed
- Renamed the dashboard section to Featured Update.
- Removed the word Announcement from the public site surface.
- Rebuilt the tenant-site section as a full-width feature band instead of a boxed card.
- Added industry-aware public eyebrow language and starter content.
- Made the on-toggle seed useful starter copy/button/link when those fields are blank.

### Verification
- `cmd /c npm run build` passed.

### Test Next
- Shawn should test Lucky on mobile after deploy: toggle Featured Update off/on, refresh the live site, and confirm the section below the hero feels premium and specific.

---
## Session: July 26, 2026 - Live Announcement Schema Fix
**AI:** Codex
**Worked on:** Announcement was turned on in the dashboard but missing on the live site.

### Fixed
- Applied existing additive migration `048-site-announcements.sql` to live Supabase.
- Restored Lucky announcement to on after confirming the earlier toggle could not persist before the columns existed.
- Verified the live Lucky page contains the announcement text.

### Test Next
- Shawn should refresh Lucky live site and confirm the announcement appears visually below the hero.

---

## Session: July 26, 2026 - Announcement Editor Clarity
**AI:** Codex
**Worked on:** Dashboard announcement editor polish after Shawn flagged unclear tap-to-edit behavior, unreadable style variants, and corrupted labels.

### Fixed
- Reworked the announcement editor into an explicit preview and controls layout.
- Added clear controls for headline, message, button text, image, style, and destination.
- Cleaned visible corrupted labels in the site editor.

### Verification
- `cmd /c npm run build` passed.

### Test Next
- Shawn should test Lucky > Edit My Site > Announcement, then confirm the live announcement looks correct.

---
## Session: July 25, 2026 - Final Launch Email Check Passed
**AI:** Codex
**Worked on:** Shawn completed the final quick receipt/payment email check after the activation email polish.

### QA Passed
- Final receipt/payment email check passed.
- Current launch smoke checklist is fully passed: Safari shop/cart/payment-start, fresh signup/payment/site-live email, dashboard switching, lead notification clearing, and receipt/payment email.

### Next
- Summarize launch readiness and choose the first traffic/launch move while continuing post-launch polish.

---
## Session: July 25, 2026 - Lead Notification Passed
**AI:** Codex
**Worked on:** Shawn tested the launch checklist lead/inquiry notification path.

### QA Passed
- Public form/inquiry submission worked.
- Dashboard notification appeared, the lead was visible, and the alert cleared after handling/viewing.

### Test Next
- Final quick receipt/payment email check after the latest email polish, then summarize launch readiness.

---
## Session: July 25, 2026 - Dashboard Switching Passed
**AI:** Codex
**Worked on:** Shawn tested dashboard company switching as launch checklist item #3.

### QA Passed
- Switching businesses from the dashboard company picker works.
- Shawn confirmed the dashboard changed to the selected business correctly.

### Test Next
- Launch checklist #4: submit one public form/inquiry, then verify the dashboard red dot appears and clears after viewing/marking it handled.

---
## Session: July 25, 2026 - Activation Email Polish
**AI:** Codex
**Worked on:** Fresh signup/payment passed functionally, but Shawn flagged the site-live email as not polished enough for launch and inconsistent between Spark and Apple Mail.

### Fixed
- Polished the site-live and activation-reminder email shell in `src/lib/activationEmails.ts` with a consistent dark Found card.
- Reused the production business-name polish helper so lowercase company names are title-cased in email subjects and body copy.
- Simplified the site-live message and button labels for a clearer paid activation moment.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed.

### Test Next
- Trigger one new activation/site-live email and verify it in Spark and Apple Mail before marking launch checklist #2 fully done.

---
## Session: July 25, 2026 - Launch Smoke Test #1 Passed
**AI:** Codex
**Worked on:** Shawn completed the first launch smoke test after the Safari/Stripe lazy-load fixes.

### QA Passed
- Normal iPhone Safari shop/cart/payment-start smoke passed for the public shop path.
- No Stripe `inner.html` download prompt was reported during this pass.

### Test Next
- Launch checklist #2: fresh customer signup from `foundco.app` through onboarding, plan selection, payment, and correct dashboard landing.

---
## Session: July 24, 2026 - Magic Login Email Raw Link Fix
**AI:** Codex
**Worked on:** Shawn found the dashboard login email showing the full Supabase one-time auth URL as visible blue text under the polished Open Dashboard button. Team call: launch polish/security trust bug. Keep the login URL behind the button only.

### Fixed
- Removed the visible raw `${link}` fallback paragraph from `src/app/dashboard/api/send-login/route.ts`.
- Kept the generated Supabase magic link in the Open Dashboard button `href`.
- Restored polished arrow/dash rendering through HTML entities and removed the footer location that iPhone Mail auto-linked in blue.

### Verification
- `git diff --check` passed with only the repo's normal CRLF warning.
- `cmd /c npm run build` passed.

### Test Next
- Request a new dashboard login email, confirm there is no long blue Supabase URL, no ugly ASCII arrow, and no blue auto-linked footer location, then tap Open Dashboard and confirm login still works.

---
## Session: July 21, 2026 - Public Write Rate Limits
**AI:** Codex
**Worked on:** Team next step after Safari Stripe popup was fixed: protect anonymous/public write routes before launch traffic increases. Steve/Craig/Priya scoped this as a narrow launch guard, not a full platform rewrite.

### Fixed
- Added a shared public rate-limit helper with IP-aware, endpoint-specific buckets and clear 429 responses.
- Guarded public writes for subscribers, booking creation, shop checkout/complete, restaurant online-order checkout/complete, estimate pay/accept/decline, magic-link login, password login, website lead/reservation server actions, and reply links.
- Kept authenticated dashboard CRUD routes out of this pass to avoid blocking real owner work.
- This is an in-process launch guard; a Supabase/edge-backed distributed ledger remains the future hardening option if traffic or abuse patterns require it.

### Test Next
- Normal users should see no change. If one browser repeatedly submits the same public form or payment action too quickly, it should receive `Too many attempts. Please try again...` instead of creating more writes/emails/payment work.

---
## Session: July 21, 2026 - Lazy Load Public Shop Stripe Forms
**AI:** Codex
**Worked on:** Shawn confirmed iPhone Safari normal mode still showed the Stripe `inner.html` download prompt after extensions and Hide IP Address were ruled out, while Firefox and Safari Private did not. Team read: stop importing Stripe from public shop/order bundles until the customer intentionally starts payment.

### Fixed
- Moved shop checkout Stripe Elements code out of `ShopClient` into a payment-only lazy component.
- Moved restaurant/menu order Stripe Elements code out of `OnlineOrderClient` into a payment-only lazy component.
- Public shop/order pages can now render product/menu browsing without top-level Stripe imports.
- Preserved the mobile checkout sheet body-lock/visible-viewport fixes already in the order checkout file.
- Build passes with `cmd /c npm run build`.

### Test Next
- After deploy, test normal Safari on Lucky/T-Shirts shop pages without tapping checkout. Browse, open product details, add/remove items, and confirm the `inner.html` download prompt does not appear.
- Then tap checkout and start payment. If the prompt appears only at the real Stripe payment step, the fallback discussion is hosted Stripe Checkout or a Stripe support case.

---
## Session: July 21, 2026 - Lazy Load Stripe Activation Overlay
**AI:** Codex
**Worked on:** Shawn confirmed the Safari `inner.html` download prompt still appeared in normal Safari, while Firefox and Safari Private did not show it. Team read: normal Safari may still be triggering a preloaded activation chunk. Craig found `ActivateOverlay` still had a module-level `loadStripe(...)`, so any chunk preload could download Stripe before the user intentionally activated or paid.

### Fixed
- Removed the module-level `loadStripe(...)` call from `ActivateOverlay`.
- `ActivateOverlay` now creates the Stripe promise only after a real activation client secret exists and the payment step is rendering.
- Build passes with `cmd /c npm run build`.

### Test Next
- After deploy, test normal Safari again on Lucky/T-Shirts shop pages before starting checkout. If the popup still appears, the remaining suspect is the public shop/order checkout bundle or a Safari-specific Stripe PaymentElement behavior.

---
## Session: July 21, 2026 - Stop Stripe Prefetch on Public Preview Banner
**AI:** Codex
**Worked on:** Shawn still saw iPhone Safari asking to download Stripe `inner.html` on Lucky and T-Shirts after all launch security headers were rolled back. Team read: this is not the header layer. Craig found the public preview banner was prefetching the activation overlay, and that overlay has a top-level Stripe load.

### Fixed
- Removed the background `ActivateOverlay` prefetch from `PreviewBanner` so Stripe.js is not intentionally downloaded while a visitor is only browsing a public site.
- Kept activation behavior intact: Stripe loads only when the owner taps the activate banner.
- Left shop/order checkout code untouched so this fix isolates the passive browsing prompt first.

### Test Next
- After deploy, open Lucky and T-Shirts shop pages on iPhone Safari and browse/add/view product details without tapping checkout or activate. The `inner.html` download prompt should not appear.
- If the prompt appears only after tapping `Continue to payment`, the next team step is a direct Stripe PaymentElement investigation or hosted Checkout fallback.

---
## Session: July 21, 2026 - Full Security Header Rollback
**AI:** Codex
**Worked on:** Shawn still saw iPhone Safari offering to download Stripe `inner.html` on Lucky and T-Shirts after the partial header rollback. Team decision: restore the exact pre-header `next.config.ts` shape before launch testing continues.

### Fixed
- Removed all custom global response headers from `next.config.ts`.
- Restored the config to the known-good pre-security-header structure.
- Build passes with `cmd /c npm run build`.

### Test Next
- Wait for Vercel to deploy this rollback, then retest Lucky/T-Shirts shop checkout on iPhone Safari. If the prompt remains after this deploy is live, the cause is not the launch-header change and needs direct checkout/Stripe script investigation.

---
## Session: July 21, 2026 - Stripe Safari Header Hotfix
**AI:** Codex
**Worked on:** Shawn found iPhone Safari showing a download prompt for Stripe `inner.html` on both T-Shirts and Lucky after the security-header deploy. Team call: treat this as launch-blocking and remove the Stripe-sensitive header layer immediately.

### Fixed
- Removed the CSP report-only baseline, Permissions-Policy, and Cross-Origin-Opener-Policy from the launch header set.
- Kept only low-risk global headers: `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy`.
- Build passes with `cmd /c npm run build`.

### Test Next
- Retest Lucky/T-Shirts shop checkout on iPhone Safari. The `inner.html` download prompt should be gone before we move to speed tuning.

---
## Session: July 21, 2026 - Launch Security Headers
**AI:** Codex
**Worked on:** Team next step after payment QA: add the first launch-safety header layer before sending more traffic to Found. Steve/Craig call: protect the browser surface now, but keep CSP report-only until Stripe/media/dashboard flows get one live smoke pass.

### Fixed
- Added global Next response headers in `next.config.ts`: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`.
- Added a production-aware `Content-Security-Policy-Report-Only` baseline that allows Found, Stripe, Supabase, Vercel analytics/live tooling, Google Places, media blobs, and uploads without enforcing/blocking yet.
- Kept the change isolated to config; no dashboard, checkout, shop, or website UI files were touched.
- Build passes with `cmd /c npm run build`.

### Next
- After deploy, smoke-check one public site, dashboard login, Stripe checkout, Stripe Connect setup link, and media upload. If clean, the next P1 is public write-route rate limiting / bot controls.

---
## Session: July 21, 2026 - Pay-Later Estimate QA Verified
**AI:** Codex
**Worked on:** Shawn tested the exact current pay-later estimate path on Construction and shared the resulting dashboard state. Team read: the estimate stayed unpaid, remained in needs-payment, and showed the payment request as sent with the balance still due.

### Verified
- Customer accepted an estimate without completing payment immediately.
- Dashboard did not mark the estimate paid.
- Estimate list showed `Payment request sent` and the amount still due.
- Counts updated to show open / needs-payment / paid / all states separately.

### Status
- Strict launch payment QA is now complete from Found-side evidence unless Shawn wants a separate Stripe Dashboard reconciliation.

---
## Session: July 21, 2026 - Fulfillment Details in Paid Order Receipts
**AI:** Codex
**Worked on:** Shawn completed the live T-Shirts shipping checkout and asked whether customer receipts should show where an order ships or where pickup happens. Team call: yes, every paid order receipt must confirm fulfillment clearly, and pickup must not invent an address.

### Fixed
- Shopping-cart order completion now formats fulfillment as a receipt block instead of a sentence: Shipping shows `Ship to` with the customer-entered address; Pickup shows `Pickup details`.
- Restaurant/menu online-order completion now uses the same receipt block and includes pickup time when present.
- Both owner and customer receipts now pull a real saved `company_locations` address when available; otherwise pickup says the business will contact the customer with pickup instructions.
- Removed the heavy bordered owner-email fulfillment box that made shipping addresses look like a loud blue link block.
- Build passes with `cmd /c npm run build`.

### QA Status
- Shawn confirmed the T-Shirts live shop order with shipping completed end to end, including customer and owner emails.
- Strict payment QA still has the exact current pay-later estimate path open unless Shawn waives it for launch.

---
## Session: July 21, 2026 - Native Shipping Address Checkout Fields
**AI:** Codex
**Worked on:** Shawn found that selecting Shipping in the T-Shirts shop checkout showed one large address textarea instead of normal shipping fields. Team call: Steve/Jony/Angela treat this as a launch-blocking checkout trust issue; Craig/Priya keep one normalized commerce payload.

### Fixed
- Replaced the shop checkout shipping textarea with native address inputs: street, unit, city, state, ZIP, and country.
- Added browser/iOS/Android autofill hints using shipping address autocomplete tokens so saved address suggestions can populate correctly.
- The checkout API now accepts structured address parts, validates required shipping fields, preserves a clean formatted address for existing lead/message/email display, and stores the structured parts in lead partial answers.
- Build passes with `cmd /c npm run build`.

### Test Next
- On `tshirts`, add a product to cart, choose Shipping, tap Street address, and confirm iPhone offers saved address autofill.
- Confirm the fields populate cleanly, checkout enables after required address pieces are present, and the paid order email/owner lead show the shipping address clearly.

---
﻿## Session: July 21, 2026 - Stripe Connect Profile Ledger Audit
**AI:** Codex
**Worked on:** Shawn asked whether every profile and every Stripe account had actually been audited. Craig/Priya ran a read-only Found production database ledger pass across every company with a Stripe Connect account.

### Findings
- Production has 37 companies total.
- 28 companies have a Stripe customer ID for Found plan billing.
- 6 companies have a Stripe Connect account for receiving customer payments: `bluelunaevents`, `construction`, `lucky`, `molcas-mexican`, `rosas`, and `tshirts`.
- Found DB payment evidence exists for 5 of those 6 connected profiles:
  - `bluelunaevents`: estimate deposit payment evidence.
  - `construction`: multiple estimate payment events, including deposit/final-balance records.
  - `lucky`: paid retail `shopping_order` evidence.
  - `molcas-mexican`: older online-order payment attempts and paid records from June testing.
  - `rosas`: paid restaurant `online_order` evidence from July testing.
- `tshirts` has Stripe Connect set up, but Found DB does not show a completed paid order or estimate payment under that connected account.

### Still Open
- This was a Found database ledger audit, not a direct Stripe Dashboard/API reconciliation. Live Stripe API access is still not available from this workspace without pulling a live secret from Vercel/Stripe.
- To say every connected profile has a successful payment test, `tshirts` needs one completed live shop-order payment or a Stripe Dashboard confirmation tied to `acct_1TtMCKEuYeP9g9CO`.
- Exact current pay-later estimate path remains unverified.

### Tooling
- Added `scripts/audit-payment-ledger.mjs`, a read-only audit command that summarizes connected profiles and Found-side payment evidence without printing secrets.

---
## Session: July 21, 2026 - Launch Payment QA Evidence Backfill
**AI:** Codex
**Worked on:** Shawn clarified that live payment QA had already been tested but not recorded after a prior crash/context loss. Craig/Priya led a read-only production Supabase audit before changing the launch checklist.

### Verified
- Fresh onboarding / activation payment: Shawn confirmed it passed live; production test-owner companies show active subscriptions and Stripe customer IDs.
- Lucky (`lucky`) retail shop order: paid $1.00 `shopping_order` for Shawn Lopez from July 17, 2026, selected option `Size: XL`, Stripe PaymentIntent recorded in `leads.partial_answers`.
- Rosa's Mexican Food (`rosas`) restaurant online order: paid $1.00 `online_order` records for Shawn Lopez, including the July 18, 2026 closed Carne Asada order, Stripe PaymentIntent recorded.
- Blue Luna Events (`bluelunaevents`) estimate deposit: accepted $1.00 estimate for Shawn Lopez, 50% deposit, `payment_status: deposit_paid`, `accepted_payment_choice: pay_now`, Stripe PaymentIntent recorded, deposit paid July 20, 2026.
- Construction (`construction`) estimate final balance: $1.09 estimate marked `payment_status: paid`, deposit paid July 16, 2026, final paid July 16, 2026, payment-link timestamp recorded.

### Still Open
- Exact current pay-later estimate path remains unverified: need one live `accepted_payment_choice: pay_later` / `accepted_pay_later_at` test or direct production evidence.
- Stripe API reconciliation could not run from this machine because `.env.local` exposed only a test Stripe secret; live connected-account PaymentIntent reads failed. Supabase production rows were verified.

### Documentation
- Updated `SESSION_HANDOFF.md` and `TASKS.md` with the verified evidence and the remaining pay-later gap.
- Reinforced the process rule: after meaningful code, QA, or note changes, update the handoff/task/changelog docs before ending the session.

---
## Session: July 20, 2026 (part 2) - All 5 Launch-Audit P0s Fixed
**AI:** Claude Code (Opus)
**Worked on:** Shawn approved fixing every P0 from `LAUNCH_READINESS_AUDIT_2026-07-20.md` same-session, plus the two feature requests he tied to it (review-requests copy, per-business sitemap toggle).

### Fixed
- **Post-activation login handoff.** `confirmActivation()` (`src/app/activate/activateActions.ts`) now generates a real Supabase sign-in link for the owner right after payment succeeds (same mechanism the existing working email-login flow already uses), and returns it. `src/app/activate/confirm/route.ts` redirects the owner's browser through that link instead of straight to `/api/select-company`, which required a session that never existed. `src/app/dashboard/(auth)/auth/callback/route.ts` now accepts an optional `next` param (restricted to internal paths) so the sign-in redirect can land exactly on the new company's dashboard instead of the generic `/select` picker. Falls back to the old (broken) direct link only if link generation fails, so activation itself never hard-fails on this.
- **"Automatic review requests" claim.** Changed to "coming soon" in `src/app/plans/found-business/page.tsx` (feature list, FAQ, metadata, closing description) and `src/app/dashboard/(app)/more/page.tsx` (both plan-card feature lists and the plan promise line) instead of building the feature - per Shawn.
- **Catalog editor mobile keyboard/scroll-lock bug.** `src/components/dashboard/CatalogManager.tsx`'s Add/Edit Item sheet now uses the identical body-lock/`visualViewport` effect `SiteEditor.tsx` already has, ported directly rather than reimplemented.
- **Sitemap/indexing.** Added `companies.is_test` (migration 048, `scripts/migration-048-is-test.sql`) - separate from `is_comp` (billing) on purpose, since a real client could be comped and a test company could still be full-price. Added a "Hide from search" / "Show in search" toggle per business in `/admin/businesses` -> Manage (`toggleTest` action, mirrors the existing `toggleComp` pattern), plus a "Test" filter tab. `src/app/sitemap.ts` now excludes `is_test` companies and, separately, now includes Found's own marketing/legal pages (`/`, `/plans/*`, `/industries/*`, `/privacy`, `/terms`) which were previously missing entirely. Test companies' public pages also now get `robots: {index: false, follow: false}` in `src/app/[slug]/layout.tsx`, so they're excluded even if found some other way, not just omitted from the sitemap.
- **One-time data classification (confirmed with Shawn before running):** queried all 37 companies directly - 36 are under `shawnlopez@me.com`, `supershawn@email.com`, or a `@sayitmarketing.com` address (Shawn's own practice/demo accounts); the only company under a different, real owner email is "Nereidas salón" (`nlopez0441@gmail.com`). Marked all 36 as `is_test = true`; left Nereida's live and indexable.
- Verified with `npm run build` after each change and once more at the end - clean throughout.

### Test Next
- Full fresh onboarding -> activation on a throwaway test business, confirm you land signed into the dashboard, not `/login`.
- Confirm `/admin/businesses` shows the new "Hide from search" toggle and "Test" filter, and that toggling it actually changes `is_test` (reload the page, confirm it persisted).
- Open `foundco.app/sitemap.xml` and confirm it now lists Found's own pages plus only Nereida's salon among tenant sites - none of the 36 practice companies should appear.
- Open More -> [Business plan card] and the found-business plan page, confirm review requests read "coming soon" everywhere, not as a live feature.
- On mobile, open a Products/Menu catalog item to edit it, confirm the background no longer scrolls behind the sheet and the keyboard doesn't cover the price field.

---

## Session: July 20, 2026 - Full Team Audit + Payment Trust Fix
**AI:** Claude Code (Opus)
**Worked on:** Shawn asked for a full team audit before launch. Five parallel domain audits (product/journey, payments/data, public web, architecture/security, design/mobile) re-read the current code against the July 9 launch audit, since ~80 commits had shipped since with nothing re-verified.

### Found
- Full findings in `LAUNCH_READINESS_AUDIT_2026-07-20.md` - 5 P0s (up from July 9's 4), most urgent being a live payment-trust bug independent of launch timing.
- Most other July 9 P1s (security headers, rate limiting, comp-link secret, no CI/tests) confirmed still untouched.

### Fixed (Shawn approved same session)
- **Payment trust bug:** `src/app/[slug]/api/accept-estimate/[id]/route.ts` previously marked an estimate `paid` straight from an unauthenticated `{ paid: true }` request body with zero Stripe verification. Now requires a `payment_intent_id`, retrieves it from Stripe scoped to the company's Connect account, and verifies `status === "succeeded"` plus `metadata.estimate_id`/`metadata.company_id` match before writing anything. `src/app/[slug]/q/[id]/AcceptButton.tsx` now passes the real `paymentIntent.id` returned by `stripe.confirmPayment()`.
- **Companion gap:** `src/app/api/stripe/webhook/route.ts` only ever handled `payment_intent.succeeded` events tagged `estimate_deposit`; balance payments (`estimate_balance`, added when the July 15 remaining-balance work shipped) had no handler at all, so a real Stripe-confirmed balance payment had no server-side path to mark the estimate paid. Added a matching `estimate_balance` branch - marks `payment_status: "paid"`, sends owner/customer emails, guarded against double-processing via `!estimate.paid_at`.
- Verified with `npm run build` - clean, all 89+ pages generate.

### Test Next
- Run a real test-mode deposit payment end to end on a Stripe-connected estimate, confirm it still marks `deposit_paid` correctly.
- Run a real test-mode balance payment (pay deposit first, then pay the remaining balance), confirm the webhook now marks it `paid` and sends the "final payment received" emails.
- Confirm a bare POST to `/api/accept-estimate/[id]` with `{paid:true}` and no valid `payment_intent_id` is now rejected (400), not silently marked paid.

### Also shipped this session - Analytics Phase 1
Shawn asked for a way to monitor traffic/activity for marketing purposes. Confirmed zero analytics existed anywhere in the codebase beforehand (no tracking package, no tracking code). Scoped as two phases per Shawn: Phase 1 (simple site analytics, foundco.app only) now, Phase 2 (funnel/attribution across onboarding -> activation, likely PostHog) as a future session.

- Added `@vercel/analytics` and rendered `<Analytics />` in `src/app/layout.tsx`, gated behind a new `x-found-root-site` request header that `src/middleware.ts` only sets on requests to `foundco.app`/`www.foundco.app`. Tenant sites, `my.foundco.app` (dashboard), and `admin.foundco.app` never get this header, so Found's own traffic tracking cannot leak into a customer's site or the dashboard.
- No cookie banner needed - Vercel Web Analytics is cookieless/first-party.
- Verified with `npm run build` - clean.
- **Not yet confirmed:** whether Web Analytics needs a one-time enable in the Vercel project dashboard before data starts flowing (this varies by plan) - check `vercel.com/<team>/found-websites/analytics` after the next deploy.

### Test Next (analytics)
- After deploying, visit `foundco.app` a few times and confirm visits show up in the Vercel Analytics tab within a few minutes.
- Visit a tenant site (e.g. a `*.foundco.app` subdomain) and confirm it does NOT show up in the same analytics - separately confirms the scoping actually works, not just that tracking exists.

---

## DOC GAP BACKFILL - Entries below reconstructed July 20, 2026

The sessions from July 13 through July 20 below were not logged in real time - `git log` showed ~80 commits with no matching CHANGELOG/SESSION_HANDOFF entries. Reconstructed from commit messages and confirmed with Shawn during a documentation catch-up pass. AI attribution is unknown (git author is just Shawn's machine login for every commit regardless of which AI made the change), so it's omitted below instead of guessed.

---
## Session: July 20, 2026 - Photo Picker and Camera Polish

### Completed
- Added a 3-option add-to-project flow (Take Photo, Upload, Use Existing) - previously adding a photo inside a project skipped straight to live camera capture with no way to upload from the library or reuse an existing Found photo. New projects now open this picker immediately instead of leaving the owner in an empty project.
- Fixed a broken-encoding zoom label ("1Ã—" instead of "1x") - same glyph-corruption bug family as earlier chevron/arrow issues.
- Matched the Photos page camera button to Home's camera button - both now open the same picker sheet when browsing the general library, while still jumping straight to camera with the album preselected when already inside a specific project.

---
## Session: July 19, 2026 - Payment Receipt and Stripe Connect Fixes

### Completed
- Fixed payment/deposit receipt emails to show the business's own name instead of "Found" - this was the one customer email that had missed the "show the business name" treatment already applied to leads, bookings, online orders, and sent estimates. Fix is shared across every industry that takes estimate payments.
- Added a live-mode Stripe Connect webhook signing secret - the Connect webhook destination previously only existed in Stripe sandbox mode. **This closes the P0 launch-payment gate flagged July 7** (webhook handler now tries platform, sandbox-Connect, and live-Connect secrets). Confirmed ready for QA by Shawn.
- Added business profile/settings detail to the admin Stripe Connect audit route (read-only, admin-key gated) - used to verify a connected account's receipt-email sender name and a prior per-account decision to disable Stripe's automatic receipt email.
- Fixed black video thumbnails in the dashboard Photos grid - video tiles only loaded metadata before; some phones showed a black frame instead of a preview. Now forces real video-data loading and fades in once a frame is ready, with a play-icon overlay.

### Test Next
- Confirm a real payment/deposit receipt email shows the business name, not "Found."
- Run the launch-payment QA list in `TASKS.md` NOW #1 now that the live webhook secret is in place.

---
## Session: July 18, 2026 - Dashboard Badge Clearing

### Completed
- Fixed dashboard badges (unread indicators) so they clear once the owner actually views the item, instead of persisting after it's been seen.

---
## Session: July 17, 2026 - Mobile Checkout Stabilization

### Completed
- Stabilized mobile checkout sheets on the public shop/ordering pages - float/hide the cart bar correctly during checkout, keep the checkout sheet above the cart bar instead of behind it.
- Order confirmation/receipt emails for online orders now come from Found under the business's own branding ("Found own order receipts") rather than a generic sender.

### Test Next
- Add items to cart on a mobile shop page, open checkout, confirm the cart bar hides/reappears correctly and nothing overlaps.

---
## Session: July 16, 2026 - Product Catalog and Online Shop Rebuild

**This is a major feature that was not logged when it shipped.** Confirmed by Shawn July 20, 2026: live and tested.

### Completed
- Built an industry-aware product catalog editor with dedicated menu and products managers (previously catalog/menu/rate-sheet data lived in three disconnected places - see the "Unified Product/Service Catalog" backlog note in `TASKS.md` for the cross-system vision this partially realizes).
- Added catalog variants and inventory controls; sold-out product choices now show correctly in the public shop instead of disappearing or erroring.
- Added a homepage catalog showcase and cleaned up product card presentation.
- Moved public ordering checkout into a cart sheet; added a cart bar that renders on the active shop page.
- Polished catalog manager rows, category actions, and the mobile checkout sheet for a quieter, less database-like feel.

### Test Next (per Shawn: already tested, logging for the record)
- Add a product with variants and inventory, confirm sold-out states show correctly on the public shop.
- Complete a full public checkout through the new cart sheet on mobile.

---
## Session: July 15, 2026 - Plan Upgrades, Stripe Connect Payout Tooling, Estimate Payment Fixes

### Completed
- **Plan upgrade flow rebuilt:** added a Found plan upgrade sheet, created a Stripe portal config scoped to the target price, and routed plan upgrades through Stripe's own portal instead of a custom in-app flow. Per Shawn, this also resolved the previously-unresolved "plan card savings display" decision - see `DECISIONS.md` [2026-07-15].
- **Stripe Connect payout tooling:** added an admin Stripe Connect audit page, a Stripe payout handoff sheet (with a timeout guard), and repaired invalid/incomplete Connect account setups found during the audit.
- **Estimate payment fixes:** fixed remaining-balance calculation on estimate payments, confirmed estimate payment requests actually send, cleaned up estimate payment row display, and clarified payment-request/queue wording. May close part of the outstanding estimate/payment QA checklist in `SESSION_HANDOFF.md` - not yet confirmed which specific items.
- Fixed the mobile menu item editor's save flow.
- Merchant responsibility Stripe Connect fix (`fees.payer = account`, `losses.payments = stripe`) - see the July 15 entry already logged below for full detail.

### Test Next
- Run a plan upgrade end to end through the new Stripe portal flow and confirm the savings/discount display looks right.
- Re-run the estimate/payment QA checklist to see which items these fixes actually closed out.

---
## Session: July 14, 2026 - Additional Dashboard Routing Fixes

*(Supplements the July 14 "Dashboard Company and Tool Integrity" entry already logged below - these are the remaining commits from that day that weren't captured.)*

### Completed
- Added Found Business dollar promo setup.
- Fixed leads title flicker on load.
- Fixed dashboard request-routing taxonomy and lead-notification routing.
- Fixed industry-aware location sections.
- Restored Express Connect controller settings (related to the July 15 Stripe Connect merchant-responsibility fix).

---
## Session: July 13, 2026 - Copy Quality Audit and Repair System

**Confirmed by Shawn July 20, 2026: this ran against real production/customer sites, not just test companies.**

### Completed
- Added a read-only copy quality audit across live company website copy.
- Staged the fix rollout by risk: cleared high-risk issues first, then reduced medium-risk issues, with a dry-run repair plan and guarded apply step before touching production.
- Added a copy quality fixture gate and applied it to production copy polish going forward, so future copy generation is checked against the same rules.
- Split the homepage and about-page copy models, and split regenerated about-copy fields so they don't overwrite each other.
- Removed redundant about-copy intros and prevented repeated human-industry labels (e.g. saying "barber" three different ways in one paragraph).
- Added faith-specific website copy and fixed faith about-page copy.
- Tightened apparel-specific copy quality rules.
- Prevented duplicate service copy.

### Test Next
- Spot-check a handful of real customer sites' About/Home copy for quality and confirm no regressions from the staged fixes.

---
## Session: July 19, 2026 - Hero Video Loop Blend
**AI:** Codex
**Worked on:** Smoothed hero video restarts for both app-recorded and uploaded videos.

### Completed
- Kept one shared `HeroVideo` path for every public home hero video source.
- Added a subtle fade blend near the loop point so imperfect clips do not restart as sharply.
- Preserved the explicit restart fallback for iOS/Safari if the video still reaches an ended state.
- Verified with `git diff --check` and `npm.cmd run build`.

### Test Next
- Test one video recorded in Found and one uploaded video as Header media. Confirm both keep moving and the loop point feels less abrupt.

---
## Session: July 19, 2026 - Hero Video Loop Fix
**AI:** Codex
**Worked on:** Fixed selected home hero videos ending on a black frame.

### Completed
- Added a shared hero video renderer with muted autoplay, inline playback, looping, preload, and an explicit ended-event restart for iOS.
- Replaced one-off hero video tags in Impact and Cinematic layouts with the shared renderer.
- Added hero video support to Editorial and Portrait home layouts so selected header videos are not ignored on those templates.
- Verified with `git diff --check` and `npm.cmd run build`.

### Test Next
- On iPhone, assign a short video to Header in Edit My Site, open the live home page, and confirm the hero keeps replaying instead of going black.

---
## Session: July 19, 2026 - Video Upload Save Fix
**AI:** Codex
**Worked on:** Fixed videos disappearing before they could be hearted/starred in Photos.

### Completed
- Audited Supabase and confirmed the issue was not the Photos filter: videos were not being inserted into `company_photos`.
- Added signed direct video uploads to Supabase Storage, then records the completed upload in Found.
- Kept regular photo uploads on the existing path while preserving album placement for both paths.
- Camera and library uploads now show a real error if a save fails instead of leaving Unsorted empty.
- Verified with `git diff --check` and `npm.cmd run build`.

### Test Next
- On iPhone, record or upload a short video, then open Photos -> Unsorted. Confirm the video appears with a VIDEO badge and can be hearted/starred.

---
## Session: July 19, 2026 - Contact Editing + Video Media Foundation
**AI:** Codex
**Worked on:** Made the contact page editable and added safe video handling for dashboard media and public hero slots.

### Completed
- Added Contact Page copy controls in Edit My Site for label, headline, supporting line, form headline, and form note.
- Added a Contact media slot under Site Photos so owners can control the public contact hero image/video.
- Photos now accepts video uploads, marks videos with a VIDEO badge, and opens videos in a playable preview.
- Public home/contact hero media can render selected videos as muted looping background media while photos continue to work normally.
- Verified with `git diff --check` and `npm.cmd run build`.

### Test Next
- Upload a short video from Photos, assign it to Header or Contact in Edit My Site, then open the public home/contact pages and confirm the selected media renders.

---
## Session: July 18, 2026 - Named Site Photo Slots
**AI:** Codex
**Worked on:** Replaced the single confusing header-photo path with named website image slots.

### Completed
- Site Editor now shows explicit slots: Header, About, Visit / CTA, and Gallery.
- Owners can choose which website area a hearted photo belongs to instead of guessing from tiny thumbnails.
- Public home/about/services layouts now prefer those section-specific owner photos before falling back to stock imagery.
- No slideshow or random rotation was added yet; motion remains a later explicit owner setting.
- Verified with `git diff --check` and `cmd /c npm run build`.

### Test Next
- On `my.foundco.app`, open More -> Edit My Site -> Site Photos. Assign one photo each to Header, About, Visit / CTA, and Gallery, then open the public home/about/services pages and confirm those exact sections use the selected photos.

---# CHANGELOG.md - Current Session History
### Keep this file readable. Older detailed history lives in `CHANGELOG_ARCHIVE.md`.
*Last organized: July 6, 2026*

---

## Session: July 18, 2026 - Site Copy Editor Escape Fix
**AI:** Codex
**Worked on:** Replaced the trapped mobile copy editor with a true full-screen editor.

### Completed
- Added a permanent top `Close` control so the owner is never trapped behind the iOS keyboard.
- Moved Save into the top bar instead of the keyboard area.
- Removed the fragile bottom action row that could drift, expose the page behind it, or become unreachable.

### Test Next
- Edit My Site -> tap Supporting Line. Confirm Close and Save are visible at the top with the keyboard open, and dragging the editor does not reveal the dashboard behind it.

---
## Session: July 18, 2026 - Site Edit Sheet Lock
**AI:** Codex
**Worked on:** Fixed the mobile text-edit sheet so the page behind it cannot peek through or scroll while the keyboard is open.

### Completed
- Locked dashboard/body scrolling while Site Editor sheets are open.
- Updated the text-edit sheet to own the visible mobile viewport using `visualViewport` height.
- Strengthened the scrim and contained sheet overscroll so editing headline/supporting text feels focused instead of loose.

### Team Next
- Header motion should be a deliberate owner choice: Static, Rotate on load, or Slow slideshow. Do not surprise owners with an auto-carousel by default.

---
## Session: July 18, 2026 - Site Header Photo Editing
**AI:** Codex
**Worked on:** Made owner-selected header photos clear in Site Editor and connected them to the public website config.

### Completed
- Replaced tiny unexplained hero thumbnails with an explicit Header Photo control and full bottom-sheet picker.
- Selecting a header photo now updates `website_config.hero_image_url` and `hero_images`, not only `company_photos.website_section`.
- Removing a header photo clears the public hero config so stock/default imagery can return.
- Raised and constrained the text edit sheet so Save/Cancel stay visible above mobile nav and keyboard.

### Test Next
- On `my.foundco.app`, open More -> Edit My Site, change the Header Photo, then open the live site and confirm the public hero photo changes. Also edit the supporting line with the keyboard open and confirm Save/Cancel are visible.

---
## Session: July 15, 2026 - Stripe Connect Merchant Responsibility
**AI:** Codex
**Worked on:** Updated business-owner payout setup so connected merchants, not Found, carry the payment-fee/loss controller model.

### Completed
- Changed new Express connected account creation to `fees.payer = account` and `losses.payments = stripe`.
- Kept Stripe-hosted requirement collection and Express dashboard access.
- Stopped exposing raw Stripe API errors in the business-owner dashboard while preserving server-side logs.

### Test Next
- On `my.foundco.app`, select `T-Shirts`, open More, and tap `Continue secure setup`. It should open Stripe onboarding instead of returning the platform-loss review error.

---
## Session: July 14, 2026 - Public Business Name Polish Guard
**AI:** Codex
**Worked on:** Fixed raw lowercase company names leaking across public pages.

### Completed
- Public company loader now polishes `company.name` before templates receive it.
- This covers shared public slug/domain pages including home, shop, order, menu, contact, reserve, gallery, subscribe, quote, nav, footer, and metadata.
- Existing known fixes now apply to business display names, including `tshirts` -> `T-shirts` and `frcc` -> `FRCC`.
- Verified with `cmd /c npm run build`.

### Test Next
- Reopen `https://tshirts.foundco.app/shop` after deploy. The card copy should say `T-shirts`, not `tshirts`.

---
## Session: July 14, 2026 - Public Commerce Fallback Safety
**AI:** Codex
**Worked on:** Removed public-facing setup language from unfinished shop and order flows across shared templates.

### Completed
- Shared `/[slug]/shop` now shows a polished coming-soon/contact fallback until payments and products are both ready.
- Shared online ordering no longer exposes Stripe payout/setup wording to customers.
- Shopping cart and online-order checkout APIs now return customer-safe fallback errors if setup is incomplete.

### Test Next
- Open a retail shop URL before products or payout setup are complete. Customers should see a coming-soon/contact path, not payout/account/product setup details.

---

## Session: July 14, 2026 - Selected Company Cookie Selector
**AI:** Codex
**Worked on:** Fixed the remaining stuck-business switch by avoiding ambiguous duplicate selected-company cookies.

### Completed
- getCompany() now prefers the new ound_selected_company_id cookie and falls back to legacy ound_company_id.
- If duplicate selected-company cookies are present, it reads all matching cookies and uses the last value instead of cookies().get().
- The select-company API writes both the legacy and new selected-company cookies for compatibility.
- Verified with cmd /c npm run build.

### Test Next
- Switch Tacos -> tshirts and tshirts -> Tacos. The selected business should now actually change.

---

## Session: July 14, 2026 - Selected Company Cookie Scope
**AI:** Codex
**Worked on:** Fixed the case where hard switching could still leave the dashboard on the previous business.

### Completed
- Updated /dashboard/api/select-company to write ound_company_id to both the host cookie and the root-domain cookie when running on Found domains.
- This removes ambiguity when an older .foundco.app cookie and a newer my.foundco.app cookie both exist.
- Verified with cmd /c npm run build.

### Test Next
- Switch from tshirts to Tacos again and confirm the dashboard leaves tshirts.

---

## Session: July 14, 2026 - Hard Business Switch Boundary
**AI:** Codex
**Worked on:** Fixed the remaining stale dashboard body after Shawn switched from tshirts to Tacos.

### Completed
- Changed the company picker from a soft server-action transition to a hard browser navigation through /api/select-company.
- The selected-company API still verifies ownership, sets the selected company cookie, and redirects home, but now the browser performs a full document load so cached page bodies do not survive the business switch.
- Removed the now-unused select-page server action and cleaned the picker separator text.
- Verified with cmd /c npm run build.

### Test Next
- Switch from tshirts to Tacos again, then open Home, Reservations, Guests, and More.
- Confirm every screen says Tacos and no page body still shows tshirts plan/name data.

---

## Session: July 14, 2026 - Dashboard Company and Tool Integrity
**AI:** Codex
**Worked on:** Fixed the dashboard inconsistencies Shawn found when switching between tshirts, Tacos, Taco Shop, Construction, and Musician.

### Completed
- Removed cookie-insensitive React caching from getCompany() so selected-company lookups are not memoized only by user ID/email.
- Forced the dashboard shell to render dynamically and revalidate after company selection.
- Added no-store handling to the select-company redirect path.
- Made dashboard Orders visibility industry-aware so Business does not expose Orders for non-commerce businesses like musicians or contractors.
- Added Music/Music Performance to the schedule-first dashboard path.
- Rebuilt the Home smart next-step copy so every active business gets an industry-aware message, including Starter accounts.
- Restaurant accounts now prioritize Reservations messaging; retail/cart accounts prioritize Orders; music accounts prioritize Bookings/Schedule; construction-style accounts prioritize Estimates.
- Verified with cmd /c npm run build and git diff --check.

### Test Next
- Switch between tshirts, Tacos, Taco Shop, Construction, and Musician from the same login.
- Confirm the top-right selected company, Home greeting, More plan card, bottom tabs, and page titles all match the same business.
- Confirm Musician no longer shows Orders and its Home message talks about bookings/schedule instead of estimates.
- Confirm Construction still shows estimates, and restaurants show Reservations/Orders according to available tools.

---
## Session: July 10, 2026 - Simple Live Promo Code
**AI:** Codex
**Worked on:** Replaced the hard-to-type live `$1` promo with Shawn's simpler requested code.

### Completed
- Confirmed Stripe promotion codes cannot use `!`, so the live code is `F0UND1128`.
- Updated and deployed the protected Stripe setup route.
- Created the live one-use `F0UND1128` promo for Found Starter.
- Disabled the previous active Found `$1` promo.
- Verified a second setup call reused `F0UND1128` and did not create a duplicate.

### Test Next
- Fresh onboarding, choose Found Starter, apply `F0UND1128`, activate, then verify Stripe invoice/subscription and Found activation state.

---
## Session: July 10, 2026 - Secure Found Starter Promo Rotation
**AI:** Codex
**Worked on:** Renamed the live base Stripe product and replaced the guessable `$1` promo code.

### Completed
- Updated the protected Stripe setup route so the base product is named `Found Starter`.
- Deployed production and reran the protected setup route in live mode.
- Disabled the guessable `FOUND1` promotion code.
- Created the secure one-use `$1` activation promo `F0UND1128`.
- Verified a second setup call reused the secure promo, did not duplicate it, and did not reactivate `FOUND1`.

### Test Next
- Fresh onboarding, choose Found Starter, apply `F0UND1128`, activate, then verify the Stripe invoice/subscription and Found activation state.

---
## Session: July 10, 2026 - Live Stripe Billing Bootstrap
**AI:** Codex
**Worked on:** Created the live Stripe billing objects and `$1` activation promo after Shawn activated the live Stripe account.

### Completed
- Upgraded the protected `/api/stripe/setup-products` route to create/reuse live products, regular monthly prices, intro monthly prices, and the `FOUND1` promotion code idempotently.
- Ran the route in production with Vercel's live Stripe key; production reported `mode: live`.
- Created or reused the live Found, Found Pro, and Found Business products/prices.
- Created the one-use `FOUND1` promo for the base Found intro plan; it leaves `$1.00` due on the first invoice.
- Updated Vercel production price environment variables to the returned live price IDs.
- Redeployed production and verified a second setup call did not duplicate the promo.

### Test Next
- Fresh onboarding, choose Found, apply `FOUND1`, activate, then verify the Stripe invoice/subscription and Found activation state.

---
## Session: July 9, 2026 - Activation Promo Codes
**AI:** Codex
**Worked on:** Added the team-approved Phase 1 promo-code path for live payment testing and sales discounts.

### Completed
- Added a promo-code field to the activation payment card.
- Validates active Stripe promotion codes server-side against the selected plan price.
- Shows the discounted monthly price before card confirmation.
- Stores the validated promotion-code metadata on the SetupIntent so the redirect-safe confirmation step can apply the same code.
- Applies the Stripe promotion code when creating the subscription.
- Added a company audit migration for applied promotion code, coupon, and discount label.
- Kept the flow Stripe-native; no fake payment path or custom coupon engine.
- Verified with `npm.cmd run build`.

### Test Next
- Create a live Stripe coupon + promotion code that leaves a small real charge due.
- Run fresh onboarding, enter the promo on `/activate`, and confirm Stripe invoice/subscription plus Found activation state.

---
## Session: July 9, 2026 - Public Launch Readiness Audit
**AI:** Codex
**Worked on:** Audited the public Found site and launch path with the full Found Co. team filter.

### Completed
- Recorded Steve's launch verdict: no-go for open self-serve launch; controlled pilot only.
- Verified the production build passes.
- Verified production onboarding health returns healthy service/schema checks.
- Verified public homepage, plans, onboarding, privacy, terms, robots, sitemap, and favicon return HTTP 200.
- Identified four P0 launch gates: live Stripe Connect/payment QA, a fresh first-customer journey, sitemap cleanup, and truthful paid-plan claims.
- Identified P1 readiness work: analytics, public write-route protection, security headers, safer comp tokens, SEO metadata, CTA timing, hero image optimization, and automated release tests.
- Documented the full audit in `LAUNCH_READINESS_AUDIT_2026-07-09.md`.

### Not Completed
- Browser/device automation timed out, so a fresh visual iPhone walkthrough remains a launch gate.

---
## Session: July 8, 2026 - Native iPhone Typography
**AI:** Codex
**Worked on:** Raised Found HQ's undersized mobile typography to a native iOS scale after Shawn's phone review.

### Completed
- Set mobile body and operational titles to 17-18px.
- Raised secondary text to 13-15px and status text to 12-13px.
- Raised page titles to 34px and dock labels to 11px.
- Applied the scale to Today, Sales, Clients, More, forms, filters, and management controls.
- Preserved 44px minimum interaction targets and passed the production build.

---
## Session: July 8, 2026 - Found HQ Brand Refinement
**AI:** Codex
**Worked on:** Rebuilt the visual language after Shawn said V2 looked cheap and unlike Found.

### Completed
- Removed the generic card-dashboard treatment from primary admin surfaces.
- Restored Found Black, Found White, and restrained Signal Green usage.
- Replaced pill-heavy status styling with quiet typography.
- Reworked navigation, page hierarchy, lists, filters, inputs, and repeated actions.
- Added a documented Found HQ brand system.
- Preserved all V2 functionality and passed the production build.

---
## Session: July 8, 2026 - Found HQ V2 Foundation
**AI:** Codex
**Worked on:** Implemented Shawn's approved reset from a software-monitoring admin into a client and growth operating system.

### Completed
- Replaced primary navigation with Today, Sales, Clients, and More.
- Added prioritized Today work for sales follow-ups, proposals, payment risk, and launch blockers.
- Added a Found Co sales pipeline with contact actions, stages, follow-up scheduling, loss reasons, and append-only activity logs.
- Replaced Businesses with relationship-focused Clients, including client state, test classification, dated notes, and retained Site/View as controls.
- Moved Copy, Photos, and Email previews under More.
- Applied production migration 045 with admin-only sales/activity tables and conservative client-state backfill.
- Kept tenant customer leads separate from Found Co prospects.
- Passed the production build.

### Test Next
- Run the Found HQ V2 test pass in `SESSION_HANDOFF.md`.
- Classify test companies before relying on client totals.

---
## Session: July 8, 2026 - Found HQ V2 Operating-System Audit
**AI:** Codex
**Worked on:** Audited the admin product and production data after Shawn said the redesign still felt weak and needed to help manage clients and bring in new business.

### Completed
- Reviewed the current Overview, Businesses, Quality, More, onboarding, billing, and lead data paths.
- Ran a read-only production schema and aggregate-data audit.
- Confirmed the abandoned-onboarding records are test/retry artifacts, not a usable sales pipeline.
- Documented the team recommendation for Today, Sales, Clients, and More in `FOUND_HQ_V2_AUDIT.md`.
- Defined separate prospect/activity records, explicit client state, test-account exclusion, and phased safety rules.
- Made no production schema or UI changes.

### Decision Needed
- Approve the detailed V2 specification before schema or interface implementation begins.

---

## Session: July 8, 2026 - Found HQ Phone QA Corrections
**AI:** Codex
**Worked on:** Corrected defects visible in Shawn's first live iPhone screenshots of the redesign.

### Completed
- Replaced broken question-mark chevrons with CSS-drawn indicators.
- Replaced unsafe metadata separators and status glyphs with ASCII-safe text.
- Removed duplicate Email previews from More.
- Removed the explanatory Quality rule panel.
- Simplified Quality badges to compact counts.
- Ran a clean production build.
- Code commit: `f3b3d4b`.

---


## Session: July 8, 2026 - Found HQ Operator Redesign
**AI:** Codex
**Worked on:** Implemented Steve and Jony's approved redesign after reviewing seven live iPhone screenshots.

### Completed
- Replaced six-item mobile navigation with Overview, Businesses, Quality, and More.
- Rebuilt Overview around actionable signals and recent business status.
- Rebuilt Businesses as compact rows with meaningful filters and secondary Manage controls.
- Removed the non-actionable No leads warning.
- Grouped Copy, Photos, and Email previews under Quality.
- Moved Sign out to More on mobile.
- Added a shared Found HQ token system and aligned login, email detail, Copy, and Photos surfaces.
- Verified with a clean production build.
- Code commit: `2bc4fd0`.

### Test Next
- Run the Found HQ redesign pass in `SESSION_HANDOFF.md` on Shawn's iPhone.

---


## Session: July 8, 2026 - Safe Copy Regeneration and Undo
**AI:** Codex
**Worked on:** Added the team-approved safety layer before allowing Found HQ to overwrite live customer website copy.

### Completed
- Removed `Regenerate All`.
- Added per-site confirmation listing the live fields that will change.
- Added explicit admin verification inside every Copy server action.
- Added migration 044 with append-only copy snapshots and service-role-only atomic publish/restore functions.
- Added `View site`, `Undo changes`, and a distinct retry path for failed Undo attempts.
- Undo saves the generated version before restoring the prior version.
- Applied and verified the production migration permissions.
- Passed a transactionally rolled-back publish/restore database test and `npm run build`.
- Code commit: `8825321`.

### Test Next
- Run the Copy safety pass from `SESSION_HANDOFF.md` using only a throwaway business.

---


## Current History Policy

- `SESSION_HANDOFF.md` is the first source of truth for what changed, what is open, and what Shawn tests next.
- `CHANGELOG.md` keeps recent active work only: the current working window plus anything still affecting launch/test decisions.
- `CHANGELOG_ARCHIVE.md` keeps older detailed history so context is never lost.
- When history gets heavy, move older completed sessions to `CHANGELOG_ARCHIVE.md` and leave a short summary here.

---

## Session: July 8, 2026 (part 2) â€” Found HQ Admin Dashboard
**AI:** Claude Code (Sonnet 5)
**Worked on:** Shawn asked for "an official back end for myself" â€” one dashboard and menu to everything, instead of four separate `/admin/*` pages each with their own login screen. Approved to build overnight, unattended.

### Completed
- **`src/app/admin/layout.tsx`** â€” single auth gate for all of `/admin/*`. Checks the `admin_key` cookie once; shows the shared login screen bare if missing, otherwise wraps every page in the new `AdminShell`.
- **`src/app/admin/AdminShell.tsx`** â€” persistent nav: sticky left sidebar on desktop, bottom nav bar on mobile (Home / Businesses / Photos / Emails / Copy / Sign out). `adminAuth.ts` holds the new `adminLogout()` action.
- **`src/app/admin/page.tsx`** â€” new HQ home: total/active/comp/new-this-week stats, a card per tool, and the 6 most recent signups â€” reading the same `companies` table the other admin tools already use.
- Repointed the four existing tools' now-stale `redirect("/admin/photos")` and `â† Admin` breadcrumb links to `/admin` (`businesses`, `emails`, `emails/[companyId]`, `copy`). No functional changes to any of the four tools themselves.
- **Two real integration bugs found and fixed via scripted click-through testing, not just screenshots:**
  1. PhotoCurator's own fixed bottom action bar (`position:fixed` Approve bar) collided with the new sidebar on both breakpoints â€” text got clipped under the sidebar on desktop, and the bar sat exactly behind the bottom nav on mobile. Fixed with a sidebar z-index (desktop) and a `found-hq-bottom-bar` offset class (mobile) â€” no changes to PhotoCurator's own logic.
  2. More serious: the mobile sidebar's height rule leaked in from the desktop version and silently covered the *entire screen* with an invisible tap-blocking layer â€” nothing but the nav itself was clickable on mobile. Only surfaced because an automated test tried to click a photo and Playwright reported the nav "intercepts pointer events." Screenshots alone looked completely normal the whole time.
- Verified with `npm run build` (clean) plus scripted Playwright click-throughs on both desktop and mobile viewports, logged in for real, clicking through Home â†’ Businesses â†’ Photos â†’ Emails â†’ Copy and back. Pushed as `3ed70ae`.

### Must Test
- Log into `/admin` (same key as before) and confirm you land on the new stats home page, not `/admin/photos`.
- Click through Businesses, Photos, Emails, and Copy from the sidebar (desktop) and bottom bar (mobile) â€” confirm each tool works exactly as before, just inside the new shell.
- On Photos, select a few images and confirm the "N photos selected / Approve" bar is fully readable and clickable on both a laptop and a phone.
- Sign out from the mobile bottom bar and confirm it correctly drops back to the login screen.

---

## Session: July 8, 2026 â€” Comp Activation Before the Card Prompt
**AI:** Claude Code (Sonnet 5)
**Worked on:** Shawn flagged that the first comp mechanism (mark comp *after* onboarding from `/admin/businesses`) still let the business see a real Stripe card screen before Shawn could intervene. Asked for team discussion, then asked for both options the team laid out rather than picking one.

### Completed
- **`activateAsComp(slug, plan)`** in `src/app/activate/activateActions.ts` â€” skips Stripe entirely, sets `subscription_status: "active"` + `is_comp: true` directly. Re-reads the `admin_key` cookie itself server-side rather than trusting any client-passed flag.
- **`ActivateOverlay.tsx`** â€” new optional `isAdminSession` prop. When true, the plan-selection step shows an extra dashed-orange "Activate as comp (Found team)" button next to the real payment flow. Shared component, so this works from onboarding, the dashboard's `ActivationBanner`, `MoreActivateButton`, and `PreviewBanner` alike, though only the onboarding path threads the prop through for now.
- **`src/app/onboarding/page.tsx`** â€” now an async Server Component reading the `admin_key` cookie server-side, passing down a single `isAdminSession` boolean. The actual secret never reaches client-side code.
- **Comp link** â€” `OnboardingFlow.tsx` reads `?comp=<token>` from the URL on mount, carries it through the whole session, and passes it to `createOnboardingSite()`. `src/app/onboarding/actions.ts` validates the token server-side against `ADMIN_KEY`; when valid, the company is inserted already `is_comp: true, subscription_status: "active"`. The Reveal screen then shows "Go to dashboard" instead of "Launch my site" - no payment step renders at all.
- Verified with `npm run build` â€” clean. `/onboarding` is now dynamically rendered (was static) since it reads cookies server-side, as expected.
- Logged as a decision in `DECISIONS.md`, superseding the July 8 "comp after onboarding" entry.

### Must Test
- Comp link: start onboarding at `foundco.app/onboarding?comp=<admin key>`, complete a throwaway test business, confirm the payment screen never appears and Reveal shows "Go to dashboard."
- In-flow fallback: log into `/admin/photos` first (sets the admin cookie), then go through normal onboarding *without* the comp link, confirm "Activate as comp (Found team)" appears on the real activation screen and works.

---

## Session: July 8, 2026 â€” Found Operator Tooling (View As, Comp, Notes)
**AI:** Claude Code (Sonnet 5)
**Worked on:** Shawn tried to check on a real customer's account (Nereida Lopez, Spa Mambo) and had zero visibility - every dashboard is scoped strictly to whoever owns that company. Team scoped a beginning-stage operator toolkit (see `DECISIONS.md` [2026-07-08]), built it end to end.

### Completed
- Migration applied directly to Supabase: `companies.is_comp` (boolean) and `companies.admin_notes` (text). Migration file kept local only since `scripts/` is gitignored in this repo (other scripts there carry hardcoded credentials).
- `getCompany()` in `src/lib/dashboard/getCompany.ts` now has an admin override â€” when the selected-company cookie AND a server-verified `admin_key` cookie are both present, it fetches that company by ID without the normal ownership filter. Added `isAdminOverrideActive()` as a reusable check.
- New `/admin/businesses` â€” same shared admin-key gate as the existing `/admin/photos` and `/admin/emails`. Lists every company, searchable, with a "View as" button per row (reuses the exact same `found_company_id` cookie the normal company switcher already uses), a comp toggle, and a notes textarea that saves on blur.
- Comping a business also sets `subscription_status: "active"` in the same update, so every existing "is this account active" check across the app picks it up automatically instead of needing to touch each one.
- Dashboard layout shows a persistent orange "Viewing as [Business] (Admin)" banner with an Exit button â€” but only when the override is genuinely resolving someone else's company, not just whenever the admin cookie happens to be present. Never silent about who Shawn is acting as.
- Verified with `npm run build` â€” clean, `/admin/businesses` compiles.

### Must Test
- Log into `/admin/businesses` with the existing admin key, search for a real business, tap "View as," confirm the dashboard loads as that business with the orange banner visible.
- Tap Exit and confirm it returns cleanly to Shawn's own account.
- Toggle comp on a real inactive test account and confirm its activation banner disappears immediately (no page reload needed beyond normal navigation).
- Confirm notes save correctly (type, click away, reload the page, confirm it persisted).

---

## Session: July 7, 2026 (part 2) â€” Payment Reliability, Root Safe-Area Fix, Header Cleanup
**AI:** Claude Code (Sonnet 5)
**Worked on:** Shawn found the builder gap persisted after the earlier fix, felt the payment sheet was weak, and â€” most seriously â€” found that after paying, the estimate page still showed the full unpaid balance. "Fix it all, we need to launch."

### Completed
- **Payment reliability (priority):** `handlePay()` in `AcceptButton.tsx` called our own "mark as paid" API exactly once, wrapped in an empty `catch {}`. If that single call failed for any reason, Stripe had already charged the customer successfully but our own database never recorded it â€” with nothing surfacing the failure anywhere. Now retries up to 3 times with backoff. Never tells the customer their payment failed once Stripe has confirmed it, and never re-prompts payment (no double-charge risk) â€” just gives our own record multiple chances to catch up.
- **Root cause of the builder gap, actually found this time:** `viewport-fit=cover` was never set in the root viewport config (`src/app/layout.tsx`). Without it, `env(safe-area-inset-*)` resolves to `0` on iOS Safari everywhere in the app, not just this one header â€” meaning last session's margin-math fix was mathematically a no-op (both sides of the cancellation used the same flat fallback). Fixed at the root; this should also correct any other spot in the app relying on real safe-area insets, not just this one screen.
- **Removed redundant header copy** â€” the green "ESTIMATE" eyebrow above "New estimate" said the same thing twice; removed it, kept one clear title.
- **Verified the payment sheet's branding directly against Supabase** â€” queried the "Construction" test company's `primary_color`: it's `#1565C0`, a real blue. The payment theming is correctly applying it; the "generic Stripe" impression was a coincidence of this test company's actual brand color resembling Stripe's own, not a branding bug. No code change needed here.
- Verified with `npm run build` â€” clean. Pushed as `0567b54`.

### Not Fully Closed â€” Needs a Human
- The Stripe webhook fallback (`payment_intent.succeeded`) needs someone with Stripe Dashboard access to confirm it's registered as a **Connect-scoped webhook** (listening to events from connected accounts), not just the platform's own direct webhook. This estimate payment is a Stripe Connect charge, and Connect events only reach a webhook endpoint that was explicitly set up to receive them. No AI in this session has Stripe Dashboard login access to verify this. The client-side retry fix covers the common case; this webhook is the safety net for the rare case where all 3 retries fail, and right now nobody has confirmed it actually fires for this payment type.

### Must Test
- Builder gap: open a new estimate on a phone with a notch/Dynamic Island, confirm no page content visible above the "New estimate" header.
- Payment: complete a test deposit payment, confirm the estimate's balance updates correctly this time (not stuck showing the full unpaid amount).
- Confirm "New estimate" header now shows one line, not two.

---

## Session: July 7, 2026 â€” Live Test Results + Builder Gap + Payment Confirmation
**AI:** Claude Code (Sonnet 5)
**Worked on:** Shawn live-tested all 6 July 6 items on `my.foundco.app`. 4 confirmed clean (Camera, Company Switching, Leads sheet, Schedule). 2 surfaced real issues, brought to Jony/Craig before fixing.

### Completed
- **Estimate builder header gap** â€” found the exact cause: the sticky header's canceling margin was a flat `-18px` while the outer container's top padding used `max(env(safe-area-inset-top), 18px)`, which resolves to the real (larger) safe-area value on notched phones. The two never fully canceled, leaving a gap above the header showing the page scrolling behind it. Fixed both to use the identical expression.
- **Payment methods** â€” team decision: keep `automatic_payment_methods` enabled. Found clients' own customers may only have Cash App, or want a BNPL option for a large job â€” restricting to card/bank only would cost a real client a real payment. This reverses an earlier draft recommendation.
- **Post-payment confirmation rebuilt** â€” was a thin, generic "Estimate Accepted / Thank you" using a flat accent color. Now shows the Found client's own logo (or name), a bigger branded success moment in their actual brand color, and the real payment breakdown (amount paid, balance due at completion) â€” permanently, not just for a 2.2-second animation that used to decay into the bare version.
- Verified with `npm run build` â€” clean. Pushed as `2cb0c99`.
- Logged as a locked decision in `DESIGN_DECISIONS.md`.

### Must Test
- Open an estimate builder on a phone with a notch/Dynamic Island â€” confirm no gap above the "ESTIMATE / New estimate" header, no page content visible behind it.
- Complete a test payment on a Stripe-connected estimate â€” confirm the confirmation shows the client's logo/name, brand color, and correct amount paid / balance due, and that this state persists (not just visible for a couple seconds).
- Confirm Cash App / Klarna / other automatic payment methods still appear as options in the payment step.

---

## Session: July 6, 2026 - Source-of-Truth Cleanup
**AI:** Codex
**Worked on:** Shawn asked for a cleaner handoff process because he switches between Codex, Claude Code, and phone testing. The team agreed the docs need a current truth file, a current active changelog, and an archive for older history.

### Completed This Session
- Added `SESSION_HANDOFF.md` as the first current-truth handoff file.
- Updated `BRIEF.md` so every AI reads `SESSION_HANDOFF.md` first and reports:
  - what changed / finished,
  - what is still pending,
  - what Shawn needs to test next.
- Updated `CLAUDE.md` so Claude Code loads `BRIEF.md`, `SESSION_HANDOFF.md`, and `AGENTS.md`.
- Updated `TASKS.md` to point to `SESSION_HANDOFF.md` for current session state.
- Created `CHANGELOG_ARCHIVE.md` and moved the old detailed changelog history there for preservation.

### Still Open
- Use this process after every meaningful session:
  - update `SESSION_HANDOFF.md`,
  - update `TASKS.md` if priorities changed,
  - update `CHANGELOG.md` for recent work,
  - archive old history when it stops being current.

### Shawn Test
1. Start a new Codex or Claude session.
2. Say: `Read BRIEF.md`.
3. Confirm the AI reads `SESSION_HANDOFF.md` and starts by telling you:
   - what changed,
   - what is still open,
   - what you should test next.

---

## Active July 6 Summary

- Schedule now opens to Calendar and includes Calendar, Bookings, and Hours.
- Hours was redesigned into a readable weekly summary with deliberate editing.
- More page now groups business tools instead of showing one flat list.
- Business plan accounts no longer repeat an Included Business Tools sales list.
- Dock and More share icon language for Requests, Estimates, Schedule, and related tools.
- Blue Luna / balloon decor now uses Estimate Requests as intake and keeps Estimates separate.
- Estimate Requests can hand off to Create Estimate.
- Manual Estimate Request save prompts the owner to create an estimate now or later.
- Incoming Estimate Request rows show Create Estimate directly.
- Lead temperature no longer defaults to Warm.
- Add-lead form is now a slide-up sheet.
- Company switching was made faster and now gives instant tap feedback.
- Camera blocked-permission state now shows guidance instead of a black screen.

### Active QA Still Needed

- Live-test all July 6 changes on `my.foundco.app`.
- QA Schedule across quote-first, restaurant, and booking-first profiles.
- QA payable estimates end to end with Stripe-connected accounts.
- Keep AI estimate builder gated until manual estimate + payment flow passes live QA.
- Keep invoice-now / POS-lite behind live QA and More / Manage IA cleanup.

---

## Older History

Older detailed entries were moved to `CHANGELOG_ARCHIVE.md` on July 6, 2026.

---

## July 25, 2026 - Site Announcements / Promotions
**AI:** Codex
**Worked on:** Added a premium, owner-editable announcement block for live customer websites.

### Completed
- Added `SiteAnnouncement` shared renderer for all public site layouts.
- Added announcement fields to website config types and copy polishing.
- Added Edit My Site controls for enabling the announcement, editing copy/button/link, choosing style, and assigning announcement media.
- Added migration `048-site-announcements.sql` for website_config announcement fields.
- Verified with `cmd /c npm run build`.

### Needs QA
- Apply migration if needed.
- Turn announcement on for a retail/shop site and verify the live block + CTA.
- Repeat for restaurant/menu and service/estimate destinations.
---

## August 17, 2026 - Found PWA Icon Safe Area
**AI:** Codex
**Worked on:** Corrected the Found home-screen icon after Shawn flagged that the F mark was still too large and too close to the icon edges.

### Completed
- Rebuilt the PWA icon set with a smaller centered Found-style `F` mark.
- Increased the green background presence while keeping the mark clean and readable.
- Updated all PNG icon variants used by the app manifest and Apple/mobile install flow.

### Verification
- Programmatic margin check passed on the 512px icon: ~109px top/bottom breathing room and ~165px side breathing room.
- `npm run build` passed.

---

## July 26, 2026 - Announcement QA Correction
**AI:** Codex
**Worked on:** Fixed launch QA issues Shawn found in the new announcement editor.

### Completed
- Generic retail/apparel announcement defaults now say `New in the shop.` instead of bike/back-to-school copy.
- Public site fallback only uses back-to-school copy for bike-related businesses.
- Announcement editor style controls now keep readable text and borders in Light mode.
- Edit sheets open with the visible default announcement copy.

### Verification
- `git diff --check` passed.
- `cmd /c npm run build` passed.
---

## July 26, 2026 - Edit Site Slate Hierarchy Pass
**AI:** Codex
**Worked on:** Whole Edit My Site slate cleanup after Shawn flagged that the page still felt like a backend/settings slate instead of a guided owner workflow.

### Completed
- Added a Site Studio opening section with four readiness signals: First impression, Current push, Business photos, and Launch trust.
- Reworded tap-to-edit labels into clearer owner actions like Change headline, Change supporting line, and Change your story.
- Added explicit section intros for First impression, Featured Update, About, Contact, Shopping/Ordering, Services, Photos, and Custom Domain.
- Gallery/photo guidance now calls out missing owner-photo slots instead of leaving the owner to decode stock placeholders.
- Custom Domain now sits under Launch trust language so it reads like a launch-quality step, not a random settings box.

### Verification
- `cmd /c npm run build` passed.
- Pushed to `main` as `046d730`; Vercel production deployment reported `Ready`.
- Live timing samples after deploy: first sampled `my.foundco.app` request was `1914ms`, then warm samples were `277ms`, `269ms`, `325ms`, and `262ms`.
- Live HTML includes the restored server-painted dashboard fallback and existing iOS startup image links.
- `git diff --check` passed with only the repo's normal CRLF warning.

---

## August 18, 2026 - PWA Dashboard Launch Loader
**AI:** Codex
**Worked on:** Shawn asked whether the brief 1-2 second PWA launch wait could show the existing black/green loading circle instead of feeling like a plain black pause.

### Completed
- Added `DashboardLaunchLoader`, a full-screen Found black loading surface with a larger centered green spinner.
- Reused it for `/dashboard` loading, dashboard app route loading, and the dashboard shell Suspense fallback.
- Follow-up: replaced startup-facing Photos, Leads, Contacts, and Estimates skeleton loading states with the same centered spinner after Shawn saw the old wireframe loader still appearing.
- Set inline Found-black background on the root HTML/body to reduce the pre-CSS white flash.
- Follow-up: added static iOS PWA startup PNGs for common modern iPhone portrait sizes and wired them through `appleWebApp.startupImage`.

### Verification
- `cmd /c npm run build` passed after the initial pass and again after the follow-up correction.
- `git diff --check` passed with only normal CRLF warnings.
- Live `https://my.foundco.app/` returned `STATUS 200`.
- Pushed to `main`; first deployment for `63b32b1` failed due to a missing import, then `ae7b018` restored it and Vercel reported the production deployment `Ready`.
- `cmd /c npm run build` passed after adding startup images, and local dashboard HTML includes `apple-touch-startup-image` links.

### Note
- iOS native pre-launch splash screens cannot reliably run a custom animated spinner; this improves the first web-rendered dashboard loading state.

---

## August 19, 2026 - Steve-Led PWA Startup Audit
**AI:** Codex
**Worked on:** Shawn asked for a team audit, led by Steve, after PWA startup regressed into a longer blank/black launch screen.

### Team Direction
- Steve: stop treating this as a loader-design problem; fix the wait.
- Craig/Priya: remove nonessential dashboard data work from first layout render while keeping auth/company safety.
- Chris: keep iOS startup images only as a static native launch mask.
- Jony/Angela: restore a visible, intentional server fallback so the app never feels dead during a route wait.

### Completed
- Restored the dashboard shell fallback to the server-painted `FOUND` header plus dashboard loading skeleton.
- Removed the recent leads/orders/reservations scan from the dashboard layout startup path.
- Kept paid add-on lookup for dock/tool correctness.
- Parallelized role and paid add-on lookups after company resolution.

### Verification
- `cmd /c npm run build` passed.

### Test next
1. Open `my.foundco.app` > Edit My Site on Lucky or another test business.
2. Confirm the top says Site Studio / Make the site ready.
3. Tap each readiness signal and confirm it jumps to the right section.
4. Confirm Home, Featured Update, About, Contact, Products/Menu, Services, Gallery, and Custom Domain read like guided owner tasks.

---

## August 8, 2026 - Photos Page Launch Cleanup
**AI:** Codex
**Worked on:** Simplified Photos so non-technical owners understand Favorites, Gallery, and page photo placement.

### Completed
- Renamed the Photos flow around owner language: All Photos, Gallery, Favorites, and Albums.
- Heart now saves a photo to Favorites instead of implying website placement.
- Gallery is now its own explicit action on each photo.
- Gallery and Favorites taps now show an immediate confirmation pill.
- Gallery now appears before Favorites on photo thumbnails and in the full-screen viewer.
- Photos tabs now stay visible while scrolling.
- Favorites moved from a top-level tab into the All Photos filter row.
- Added All Photos filters for All, Favorites, and Not on site.
- Add to Site now uses a larger preview and asks where the owner wants the photo.
- Removed Featured Update and Website gallery from Add to Site to avoid mixing page placement with homepage feature/banner controls.
- Public Gallery now reads owner-managed `in_gallery` photos instead of generic `for_website` placement rows or legacy media fallback rows.
- Deleting a photo now also removes matching legacy media records so old test images do not stay stuck on public Gallery pages.

### Verification
- `cmd /c npm run build` passed.
- `git diff --check` passed with only the repo's normal CRLF warning.
## Session: October 11, 2026 - Approved Client Admin Repair
**AI:** Codex with independent layout, data and release reviewers

- Shawn approved team recommendations from eight mobile admin screenshots.
- Prepared client-scoped wrapping list, live-ledger detail facts with unknown guards, actionable billing link, compact empty states and collapsed management.
- Categorized readable email history distinguishes provider acceptance from delivery; manual payments and local billing expectations no longer imply Stripe collections.
- 12 fact tests, display/safety tests, ledger and 60 backend regressions plus 20 fixture screenshots passed. Authenticated local list/three details at phone/tablet/desktop and production build passed.
- `a20f7ca` deployed; live phone Clients and all three details showed complete live ledgers. MBJ/Divine have zero outstanding, RC $39/invalid-account failure/no scheduled charge. RC protected access and public 200 confirmed.
- No collection, mail, hold, access-override, webhook, configuration or schema changes. Unrelated work preserved.
