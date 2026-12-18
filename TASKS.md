# Found Task Board

## December 18 — App Store resubmission (full steps in SESSION_HANDOFF.md, top entry)
- [x] Test purchase on Audio Pro Plan Test worked (build 129); trial cancelled; business reset to no plan.
- [x] Build 129 attached to iOS 1.0 (Stacked F icon). Not submitted.
- [ ] Merge PR #137 ("Other plans") on Shawn's yes.
- [ ] Step A: upload the screenshot to each of the 3 plans (exact clicks in SESSION_HANDOFF.md top entry).
- [ ] Step B: attach the 3 plans to version 1.0; confirm build 129.
- [ ] Step C: paste Review Notes (docs/app-store-submission.md section 2).
- [ ] Step D: after Dec 19 ~12:36 PM AZ, check Audio Pro Plan Test still says "No plan yet"; AI resets it if not.
- [ ] Step E: Manual release, Add for Review, Submit for Review.

## December 15 — Trust: website forms protected
- [x] Dec 17: 109 old junk requests on the 4 paying clients moved to Held as spam (recoverable); 11 kept.
- [x] Dec 17: Claude message check built (holds typed sales pitches). Shawn to test after merge.
- [ ] REMINDERS (Dec 17): after App Store approval: (1) Apple Ads keyword check (account FoundCo is set up at ads.apple.com; payment skipped; campaign needs the live app), (2) Supabase Pro upgrade ($25, daily backups), (3) trademark search on the Stacked F (include FoundersCard).
- [x] Dec 17: 3 Apple plans created in App Store Connect (group Found Plans: Business $79 / Pro $49 / Starter $29, US only, free 1 month Dec 16–Jan 16 2027, then free 2 weeks from Jan 17). Submit with the next app version. Website trial switch date must move from Jan 1 to Jan 17 to match.
- [ ] Tap to Pay on iPhone: DEVELOPMENT entitlement GRANTED Dec 16 10:50 PM (Case 24193904; test devices only). To ship: build with Stripe Terminal (estimates, orders, quick charge), meet Apple's 'App Requirements and Review' + 'App Review Requirements Checklist' (apple.box.com/v/ttpoirequirements), then reply to the Case email and upload 3 videos (New User Flow, Existing User Flow, Checkout Flow) + completed checklist to get the distribution entitlement. Marketing must use Apple's Tap to Pay toolkit assets only.
  - Read Apple's guide v1.8 (Dec 17). Key rules: the publishing entitlement is needed even for TestFlight, so a Tap to Pay build is tested by installing straight from the Mac with Xcode on a registered iPhone; launch build ships WITHOUT Tap to Pay. Must: Apple's native Terms screen, warm up the reader at app launch/foreground, progress indicator while configuring, merchant education (ProximityReaderDiscovery, iOS 18+), awareness full-screen modal + one push to all eligible users, enable from settings and from checkout, only owner/admin accepts Terms (team members get 'ask your admin'), iOS <17.6 update message, initializing/processing/result screens, fallback payment method (e.g. payment link). Marketing only with Apple's toolkit assets (launch email + hero in-app banner required). Checkout video must be filmed with a second phone. Release behind a back-end flag is allowed.
- [ ] Apple Ads: $100 promo credit applied Dec 16; App Store Connect linked. Use after the app is live.
- [x] Apple in-app payments built Dec 17 (StoreKit 2 plugin, Choose your plan screen, server check with Apple, notifications). Not yet run on an iPhone.
- [ ] Shawn: set the App Store Server Notifications URL (https://foundco.app/api/apple/notifications, Production and Sandbox, version 2).
- [ ] Shawn: after the TestFlight build, screenshot Choose your plan, upload it on the 3 subscriptions, test-buy one, then resubmit with the subscriptions attached.
- [x] Website trial switch moved to Jan 17 to match Apple.
- Dec 17: new look (Stacked F, Signal icon, Night for dark mode/print, bold FOUND) built; needs merge + new app build. Shawn: trademark search before resubmitting; optional "Found has a new look" note to clients.
- Dec 16: App Store review canceled to add Apple in-app payments (top priority, promised to Shawn: both website and App Store payments at launch). Apple bank/tax/15% program/key done. Free trial live on the website (30 days through Dec 31, then 14). Next: build Apple in-app purchase, then resubmit.

- Dec 16: FoundCo 1.0 (build 127) submitted to Apple; Xcode Cloud now prepares builds for the App Store. Waiting on review.
- [x] Dec 16: estimate running total like Mambo (saved estimate, Add work), no item counts, Home greeting uses phone time; reviewer demo cleaned for screenshots.
- [x] Dec 16: old logo files removed; email avatar plan (Gravatar for hello@, DMARC to quarantine + Apple Branded Mail pending Shawn).
- [x] Dec 16: logo mark option B (mini green O) on website, tab icons, home-screen and app icons, opening screen and emails; my.foundco.app tab/home-screen icons no longer 404. Needs app build + Shawn's check.
- [x] Dec 16: Estimate Requests inbox no longer hidden as "Reservations" for estimate trades whose main button is saved as reserve (demo-audio, hvac).
- [x] Dec 16: test businesses send request emails again; 3 auto-replies per address per day; form-letter spam held.
- [x] Dec 16: Apple reviewer demo cleaned up (Spring Concert Sound estimate, home page photo, test photos/requests moved out). Closing line capitalized and 13 "quote" lines changed to "estimate" (insurance keeps "quote").
- [x] Dec 16: Estimates tell the job's story (one Add work page, About this job, line details, new customer page). Shawn to test on Audio Pro.
- [x] Dec 16: Link card redesign: logo on the photo or big name, "Your estimate for [name]" under estimate cards, no "Powered by Found" (approved by Shawn). Not viewed on an iPhone.
- [x] Estimate link card shortened to "Estimate from [business]" (built Dec 16; Shawn to test)
- [x] New estimate rebuilt as a guided flow (who, work, finished estimate) after Shawn's iPhone feedback (built Dec 16; Shawn to test)
- [x] New estimate screen redesigned to match the saved estimate (built Dec 16; Shawn to test).
- [x] Photo viewer back arrow fix confirmed working on Shawn's iPhone (Dec 16).
- [x] Customer thank-you screens redesigned for every form and template (Dec 16).
- [x] Face ID lock: start Face ID after the page loads (intro no longer held 8 s) (Dec 16).
- [x] Face ID required to open the app, plus App settings switch (Dec 16).
- [x] App settings on Account: Face ID sign-in and new lead alerts switches (Dec 15).
- [x] Estimate screen redesigned: total first, add work as its own page, review card (Dec 15). Shawn to check on iPhone.
- [ ] Bring the New estimate builder up to the same design.
- [x] (Fix built Dec 16, in the next app build; Shawn to confirm) Photo viewer back arrow (native app) does nothing; swipe down works.
- [x] Shared job link card photo upright (Dec 15).
- [x] Shared job links open again with a photo card (Dec 15). Shawn to check on iPhone.
- [x] (Fixed Dec 16: add one line at a time, edits checked against saved lines) Estimate work lines can be wiped: adding or saving work sends the whole list from the phone, so a screen opened before lines existed can replace them. Maria's demo estimate lost its 5 lines this way (restored Dec 15). Fix: add/remove one line at a time on the server.
- [x] Photo delete: old Home photos delete again; new select bar and delete pop-ups (Dec 15). Shawn to check on iPhone.
- [x] Apple review prep Batch 1: privacy/terms/support rewritten, plan prices and claims fixed, in-app upgrade offers hidden, Get paid via Safari, delete/cancel confirms (Dec 15).
- [x] Apple review prep Batch 2: Contacts, Schedule, Email customers, Home lead card, My Services, Locations, sentence-case labels (Dec 15). Shawn to check on iPhone.
- [ ] Remaining slide-ups: dock camera picker, photo annotation, two in Edit My Site, card-update form, Safari hand-off sheet.
- [x] Clients list Recent/A–Z rows and receipt back bar + discount line (Dec 15). Shawn to check on iPhone.
- [x] Plan & Billing, Team, Business Info and client page redesigned from approved mockups (Dec 15). Shawn to check on iPhone.
- [x] Reply page full screen with names filled in (Dec 15, approved by Shawn). Mockup: https://claude.ai/artifact/8gohu47QYnvpqvQFesuxv9
- [ ] Apple submission (Dec 15): reviewer demo business demo-audio built; Shawn sets review@foundco.app password, takes screenshots, fills App Store Connect from docs/app-store-submission.md, final TestFlight pass, submit.
- [ ] Requests-to-proposals plan (team audit Dec 15, approved by Shawn; Step 1 built Dec 15, stage tabs and swipes deferred): mockups https://claude.ai/artifact/Nf4GxMrv7it7zKMbVdhQXY. Step 1 request page slim actions + request list as rows with New/Estimating/Sent/Won and swipes; Step 2 estimates as visual proposals (sections with job photos, Good/Better/Best, big-number price screen, saved prices, client proposal page with signature); Step 3 app build: camera, draw, pins, measure with iPhone inside the estimate; Step 4 AI draft estimate from photos plus voice, priced only from the owner's saved prices, always a draft the owner reviews, hidden until it works; then Android. None of Steps 2-4 block the Apple submission.

- [x] BotID + shared database limits on every public form; held requests send nothing; test sites' forms back on (built Dec 15).
- [ ] After merge: Shawn's real iPhone submission on audiopro (thank-you, lead, push alert) and a bot-style attack that must not reach Leads or send email.
- [ ] Watch test sites a few days; if bots still get through, add Cloudflare Turnstile as a backup.
- [ ] Close old PR #1 (BotID draft) once this ships; it's replaced.
- [ ] Next approved: time and place on job photos.

## December 13 — Photos and videos on the phone

- [x] Camera thumbnail opens review (PR #64, needs app build).
- [x] Still pictures for videos in every grid; new captures show from the phone while uploading.
- [x] No-signal saving for photos and videos in the iPhone app (built Dec 13; test after the app build).
- [ ] No-signal saving for estimates.
- [ ] Send the same instructions to the Android conversation once the iPhone side is confirmed.
- [x] Photos grid like iPhone Photos: server previews for all businesses, pinch to resize, actions inside the photo.
- [x] Apple's native photo grid in the FoundCo app (Dec 14, needs app build and iPhone test).
- [x] Native pinch without black + native full-screen photo + Use on Page full screen (Dec 14, needs app build; Shawn to test).
- [x] Pinch rebuilt on Apple's transition layout (build 120; Shawn ~90-95% satisfied, accepted for now).
- [x] Last 5-10% of pinch smoothness: rebuilt on three stacked grids with a 0.2s blend, as the three specialist engineers recommended (Dec 14). Needs iPhone test after the new build.
- [x] Pinch sideways snap + heart covering the open photo fixed (Dec 14). Needs iPhone test; if letting go still lags, try the speed-carrying settle.
- [ ] Pinch, later cleanup (Shawn, Dec 14: leave build 122 as is for now). Ideas held by the Core Animation specialist: settle that carries the finger's speed (0.45s, softer), quicker blend between sizes (0.16s linear), and the pinch-during-top-bounce snap. Only with a solid answer, not trial builds.
- [x] Edit My Site redesign: "What do you want to update?" hub built Dec 14. Shawn to test on iPhone.
- [x] Edit My Site: rows ordered by use, Business details full-screen page, edge-to-edge preview, slim Finish line (Dec 14). Shawn to test on iPhone.
- [x] Edit My Site step 1: Pages button, no-logo choice, filler special hidden (Dec 14). Shawn to test on iPhone.
- [ ] Edit My Site step 2: About, Contact, Services, Menu/Products in the "What do you want to change?" style (mockups first, approved Dec 14). Built Dec 14 (page preview + row lists); awaiting Shawn's iPhone check.
- [x] Use on Page redesign (Dec 14, approved): many spots, tap again to remove, Done. Shawn to test on iPhone.
- [ ] Native grid, second pass: Select mode, Projects/job photos, pull to refresh (after Shawn confirms the first pass).
- [ ] Remaining slide-ups on Photos (web viewer's Move sheet, Upgrade sheet) to full-screen pages per the Dec 11 rule.
- [ ] Delete a photo's preview / video's still picture when it is deleted.
- [ ] Decide limits for what a business that is not activated can use.

## December 13 — App Store prep: coming-soon items hidden (backlog)

Hidden everywhere (app and website) so Apple's reviewer never sees unfinished features. Build them, then show them again:
- [ ] **AI quote builder** (Shawn's priority): helps any business put a quote together — balloon artist, plumber, remodeler, general contractor, photographer, etc. Was the "Build with AI · Coming soon" card on new/edit estimate (removed). Ties into the Capture to Quote vision below (photo -> suggested line items). Needs a team round + Shawn's approval before building; it would be a paid AI feature.
- [ ] **Automatic review requests** (Found Business): was listed as "coming soon" on the home page, Plans, Found Business plan page (feature row + FAQ), How it works FAQ and Plan & Billing. Re-add to those lists once it's built.
- [x] App icon W6 + green dot (live, checked by Shawn).
- [ ] Shawn's iPhone checks (delete/restore a test business, sideways photo/video, Airplane Mode capture, long video).
- [ ] Reviewer demo login + notes; payment decision team round; store page; privacy form.

## December 13 — Camera polish

- [x] Camera turns the right way in landscape, Apple yellow, white Done pill (needs Xcode Cloud build + Shawn's iPhone check).
- [ ] Later: Blackmagic-style landscape re-layout of the camera (controls move to the side edge).

## December 12 — Apple submission and pricing

- [x] Google Play organization account verified; FoundCo app created (`app.foundco`).
- [x] Prices approved: $29 / $49 / $79, same everywhere.
- [ ] Shawn: upgrade Supabase FOUND to Pro (storage near the 1 GB free limit, no backups).
- [ ] Verify Google Play emails (public profile, private contact, trader contact): Shawn used shawn@, hello@ and apps@ in different places.
- [x] Stripe: new live prices $29/$49/$79 created; Vercel price settings point to them; site, billing page, terms updated (old prices kept for existing subscribers).
- [x] In the phone app, plan activation, upgrades, add-ons and card updates open foundco.app in Safari (no card form in the app).
- [ ] Apple in-app purchase as a second choice.
- [ ] Investigate storage use later: about 500 MB of 660 MB is test businesses (videos); real clients about 98 MB.
- [x] Apple: account deletion inside the app (built Dec 12; Shawn to test on a throwaway test business after merge).
- [ ] Apple: Face ID sign-in, new-lead push, reviewer demo login, store page, privacy form.
- [ ] Plan limits and add-ons (texts, marketing emails, storage) with usage counter; Twilio texting setup.

## December 11 — FoundCo iPhone beta

- [x] Register `app.foundco` and create the FoundCo App Store Connect listing.
- [x] Configure Codemagic signing and upload the offline beta to internal TestFlight.
- [x] Verify build 1 installs and opens on Shawn's iPhone.
- [x] Upload build 2 with Face ID and an on-device notification test.
- [x] Create FoundCo Testing with automatic distribution and add Shawn.
- [x] Rebuild the app to open the live dashboard with automatic Codemagic builds (approved; replaces the offline test screen).
- [ ] Automatic Codemagic builds did NOT start on the camera merge (Dec 11): Shawn started build 4 (main, fce0cfb) by hand. Connect the GitHub webhook in Codemagic (app settings > Webhooks) so pushes to main build on their own.
- [ ] Confirm build 1.0 (4), the native camera, installs from TestFlight with no compliance prompt.
- [ ] On Shawn's iPhone: password login, business switcher, camera photo + video, library upload, offline screen.
- [x] Face ID / Touch ID sign-in (built Dec 14, website-only; awaiting merge + iPhone test). Next: new-lead push notifications (built Dec 14, needs APNs key + app build), then time and place on job photos.
- [ ] Native iPhone camera (approved December 11), in this order:
  - [ ] 1. Photos like the iPhone Camera, with a 16:9 / 4:3 / 1:1 switch. Opens at 16:9 every time, from any entry point (PR #3; awaiting merge and iPhone test).
  - [ ] 2. Native video: built on a branch (1080p default, 4K switch, stabilization, sound, sideways saves upright, 48 MB cap). Needs merge, one app build and Shawn's iPhone test. Wi-Fi-only upload option still to do.
  - [ ] 3. Smart purpose (Job / Quote / Website), picked from the entry point and business type, one-tap switch; save the purpose per photo so the website only uses Website photos.
  - [ ] 4. Portrait photos and Cinematic video in Website mode (check Apple's requirements first).
  - [ ] 5. Quote markup (Capture to Quote below) and the client live gallery for Job mode.
  - Keep the "Use iPhone Camera / Choose from library" fallback.
- [ ] Set up Shawn's MacBook Air M1 for local builds (Xcode installed): Claude desktop Remote Control + project folder, check Node, run the app straight to his iPhone over USB. Lets us compile-check native code before spending a Codemagic build.
- [ ] Make Codemagic number builds from the latest TestFlight build + 1 (Apple rejects duplicate numbers), so Xcode Cloud (25 free hours/month) or Xcode on the MacBook can upload too. Bundle into the next native build; until then, only Codemagic uploads to TestFlight.
- [ ] Keep only one automatic builder (Codemagic for now); Xcode Cloud as backup when Codemagic queues are long.
- [ ] Official sign-in, Step 1 (approved Dec 11, website only): 6-digit email code typed in the app, forgot password fully in the app, live checklist on the new-password screen. Built on PR; Shawn tests on his phone after it goes live.
- [x] Native camera not opening in the app: fixed (plugin proxy treated as a promise); diagnostic removed.
- [ ] Next native build (one bundle): native video, top label shows job name or nothing, "camera is open" signal — built on a branch, awaiting merge + build + iPhone test. Email links open the app — checked, NOT built (needs Apple Team ID, Associated Domains on the app.foundco App ID, refreshed signing profile, apple-app-site-association file, and app code to open the link). Then Face ID sign-in.
- [ ] Official sign-in, Step 2 (approved Dec 11, next native build): email links open the app (Universal Links: apple-app-site-association on my.foundco.app + Associated Domains in the app), iPhone Passwords save/fill inside the app, then Face ID sign-in.
- [ ] Later, separate decision: Sign in with Apple, passkeys.
- [ ] New-lead push notifications (needs a native build and Apple push setup).
- [x] Build 100 (native video) built on Xcode Cloud and installed via TestFlight (added to FoundCo Testing by hand).
- [ ] Xcode Cloud: add the "TestFlight Internal Testing → FoundCo Testing" post-action to the Default workflow so builds reach the phone without a manual add.
- [ ] Camera polish (approved Dec 11): iPhone-style layout live in build 101 (Shawn: "so much better"). Done dialog second fix on the website (app-only): only this session's captures block Done, and real failures name their cause. Needs Shawn's iPhone retest. Storage-reconnect fix (Dec 11, after "initial-write/UnknownError"): website-only, awaiting iPhone retest. Retry-after-close fix (Dec 11, photos lost/video saved): website-only, awaiting iPhone retest; native .overFullScreen proposed. Camera retry fix confirmed by Shawn on iPhone (2 photos + video saved). Loader Pass 1 (centered spinner + dock prefetch) live and confirmed by Shawn. Pass 2 (tabs open from remembered data, background pre-load) live (PR #21), awaiting iPhone test.

- [ ] Projects redesign (mockup C): live; Shawn tested Dec 12, screens good. Follow-ups approved Dec 12 (mockups first): standard inner-page frame (fixed back bar, FOUND/gear bar hidden on inner pages), Notes as full page, Build Estimate cleaned onto the frame, Share as full "Send to customer" page with preview card and no raw link. Built Dec 12 (PR pending merge): inner-page bar, Notes page, estimate screens, share page; needs Shawn's iPhone test.
- [x] One bar per page: Photos done (Dec 12): one glass bar, back arrow only off-dock, tabs under it.
- [x] More page + Organize Dock redesign (built Dec 12, PR pending merge).
- [ ] Follow-ups from the Organize Dock round: save the dock to the account, not just the phone (Priya); check long dock names like Reservations and Appointments at dock size before the App Store launch (Angela); decide the owner-facing name for businesses with no industry, which still fall back to "Leads"; vibration on drag needs a haptics plugin in the next app build (Chris).
- [x] Glass bars stage 2 (built Dec 12, PR pending merge): one-bar design for Leads, Estimates, Clients/People, Contacts, More (with gear), Edit My Site, Business Info, Billing, Schedule, Team, Menu, Products, Marketing, Locations. Follow-up: Email compose/sent screens still show the FOUND bar (done Dec 12: own back bar).
- [ ] AI estimate from a photo (Shawn, Dec 12): paid add-on that drafts and prices an estimate from a photo. "Coming soon" card is live in the builder; the feature itself needs a team round and scoping.
- [x] Test sites 404 (Dec 12): public lookup no longer hides test businesses; forms/emails for test businesses stay blocked, Google stays blocked.
- [ ] No slide-ups rule (approved Dec 11): stage 1 (Add Photos page, branded confirm pop-up) live via PR #23; Shawn tested it on iPhone. Jobs follow-up (Jobs tile, full-screen New Job, Continue shortcut, bottom Add button, arrow-only back) built, awaiting iPhone test. Next stages: 2) rest of Photos + bottom-bar camera/upload chooser, 3) Leads and Estimates, 4) Edit My Site, 5) everything else incl. admin billing confirms.

## Vision — Capture to Quote (recorded December 11, not approved for build)

Shawn's vision: annotation 10-100x better than CompanyCam, for every industry (balloon artist, contractor, photographer). Team discussion shown in chat; no build approved yet.

- One photo, two directions: right after capture, choose **Use for a quote** or **Use for my website** (or both). Website keeps the clean original; quote opens markup.
- Meaningful markup (Apple Markup feel): price tags that become estimate line items, measurements (manual; LiDAR auto-measure later), numbered pins with notes and voice notes, before/after pairs.
- Two-way link: change a price on the photo and the quote updates, and the reverse. Customers see marked-up photos in the quote and can tap pins.
- Later: AI-suggested line items from a photo.
- Requirement for the native camera now: always keep the original photo untouched and store annotations as editable layers (today's AnnotationEditor burns markup into a copy).
- [ ] Complete public release gates and separate Google Play organization enrollment. [Store audit](docs/foundco-store-readiness.md)

## December 5 — P0 security incident (OPEN)

- [x] Correct seven misclassified test tenants; verify 40/40 owned by Shawn marked test.
- [x] Commit public lookup, submission and shared email guards (9a8fbac, 8a3678d, 79e18b6, 7fa753f, b14db10).
- [x] Audit today's lead/email counts: HVAC 27 open leads, 55 accepted email sends; two customer leads classified spam.
- [ ] Verify exact latest deployment and anonymous test denial, legitimate customer flows, and no new HVAC activity.
- [ ] Audit all submission paths, persistent rate limits, bot verification, future test classification and tenant isolation.
- [ ] Review historical customer impact and follow-up automation; preserve evidence.

## November 30 — Approved full-display UI publication

- [x] Shawn approves push; cc5c017 published after clean/fresh ancestry checks.
- [x] Exact-SHA production READY and GitHub Build46527239552 success.
- [x] All12 read-only live dashboard/auth and four-client checks; normal MD closeout.
- [ ] Shawn tests new full-display UI, working zoom choices, Photo/Video both poses,
  full original playback and retained/uploaded captures on iPhone.

## November 30 — Full-display UI approved locally, review before push

- [x] Shawn approves full-display whole-frame stage/floating controls and hiding
  unusable zooms; explicitly NO PUSH before review.
- [x] Implement only presentation/render filtering;27camera functions source-equal
  to working version. No capture/codec/queue/zoom-handler change.
- [x] Full geometry/crop/UI-recovery, actual zoom-state, profile and persistence
  checks pass; independent design and separate product reviews recommend draft.
- [x] All14readiness groups including zoom membership/encoding/record behavior;
  short-screen error reachability and complete frozen UI/recovery suites pass.
- [x] Frozen production build exits0, TypeScript/all89pages; source hash unchanged.
- [x] Save tested local draft and normal MDs; actual remote main7259639 unchanged.
- [ ] Shawn reviews updated portrait/landscape UI before any push.
- [ ] New UI physical iPhone acceptance. Prior live capture success remains valid
  only for tested996fd0b flows; do not generalize it to this new layout.

## November 30 — Capture field pass; immersive UI proposal

- [x] Shawn confirms live996fd0b Photo/Video portrait+landscape capture and faster
  saves. Those specific phone checks pass; UI remains rejected.
- [x] Independent design/product/engineering review of full-display/floating chrome
  and hiding unavailable zoom choices; findings visible in chat.
- [x] Product cross-review accepts full-display whole-frame fit and withdraws
  full-cover/boundary proposal; tradeoffs visible.
- [ ] Shawn approves bounded UI scope before app changes; preserve working capture.
- [ ] Implement/test approved visual scope, including usable zoom membership,
  busy/recording stability, safe areas and preview-to-saved framing; no release yet.
- [ ] Separate full playback/zoom/flip and repeated recovery phone acceptance.

## November 30 — Publication authorized, acceptance still open

- [x] Shawn cannot view screenshots but explicitly approves push;996fd0b published
  to GitHub main after clean-tree/fresh-ancestry checks.
- [x] Exact-SHA Vercel READY, Actions46515285507/job142189091161 success and
  all12read-only live client/auth checks; existing MD closeout.
- [ ] Shawn reviews the actual live layout and tests affected iPhone Photo/Video,
  both orientations, zoom, full playback and retained/uploaded captures.
- Earlier no-push notes are superseded; inability to view drafts is NOT acceptance.

## November 30 — Approved local restore; corrected draft awaits review

- [x] Restore prior `9ee7248` readiness/capture basis locally; baseline browser pass.
- [x] Follow Shawn's corrected all-bottom layout; side rail rejected/superseded.
- [x] Match Photo display/capture crop; contain whole Video frame; stable recording
  geometry and capability-aware 0.5/1×/2/4/8 zoom states with truthful readback.
- [x] Independent Jony design and separate Steve product recommendations on revised
  concrete images; engineering blockers corrected and source GO conditional on checks.
- [x] Compatibility/profile/persistence/zoom tests, actual React zoom-state tests,
  readiness and initial complete UI/recovery suites pass.
- [x] Final frozen UI/recovery and adaptive stability checks; final source reviews.
- [x] Frozen production build exits0, TypeScript/all89pages; reviewed hashes stable.
- [x] Save local draft and existing MDs. Remote main stillae2254b; no push/deploy.
- [ ] Shawn approves the actual corrected images. **NO PUSH until review.**
- [ ] Affected-iPhone capture, both poses, saved framing/zoom/full playback and
  reopen/upload recovery; no local-restore phone success claimed.
- Compression remains unchanged; high digital Photo zoom trades detail for reach.

## November 30 - URGENT actual iPhone regression

- [ ] Restore capture reliability after Video readiness/restart loop reported
  after032c77f. Prior9ee7248 both-orientation photo/video success now user-confirmed.
- [ ] Finish visible independent engineering/design/media-quality audit; obtain
  approval of precise containment/repair before application changes/publication.
- [x] Three independent audit recommendations visible. Engineering reproduces
  synthetic callback-progress compatibility failures; actual phone cause unproven.
- [ ] Shawn approves proposed exact9ee7248camera/helper/test local restoration,
  qualification and affected-iPhone check before any further push.
- [ ] Separate bounded-preview/controls proposal; landscape full-preview overlap
  source-confirmed. Photo preview/saved crop and Video whole frame must agree.
- [ ] Physical iPhone acceptance is FAILED; desktop tests cannot close it.
- Compression tuning remains measured/separate; preserve quality/bytes/queue.

## November 30 - Approved publication

- [x] Shawn approves push;032c77f pushed normally after fresh ancestry verification.
- [x] Exact-SHA Vercel READY and GitHub Build46449210456/job141954782439 success.
- [x] All12read-only live dashboard/auth/four-client checks and existing MD closeout.
- [ ] Physical iPhone Photo-to-Video, both shapes/full original playback, rotation
  interruption retention and reopen/upload recovery. Separate dashboard landscape.

Earlier no-push checklists are historical; November30 approval supersedes them.

## November 29 - Approved reconciliation: local only, review before push

- [x] Shawn approves bounded reconciliation and explicitly withholds push.
- [x] Reconcile both histories locally, preserve measured-frame camera/Photo,
  originals/recovery and live manifest any; add browser API regression coverage.
- [x] Slow/irregular delivery concern not reproduced; helper unchanged and added
  bounded moving/frozen regressions pass, negative control detects loosened guard.
- [x] Full readiness/uploadUI browsers, helper/profile, persistence, TUS,
 84upload-recovery groups and native Chromium record/decode pass.
- [x] Independent design visually accepts all six stop/Finishing/Saving fixtures.
- [x] Final independent engineering rereview and15media-integrity browser groups.
- [x] Final frozen production build exits0, TypeScript/all89pages; source unchanged.
- [x] Save completed local merge with existing MDs.
- [ ] Shawn reviews BEFORE any push; no publication approval given.
- [ ] Physical iPhone acceptance after separately approved release; dashboard
  landscape qualification remains open. Production remains9ee7248.

## November 29 - Team camera reconciliation proposal

- [x] Fetch current main; confirm exact production9ee7248 READY, CI46125247197
  SUCCESS and12read-only live/auth/four-client checks pass.
- [x] Two independent AI reviews visible: measured-frame local basis preferred,
  with engineering100ms slow-frame concern and shared rotation scope distinguished.
- [ ] Shawn approves bounded application reconciliation before merge/app changes.
- [ ] Qualify slow/irregular vs frozen frames; reconcile camera/tests/history while
  preserving Photo, originals and upload recovery. Keep live manifest any unchanged.
- [ ] Integrated browser regressions, independent review, frozen build and physical
  iPhone acceptance; production publication remains separately gated.

## November 29 - Current reconciliation and week preparation

- [x] Compare local brief/handoff/tasks, source and actual GitHub main read-only.
- [ ] Reconcile divergent local84d41b8 and remote9ee7248, approval history and
  contradictory publication notes before any release. Preserve both versions.
- [x] Remote9ee7248 reports Vercel success and Build46125247197 success.
- [ ] Verify actual deployment SHA/live-client safety and physical iPhone behavior;
  status reports alone do not close acceptance. No new source published here.
- [ ] Visible team review of current store-readiness gaps and bounded next scope:
  native build, deletion/privacy, accessibility, plan journeys, platform billing,
  shared entitlements, reviewer access/assets. All three packages remain V1.
- [ ] Confirm D-U-N-S receipt when available; developer enrollment is distinct
  from a tested, submission-ready app. No arrival date or approval guaranteed.

Older local release checklist below predates discovery of remote9ee7248; it is
not authorization to push84d41b8 without reconciliation.

- [x] Shawn approves phone-led Video/measured status and stop-retain on delivered
  frame change, without automatic recording restart.
- [x] Finish21moving-frame/async start/lifecycle/stop-retain browser groups, existing
  upload/profile suites, strict helper tests and independent source/visual reviews.
- [x] Final frozen build exits0 with saved log/exit record; local release prepared.
- [ ] Publish only the approved repair; verify GitHub Actions, exact-SHA Vercel READY
  and read-only live dashboard/auth/four-client checks.
- [ ] Physical iPhone qualification: both shapes, rotation lock/foreground return,
  automatic stop with retained clip and full original playback.

- [ ] Latest field result: Portrait records; reported non9:16/landscape failure.
  Actual newest clip decodes1080x1920; clarify preview vs saved file and physical
  rotation before implementation. Tall/wide-only verifier gap and absent explicit
  rotation lifecycle require team scope review. No new app changes authorized.

- [x] Review physical463FFFD3 mismatch; Shawn approves bounded primary-orientation
  profile correction. Preserve guard/originals; no silent fallback policy.
- [x] Complete12independent-delivery browser groups, full camera upload UI/profile
  suites and synthetic old-tuple negative; reviews and frozen build pass.
- [x] Shawn approves Push:010354a live; GitHub46114034789 SUCCESS, Vercel
  D3tmBuUdEywQeU9t1bEn52VgoqXv READY/exactSHA and live checks pass.
- [ ] Physical iPhone portrait preview and full original playback after010354a.
- [ ] Physical iPhone: Photo to Video, upright preview and full original playback;
  rear/front and horizontal/rotation cases remain separate acceptance gates.

- [x] Finish approved readiness repair qualification: eight actual browser groups,
  profile/handler/timeout suite, camera upload UI regressions and frozen build pass.
- [x] Prepare, visually inspect and save interactive vertical/horizontal camera
  mockups at docs/camera-design-review.html.
- [ ] Shawn reviews mockups before any layout rebuild; rotation policy unresolved.
- [x] Shawn approves Push: 2e3353f live, exact-SHA Vercel READY, GitHub Build
  run46109912929 SUCCESS and live read-only dashboard/auth/four-client checks pass.
- [ ] Physical iPhone photo-to-immediate-Video recording/playback acceptance.
- [ ] Separate build reliability follow-up: 88f3afb GitHub next/font failure; same
  application code passed in da27bde. Do not ignore future CI alerts.

## November 27 - Camera field failure takes priority

- [x] Complete visible independent camera design/product/engineering discussion;
  Shawn approves focused readiness repair and design mockups. Photo-to-Video dropped-tap path
  confirmed in source; exact iPhone cause and framing/rotation behavior unresolved.
- [ ] Qualify retained mode intent, bounded readiness feedback and actual framing
  against physical iPhone capture/playback, preserving originals and shared queue.


## November 27 - Approved shared UI release preparation

- [x] Implement approved selection clarity and contextual Home upload status.
- [x] Verify actual PhotoCard selection geometry, owner/staff placement, existing
  review, camera recovery UI and Pro/Home regressions with real Chromium.
- [x] Complete final production build and renewed independent source/visual review.
- [x] Save tested release and existing MD records in local Git.
- [x] Shawn approves Push; 88f3afb live, exact-SHA READY deployment and read-only
  dashboard/auth/four-client checks pass.
- [ ] Physical iPhone acceptance: below-action status/Review and video selection.
- [ ] Separate follow-up: baseline normal-mode gallery overlay crowding at narrow
  widths/enlarged text; not changed by this bounded selection repair.

Older unchecked proposal/approval entries below are historical, superseded by the
approved implementation and this current checklist.

- [x] Shawnapproves minimalUIaftervisiblemeeting: mode-awareVIDEObadge, contextual
  Homeuploadrow withEXISTINGpendingReview; Photos-localpendingstripdeferred.
- [ ] FinishsharedUIimplementation/source-basedbrowserchecks, independentdesign/
  engineeringreview andfrozenbuild. Preservequeue/auth/otherpageReviewandallindustries.
- [ ] Publish onlyafter finaltestedreleaseapproval; thenphysicaliPhoneUIacceptance.

- [ ] Await Shawn yes/no after visible Jony/Steve-led design discussion: repair
  VIDEO/checkmark overlap with mode-aware badge; routineHome uploadstatus belowfull
  actiongrid/quietreviewrow, preserveurgent/globalreview access andallindustryscope.
  No app edits authorized/made for this proposal. Review exchange in handoff.
- [ ] Resolve Shawn's Photos-destination input beforeimplementation: minimal
  tappablerowretainsdirectpendingReview(recommendedbybothreviews), or separately
  scopePhotos-localpendingstrip+completion/navigationhandling. Plainlinkisnot enough.

- [x] Shawn approves anchored retry correction/private wait diagnostics after actual
  engineering and Jony/Steve-role reviews; weak Mexico carrier context recorded.
- [x] Finish policy/integrity browser regressions, independent source review and
  final frozen build; preserve future deadlines, bounds, ownership and original bytes.
- [x] Independent29queue/16policy groups, actual old-release negative control,
 15integrity groups,45storage error groups, privacy/UI/TypeScript pass. SourceGO
 queue7bb238f4; final frozen production build passes TypeScript/all89pages, four app hashes unchanged.
- [x] Shawn approves Push; retry/diagnostic repaire588d10 live, Vercel
  5ttkiV5qF3KUe8mvDMZhLNQy4Cn3 READY/exactSHA and live dashboard/auth/four-client checks pass.
- [x] Shawn confirms iPhone queued-photo uploading -> uploaded -> statuses cleared,
  actual photo visible in Photos aftere588d10. HomeWiFi photo recovery/status pass.
- [ ] Confirm video plays fully from Photos; repeat interrupted/offline recovery
  and inspect fresh private diagnostic delivery. No native background-upload promise.
- [ ] Separate native app-owned file/background transfer design and device tests;
  store wrapping alone does not add it. Research sources recorded in handoff.

- [x] HomeWiFi field follow-up3C19F39E: queued-photo completion/status cleanup
  confirmed by Shawn aftere588d10; video cloudarrival19:30 previously confirmed.
  Reproduce aged-cycle fresh15minute delay and successful cooldown exit; review
  bounded automatic recovery/diagnostic correction implemented/released. No clearing.
- [x] Independent actual-browser reproduction3/3: aged1attempt addsnew15minute wait;
  capture and sharedcontext cooldowns eventually succeed. Independent design supports
  bounded automatic clock correction/safe diagnostics; subsequently approved/releasede588d10.

- [x] Shawn approves integrity-first device storage repair and measured compression
  after visible actual independent engineering/design review.
- [x] Finish final-source browser qualification/build and independent signoff for
  immutable bytes/separate metadata, safe old-client conversion and unreadable UI.
- [x] Shawn approves Push; repairdcf7abd live, VercelCTzCp3LGMVwfLtkQfPGoAcjjnBSF
  READY/exactSHA and dashboard/auth/four-client checks pass.
- [ ] Physical iPhone weak-signal capture/reopen/upload/playback acceptance after
  Shawn rests; desktop browser qualification does not certify Safari.
- [x] Measure synthetic desktop encoding profiles; preserve production defaults.
- [ ] Physically compare full-resolution JPEG.85 and1080p3Mbps against current
  settings using labels/wiring/motion/low light before choosing automatic defaults.

- [x] November22 reopened-media integrity: C6D4BCCD broken photo/unplayable video;
  Sentry capture-update UnknownError after metadata-only verified save. Qualify
  immutable payload/separate metadata, byte readback and real decode/reopen tests;
  preserve legacy/old tabs/scopes. Shawn approved implementation; independent
  29queue/15integrity browser groups pass. Build/publication/phone gates above.
- [x] Benchmark automatic photo/video compression against detail, size and encode
  cost; existing JPEG.92 and1080p5Mbps are already compression. Physical iPhone
  comparison remains above; no hidden downgrade or existing-original rewrite.

## November 21 - Apple-Led Shared Store Preparation

- [x] November22 latest actual iPhone warning: Shawn approves urgent precise local-save vs queue-maintenance error repair and sanitized diagnostics; preserve originals, no storage-full/network assumption or clearing. Team reviews recorded.
- [x] Implement and independently review urgent save-state/empty-review correction;45storage error groups,29real-browser queue groups, camera/inline/privacy/capture regressions pass. Observer-after-commit false failure corrected; bytes/auth preserved.
- [x] Final six-source frozen build passes TypeScript/all89pages; independent build condition satisfied.
- [x] Approved urgent repair6dfac52 live; VercelE1wpTdvwewKxam4BkuRJSfKyDUb4 READY/exactSHA; live dashboard/auth/context and four-client/HiramGallery checks pass. Actual iPhone cause/physical acceptance remains open.
- [x] Old-session question superseded: Shawn closed/reopened and says generic test captures are disposable. No broad storage clearing/signout authorized.
- [x] Empty Review error/hydration latch race from1AF3F644 addressed in released6dfac52; target precedence/late hydration/terminal/scope regressions pass. New broken-media issue tracked above; blank view alone did not establish loss.

- [x] November22 actual iPhone follow-up: Shawn approves both status-noise/portrait corrections after visible design and recorder reviews.
- [x] Implement one-owner/transient inline status, no-permission pending review, stable-ID selection/terminal races; direct portrait ideals and bounded live/decoded aspect checks with stale/control/late-frame guards. Browser/profile/persistence tests and role reviews pass; no queue/helper/API changes.
- [x] Final follow-up build passes TypeScript/all89pages; seven application-file hashes unchanged, role-review build condition satisfied.
- [x] Tested follow-up source and existing MDs saved in the local release commit (see git log).
- [x] Shawn approves Push;3c92153 live, Vercel8URNz9SL5ifG1HKRx1qsQmGPhCmu READY/exactSHA; live login/dashboard/Photos/context/auth protection and four-client/HiramGallery checks pass.
- [ ] Physical acceptance failed for portrait per Shawn/screenshots; verify corrected Safari/PWA front/rear/lock preview and saved playback before marking complete.

- [x] Approve fresh Jony-led/Steve-co-led camera/review layout proposal: reserved status above raised shutter controls, clear hierarchy, optional Format consolidation, responsive safe areas/tap targets; preserve queue behavior.
- [x] Approve measured video/media pipeline plan: qualify explicit recording profile, resumable transfers/byte progress, real browser-to-Supabase and device detail-quality tests. Current10secvideo cause still unproven; no speculative compression fix or paid upgrade.
- [x] Implement approved layout and resumable media upgrade; UI/engineering reviews and production build pass. Publication remains separate.
- [x] Implement scoped layout/Format, explicit best-effort recording profile and direct signed TUS with durable resume/transient progress; old tabs and originals protected.
- [x] Real browser-to-Supabase8MiB upload/interruption/fresh-token resume/hash/exact cleanup confirmed; no client records/media/settings touched.
- [x] Final build/evidence and actual role reviews completed;84helper/APIgroups,18queuegroups, HTTP/real-storage/recording/UI tests pass. Sole copy correction verified in emitted bundle.
- [x] Shawn approves Push November22; b75306a live, Vercel FT4vQRiUkHRMBoctHJP1ruy5gb4B READY/exactSHA; public login/dashboard/Photos/context/auth isolation and four-client/HiramGallery checks pass.
- [ ] Physical iPhone save/reopen/weak-signal video upload/playback acceptance; Chrome/storage proof does not certify Safari. Native background remains separate.
- [ ] Separate pre-store triage of14pre-existing npm audit findings(6moderate/6high/2critical); new19upload dependencies had no reported advisories in current audit.

- [x] Jony-led/Steve-co-led visible review; Shawn approves compact camera status correction without Hide/Dismiss/action stack.
- [x] Implement/visually review/test/publish compact camera status correction with95ffa26; preserve retained captures and duplicate-safe retry. New dock/video transport qualification tracked above.
- [x] Jony-led/Steve-co-led visible review; Shawn approves device saving and automatic foreground/reopening recovery.
- [x] Combined compact UI + verified durable queue implemented;53helper/APIgroups,13realbrowserqueuegroups,5camera cases+3negative controls, realReact/IDBUItests pass. Jony-led/Steve-co-ledUX accepts; independent combined engineeringGO conditionalbuild.
- [x] Frozen-source build passes TypeScript/all89 static pages; eight source hashes unchanged. Independent combined engineeringGO build condition satisfied.
- [x] Device-save/recovery live95ffa26 after old-tab compatibility fix. Vercel7AN7qxszC7oHVjzxsWjqxoBiJ1hR READY/exactSHA;57groups/independent review/TypeScript/hostedbuildpass; dashboard/Photos/context200, anon401, wrong-account409, four clients/HiramGallery200.
- [ ] Physical iPhone newcapture/local-save/close/reopen/automatic-upload/video-playback test. Browser/profile-local queue, no native-background guarantee; original video failure still not certified fixed.
- [ ] Investigate actual iPhone video failure after Retry: signing/preflight200, no completedPUT/newMP4 in inspected window. Do not assume network-only cause or call physical acceptance passed.
- [ ] Review/approve temporary sanitized iPhone upload diagnostics (size, stage, timing, HTTP/fetch/timeout only; no video/tokens/private content). Proposal only; not part of compact UI release.

- [x] Shawn approves visible two-reviewer weak-signal camera proposal.
- [x] Implement/test retained-session captures, duplicate-safe retry/reconciliation, initial company binding, stalled-request handling and accurate photo/video/permission wording.25backend groups,5camera scenarios+3negative controls, browser UI and production build pass; independent review approved.
- [x] Published87c46b6; VercelD69dLCfoUkE3hRcfNJgJYW8EFWqy READY exact SHA. Login/admin-view dashboard/Photos200, anonymous PhotosGET/POST401, four clients/HiramGallery200.
- [ ] Physical iPhone weak-signal retry/upload/playback check after release. Durable offline/background recovery is separate.

- [ ] Repeat Audio Pro iPhone video/photo test on reliable WiFi: first attempt failed with Network error - Load failed; physical acceptance remains open.
- [x] Team-scoped upload wait/recovery and accurate error guidance implemented/reviewed/released above; durable offline recovery remains separate.

- [x] Confirm audited checkout0aee66f matches GitHub main; clean working tree at start.
- [x] Three independent camera/design/native reviews visible to Shawn; current source findings recorded in handoff.
- [x] Existing92 Pro-choice checks and7 journey groups pass on synthetic data.
- [x] Shawn approves first bounded camera filename repair; one-line patch and independent engineering source signoff.
- [x] Five actual handler/helper/API persistence scenarios and three old-source negative controls pass; independent test review accepted.
- [x] Build/TypeScript/all89 pages passed; e14cb03 live READY with exact SHA, dashboard200/auth401 and four client sites200.
- [ ] Sunday physical iPhone: record/upload/reopen/playback, plus still photo and annotation; older wrongly named media remains separate.
- [ ] Review microphone timing and denial outcome, recorder session/stop/close cleanup.
- [ ] Shared accessibility preview and all3 plan journeys, including visibility/discovery mismatch.
- [ ] Account deletion and privacy/storage/AI data-flow review.
- [ ] Native production architecture decision; Sunday Mac/Xcode/device feasibility session.
- [ ] Apple/Google billing, cross-platform entitlement and duplicate purchase design; exact prices/offers remain open.
- [ ] Reviewer accounts, screenshots, privacy forms, device testing and store submission after enrollment.
- Apple leads. Android progresses alongside shared work. All existing product/plans remain version1 scope.

## November 20 - Client-Only Email Cleanup (Approved)

- [x] Namecheap/Spark send and receive confirmed by Shawn.
- [x] Independent product/engineering review; general inbox, manual composer and unread alerts retired in source.
- [x] Preserve client correspondence/business email history and automated delivery tracking.
- [x] Remove only incoming webhook event; disable general mailbox flags for next deploy.
- [x] Build/TypeScript/all89 pages pass; f37a17c pushed, Vercel SUCCESS, live admin/auth and four-site checks pass.
- [ ] Verify hello/support aliases, then exact review of four held education drafts.
- Custom inbox redesign, attachments, threads and inbound recovery work below are superseded by the approved retirement.

## November 19 - Namecheap Mailbox Transition

- [x] Explicit approval, Namecheap DKIM/SPF and incoming MX installed, public DNS checked.
- [x] Resend sending DNS preserved and provider verified; controlled personal test delivered and confirmed by Shawn.
- [x] Shawn confirms Namecheap webmail send/reply and Spark working (Nov19-20).
- [ ] Validate hello/support alias sending if required; Spark is the chosen mail app.
- [ ] Decide future Found Received UI behavior now that incoming mail routes to Namecheap.

Follow BRIEF.md; SESSION_HANDOFF.md holds current truth. Active items are above the
historical divider below; old unchecked items are not automatic authorization.

## Priority - Found In-App Receiving Before Outreach

- [x] Disabled interface published/verified through b3c3977; four sites200.
- [x] Shawn confirms shawn address; actual independent leads review bounded shared
  aliases, unknown catch-all quarantine and manual single-recipient Compose.
- [x] Verify existing Vercel/DNS access; production Resend credentials exist but
  sensitive/non-readable. User setup-key handoff pending, no secret in chat.
- [x] Prepare alias+manual-composer extension and unapplied003 migration; core,
  SQL, history, hydrated interaction/page-boundary checks and TypeScript pass.
- [x] Final disabled-control rendered rereview; independent product/design/security
  acceptance.329 local browser assertions/56 screenshots,49+22 hydration checks,
  15 page boundaries; no provider/real-action proof.
- [x] Final frozen production build/TypeScript/all89 static pages; hash matches.
  Existing Sent-browser regression passes; save/publish reviewed disabled build.
- [x] Prepare/review narrowly scoped runtime configuration check (577 synthetic
  checks), using existing protected credential without retrieving or returning it.
  Only fixed Resend GET metadata; no secrets, message contents or mutations.
- [x] Build/publish read-only check through cef7142, Vercel success. Runtime key
  present but provider setup reads forbidden; anon401. Secure setup key needed.
- [x] Live read-only Sent/Received/Compose and four client Home pages200; gates off.
- [x] Nov 19: new Full-access key handed off securely; Shawn approved activation.
  Migrations applied, live key swapped, receiving flag on, webhook+MX live.
  Two real test messages received in Admin -> Emails -> Received.
- [ ] Shawn confirms /api/admin/mail-config with the new live key; then revoke the
  old send-only key and the Oct 28 chat-pasted key.
- [x] Sending turned on at Shawn's request (Nov 19). [ ] First real send test.
- [ ] Staged admin mail redesign (reading view, one-step send): team review pending.
- [ ] Recovery scheduler, quota/cost check, spam/quarantine real-mail test.

- [x] Shawn chooses in-app receiving/notifications and strong spam protection;
  hold all four education messages and drip activation.
- [x] Actual Steve/Jony-led discussion with Craig review: Received/Sent, spam
  quarantine, unread indicator, safe message viewing/recovery and manual replies.
- [x] Shawn approval of concrete first-build scope, local preparation only.
- [x] Prepare local inbox/reply implementation and two unapplied service-only
  migrations; flags off, receiving cron deliberately unregistered.
- [x] Independent product/design/security rereviews;700 synthetic safety/storage/
  reply/interaction/history checks,159 layout assertions/28 previews and five
  existing Sent-browser groups. Real delivery/concurrency remain unverified.
- [x] Final frozen-source production build/TypeScript/all88 static pages pass;
  source hashes match. Local source save a1214e8 and preview ready; no push or
  live activation. See current handoff for controlled-release prerequisites.
- [ ] Verify Resend/DNS access, plan/quotas/costs, receiving/auth evidence and
  attachment/retention policy before separately approved live activation.
- [ ] Controlled inbound/reply/spam/recovery/access tests before any held outreach.

## Proposed - Fountain Co Drip System (October 28)

- [x] Shawn requested urgent pathway preparation and first message(s); actual
  product/design/engineering recommendation is one orientation per four clients,
  camera no earlier than seven days later, no catch-up batch or scheduler.
- [x] Prepare disabled path definitions/pure draft builder,71 checks, TypeScript,
 12 local layout checks; verify recipients/sites/suppression history read-only.
- [ ] Final exact four-message review/approval, including help/stop contact;
  no message sent or live client enrolled yet.

- [x] Actual Steve/Jony-led discussion with independent engineering contribution:
  new-client lessons, reviewed existing-client enrollment, optional monthly path.
- [x] Draft cadence/paths and domain branch recorded in existing SESSION_HANDOFF;
  no enrollment, implementation, schema, sends or release authorized.
- [ ] Shawn approval of proposed paths/timeline, then exact messages/eligibility,
  preference/stop rules and verified company-safe links for implementation review.
- [ ] Separately approve implementation, controlled tests and production sending;
  no welcome replay, retroactive catch-up or guessed nonuse for current clients.

## Now - Admin Found Client Communication History

- [x] Visible independent design/product/engineering meeting: accurate Found-client
  history first, mobile category selector, separate business/admin/unknown records.
- [x] Shawn approved Steve/Jony-led client-first direction for preparation.
- [x] Prepare conservative shared classification, complete metadata pagination,
  exact counts, client overview/timelines and separate unknown/unlinked records.
- [x] Preserve staff-flag review, scoped retired history, auth, explicit clientflags;
  new overview/history read-only, existing manual detail tools retained.
- [x] 278 synthetic checks/five Chromium groups and read-only live loader check.
  Independent product/design/engineering reviews passed bounded refinement.
- [x] Final narrow-phone selector polish; browser rerun, TypeScript and production
  build/all86 pages pass. Independent visual/product/engineering acceptance.
- [x] Shawn preview acceptance and explicit publication approval for4b86c46.
- [x] Published through aa90eb7, remote SHA verified; Vercel
  EmaAqeSHGFrw7dnKm2tTgkN5zquS success. Authenticated read-only overview,
  Hiram timeline, unlinked/Business/Admin alerts GETs pass. Login/four public
  client Home pages pass. No sends, forms or account mutations.
- [ ] Separately review Found customer-success journey/copy/triggers; no sending,
  backfill, automation or schedule authorized by this planning discussion.

## Now - October 27 Branding And Chooser Follow-up

- [x] Prepare approved existing-token typography hierarchy and hidden accessible
  legend; normal preview and computed hierarchy checks pass.
- [x] Shawn approved constrained scrolling-title fallback. Prepared adaptive mode,
  persistent X/footer, compact empty space, retained focus and unchanged choices.
- [x] Complete-choice reading space, consent and resize checks pass; independent
  visual rereview accepts normal/enlarged preview. Eleven Chromium groups/92 layouts.
- [x] Final production build/TypeScript/86 pages and independent engineering review pass.
- [x] Shawn explicitly approved pushing tested source 8ccd17b.
- [x] Pushed through df67fb5, remote SHA verified; Vercel
  FHqCrwQ7dRpgrjGWknkcpaL3rA44 success. Logo/login/four client Home checks pass.

- [x] Prepare narrow title-first initial focus correction after Shawn rejected
  auto-highlighted Close; visible independent reviews, browser focus checks pass.
- [x] Shawn explicitly approved publishing focus correction 3366549.
- [x] Focus correction published through 72f7912; Vercel
  FLys3tGxMwpdvHftN8skU6HsjE3D success. Logo/login/four client Home checks pass.

- [x] Visible independent discussion and Shawn approval for preview direction.
- [x] Prepare mobile sheet/desktop dialog, fixed title/X and Save/Later,
  scrollable choices and warnings; retain all existing save/consent behavior.
- [x] Diagnose missing logo: middleware rewrites public mask into dashboard.
  Exact Found-owned-host asset exception prepared; tenant/auth routes preserved.
- [x] Eleven Chromium groups, 92 Home layouts, short-screen enlarged-text and
  pending-save close/reopen checks pass; 213 route checks and seven journey groups.
- [x] Independent visual/engineering rereviews: no blockers; production build,
  TypeScript and 86 static pages pass. Fixed-size close icon refinement prepared.
- [x] Shawn preview acceptance and explicit publication approval for c3e9993.
- [x] Pushed through b0945c2, main SHA verified; Vercel
  5FC2LCVwwfzsBTQ7wd8oqwir5kkr success. Live wordmark HTTP 200/real PNG;
  login/four client Home pages HTTP 200. No client mutations or phone-login claim.

## Now - October 27 Shared Dashboard Visual Polish

- [x] Visible independent visual/CX discussion and Shawn's direction approval:
  shared dashboard across industries, no Hiram-only design, admin bar untouched.
- [x] Prepare modest greeting/full business name, compact tappable Pro row,
  keyboard focus/dialog linkage and enlarged-text-safe tile sizing.
- [x] Nine Chromium groups including 92 layouts over 23 manifest entries;
  Starter/Business, customer/operator-frame, long names, enlarged text and core
  actions pass. Existing Home/auth/recovery/retirement regressions pass.
- [x] Independent visual/CX preview review and engineering review complete.
  Build/TypeScript/86 static pages pass. No backend or database changes.
- [x] Save tested visual source dfe2f13 and show phone preview.
- [x] Shawn explicitly approved publishing shared visual source dfe2f13.
- [x] Published through 0c703b8; remote SHA verified. Vercel deployment
  35hwxftsXbVXYK2GwB5YxVUnxCR5 success. Login/four client Home pages HTTP 200.
  No database or billing work; signed-in phone/inbox check remains deferred.
- [ ] Minor nonblocking Contacts icon/title spacing note retained for later
  visual review, not silent expansion into a full dashboard redesign.

## Now - October 26 Documentation And Staged Protection

### Latest Priority - Approved Pro Included Tool Selection

- [x] Shawn deferred the phone/inbox login check and approved the visible team's
  Pro-choice flow plus bounded selection fixes. Do not auto-select for Hiram.
- [x] Prepare active Pro unset-choice Home prompt and included-only chooser,
  persistent quiet reminder after Later, consent for hidden tools and setup links.
- [x] Prepare atomic selection and shared owner/admin visibility helpers. Keep
  existing picks, billing, all other visibility flags and availability unchanged.
- [x] Independent review races corrected and re-reviewed. 92 SQL/action checks,
  seven Home journey groups, eight Chromium groups and existing regressions pass.
- [x] Final post-review production build, TypeScript and 86 static pages pass.
- [x] Save reviewed source release 8aa08d4 and existing handoff documents.
- [x] Shawn explicitly approved production publication and both database helpers.
- [x] Install helpers via management migration; verify restricted privileges,
  unchanged company/membership fingerprints and security-advisor baseline.
- [x] Push approved code/notes through 9f19a1f to main; remote SHA verified.
  Vercel BvSJ8SfiMeB3QU7J2CE3Zf35ZnYM success. Login, four public client Home
  pages and Hiram Services/Gallery HTTP 200; company fingerprints unchanged.
  No real selection/login reset/email/charge submitted. Signed-in phone check
  remains explicitly deferred, not a prerequisite silently marked complete.
- [ ] Later: audit existing schedule save delete/insert transaction separately.
  This chooser does not initialize/overwrite hours; it opens Hours setup.

### Latest Priority - Existing Customer Journey Audit

- [x] Shawn explicitly approved first repair group: activation duplicate prevention
  plus dependable login/recovery, together but separately tested. Other groups held.
- [x] Implement durable activation guard and locked setup CAS, safe retry navigation,
  succeeded/mode/mapping checks, frozen parameters and existing-subscription reuse.
- [x] Repair login/network/send/expiry/password-count failures; preserve verified
  sessions and internal navigation. No client credential or provider-setting changes.
- [x] Install additive service-only migration; zero attempts initially, unchanged
  protected company/membership fingerprints and security-advisor baseline.
- [x] Regression groups: confirmation 28, SQL 26, auth 49, recovery navigation 9,
  retirement 15, membership 12, billing 60, promo 426. Independent review complete.
- [x] Final production build, TypeScript and 86 static pages pass.
- [x] Save tested source release: 49873fc.
- [x] Obtain explicit production-publication approval and push main through
  4bd2cc9; actual GitHub remote SHA verified. Earlier safety block resolved by Shawn.
- [x] Vercel deployment 2RAsJRLKM9Finy5rrmkrnVkFahVc reports success for 4bd2cc9.
  Post-release login/Hiram Home HTTP 200; rejected callback reaches expired-link login.
- [ ] Actual signed-in phone/inbox/sandbox journey remains unperformed; connected
  browser unavailable. Synthetic Barrio fixture is not a live customer payment test.

- [x] Shawn approved read-only end-to-end investigation FIRST; staged backups
  are separate pending work, not a prerequisite or justification to buy Pro.
- [x] Four source reviews plus read-only live pricing, usage, delivery and error
  aggregates; safe mock reproductions documented in SESSION_HANDOFF. One active
  intro subscription per target client; no duplicate active billing observed.
- [x] Obtain bounded repair approval: repeated activation can create duplicate
  subscriptions in local mocks; email-send false success; interrupted login stuck;
  visible-multi-company password gate; expired-link recovery guidance.
- [x] Pro-choice scope approved; implementation prepared above, not yet live.
  Hiram's own choice remains untouched. Production publication remains separate.
- [ ] Observability: verify/fix dashboard tracker routing, distinguish unknown
  activity from nonuse, missing-table fallbacks and surfaced operational errors.
- [ ] Photo/inquiry reliability: video extension/MIME, upload retry/error copy,
  Favorites false success and email confirmation truthfulness; repairs unapproved.
- [ ] Complete controlled signed-in/browser/device journeys with dedicated test
  account/inbox and Stripe test environment; no real client resets, charges,
  messages or publications under the audit. Obtain missing access/scope safely.
- [ ] Repair stale promo-test mocks before using suite as checkout evidence;
  real activation, invoice lifecycle and 12-month transition remain unproven.
- [ ] Propose adoption assistance only after reliable tracking and actual friction
  are known. Do not auto-contact clients or infer disinterest from absent events.

- [x] Audit cross-AI documentation availability: 19 entry docs exist in both
  checkouts; five byte differences are line endings only. Initial scan covered
  57 tracked Markdown files/582 references; clarify historical/private artifacts
  and retain safe local-only stock review notes at their existing paths in Git.
- [ ] Publish documentation-only commits with Shawn's explicit approval and verify
  remote branch. Local save/commit is not availability to GitHub-only AIs.

- [x] Record Shawn's team clarification: only human is Shawn; other members are
  AI assistants/agents. Actual independent discussion must be visible to him.
- [x] Save backup decisions, business context, all eight role perspectives and
  proposed pre-store milestone in existing files, not a new status document.
- [x] Record approved temporary relaxation of the one-hour data-loss target and
  acceptable few-hours downtime; no new interim numeric loss limit selected.
- [ ] Implement approved basic encrypted database/file backup direction safely:
  establish private offsite destination, retention/key custody and repeatable
  operation, resolve missing details with Shawn, then verify protected copies.
  No export/backup run or subscription purchase completed in this discussion.
- [ ] Prove isolated recovery without customer messages, charges, webhook replay
  or production overwrite. Preserve current tenant access controls when restoring.
- [ ] Return bounded first-milestone execution scope to Shawn. Proposed outcome:
  onboard, serve and recover a customer without Shawn rescuing the process.
  Meeting/documentation approval alone does not start the proposed milestone.
- [ ] Proposed back-end work: customer journey/payment lifecycle, Pro feature
  selection, inquiry delivery, tenant/private photo isolation, AI verification,
  error visibility and hosting eligibility/usage/budget. Barrio Builders first.
- [ ] Proposed parallel front-end work: real product/camera captures, founder
  and reachable support, permitted client examples, inspect unsupported imagery.
  No blanket redesign, publication or copy-consistency work authorized.
- [ ] Later store readiness: native status/real devices, subscription-policy
  design, privacy/deletion, review access, signed beta builds and actual account
  testing requirements. No enrollment, paid upgrade or submission authorized.
- [ ] Select paid-upgrade trigger/review date with Shawn; two-week review was a
  suggestion, not a scheduled reminder. Pro starts at 25/month; optional PITR
  scenario approximately 130/month before extra usage/files, not a required fee.

## Now - Hiram Gallery Follow-Up

Current priority is the security check/recovery proposal below; Gallery decisions
remain pending and are not authorized by this investigation.

- [x] Shawn reports the duplicate-client issue seems fixed. Preserve the shared
  login, paid website and reversible retired record.
- [ ] Resolve the unanswered approval question on removing the visible Gallery
  stock paragraph. Team recommends removal; no source change is deployed.
- [ ] Shawn reviews the exact three generated image candidates. Current Gallery
  is FIVE items (flyer + four people photos), not thirteen. Candidates unpublished;
  target eight total. Review provenance and full framing before implementation.
- [ ] Keep gold/Modern theme preview and services/categories discussion on hold.

## Deferred - Information Consistency Review

- [ ] Shawn deferred item 3 from the plain-English audit discussion: reconcile
  website, pricing-page, Terms and internal-document wording, including old
  pricing headings and conflicting promises. Keep as a to-do, not current work.
  This is information cleanup, not approval to change prices, subscriptions or
  customer terms. Other proposed audit work has not been newly approved.

## Now - Security Check And Backup Team Discussion

- [x] Recheck live membership containment: browser CRUD denied, trusted server
  CRUD retained, five membership records/fingerprint unchanged.
- [x] Confirm FOUND organization is Free; leaked-password protection is disabled.
  Official documentation requires Pro or higher for that protection.
- [x] Inspect actual backup list using existing CLI login after removing expired
  environment-token override: no listed backups, PITR disabled. Do not treat
  WAL-G enabled as proof of a usable restore point or absence of internal copies.
- [x] Reproduce empty-database migration failure: missing update_updated_at()
  prerequisite (42883). Full restore is not proven; local security fixtures pass.
- [x] Complete bounded direct REST membership log sweep: 79 daily windows from
  August 9 through October 26 06:12 UTC. Returned writes all service-role;
  three anonymous reads all limit=0 probes (one 200, two 401). No browser writes
  returned. This is route-specific evidence, not a historical breach clearance.
- [ ] Historical review residual: SQL/GraphQL/RPC and incomplete DML evidence
  prevent an all-clear; DDL-only logging/no pgAudit cannot establish all past DML.
- [x] Bring backup proposal through visible team discussion. October 26 staged
  approval above supersedes the original strict one-hour target temporarily.
  Daily-only protection still does not meet that target. No managed/custom
  frequent recovery option has been implemented or proven. Retention remains open;
  a few hours of downtime is acceptable, not a measured restore guarantee.
- [ ] Actual isolated restore drill remains unperformed. Establish a complete
  baseline and safe PostgreSQL 17 test environment first; disable emails, payments
  and webhooks and retain the latest access-control fixes before reopening access.
- [ ] Obtain explicit approval for the chosen approach, costs and configuration
  before any plan upgrade, PITR activation or production change. No purchase yet.

## 2026-10-25 - Approved Hiram Duplicate And Security Fix

- [x] Close company_members direct browser access; retain legitimate server-only
  owner/worker flows. Live anonymous denial and unchanged existing rows verified.
- [x] Correct paid Stripe customer's email only; verify one active 39-dollar
  subscription/one successful charge, no subscription or charges on old signup.
- [x] Finish release d4f97106 and retire only unused old Hiram signup; verify one
  current-client record, recoverable retired history, preserved shared login,
  paid site, content and forwarding. READY; data/Auth/content verification passes.
  Live public checks pass; HQ page fixture passes. Live signed-in HQ check blocked
  by unavailable production operator credential; no password change/bypass.
  Shawn subsequently confirmed the visible admin outcome seems fixed.
- [ ] Separate security follow-up: review historical access evidence for the
  former membership exposure. Containment does not establish past exploitation.

## 2026-10-25 - Shared Announcements And Industry Growth

- [x] PRIORITY approved: Hiram-only continuous public Gallery, retaining all public
  photos and removing automatic stock/upload section headings. Homepage announcement
  stays unchanged. No photo/album/database mutations or unrelated client changes.
  Release 7fbf0a99 initially retained thirteen photos; later approved data-only
  cleanup removed eight Gallery fillers. Current count is five; originals and
  independent header placements preserved. See SESSION_HANDOFF.md.
- [ ] BACK BURNER: research existing Jobs/Estimates photo-album creation, naming,
  publication and customer-sharing automation before proposing shared Collections
  controls. Compare owner-managed collections with job/estimate-managed collections;
  preserve their distinct purposes and privacy rules. Shawn deferred implementation
  and any all-site grouping rollout; industry names should guide, not force grouping.

- [x] Shawn approved keeping announcement headline, supporting text and button,
  with Page or Photo destinations shared across industries. Photo opens onsite;
  it must not automatically become an inline poster or background.
- [x] Verify production release and the exact approved Hiram-only correction;
  keep original flyer in Gallery, remove Home-strip repetition, preserve accounts,
  billing, other photos and live theme. See SESSION_HANDOFF.md for current status.
- [ ] Actual phone/browser visual review of the corrected announcement and photo
  viewer. Source/HTTP/DOM checks passed; CUA browser access was unavailable.
  Shawn subsequently confirmed the homepage announcement looks good; do not infer
  that the separate viewer interaction or Gallery visual review is complete.
- [ ] Shawn reviews the black/white/restrained-gold Modern design preview before
  any live theme change. Reuse existing cross-industry controls, not a hard-coded
  Hiram-only template or automatic redesign of other security clients.
- [x] Ongoing team direction: grow Found's reusable industry awareness, appropriate
  imagery, styles and data model as real needs are reviewed. Existing clients keep
  explicit control of photo placements and backgrounds; changes still require the
  visible team discussion and Shawn's approval.
- [ ] Continue the free security-library expansion from the twelve approved photos
  toward eighteen; source/placement review remains required. The twelve already
  available to security owners are not evidence that the expansion is finished.

## 2026-10-24 - Onboarding, Image Safety and Found AI

- [x] Shawn approved clearer industry-aware onboarding, actual logo/photo previews, explicit homepage-photo/photo-free choice, separate gallery selection, appropriate use of collected answers, and a compact final review. Approval recorded; implementation is not complete.
- [x] Shawn approved adding unchanged-original preservation, image-size/suitability warnings and accurate placement/crop previews. Owner keeps control; no silent redraw, deletion or background assignment. AI image assessment remains a separate review.
- [ ] Implement and independently review the approved onboarding and upload safeguards; verify with Barrio Builders first and across other industries, including security. Preserve existing customer data and owner selections.
- [x] Approved shared explicit-background ownership rule deployed and verified:
  no automatic Gallery/other-section borrowing; unassigned sections remain plain.
  This does not complete the pending onboarding previews/selection safeguards.
- [ ] **Found-wide AI audit: verify that Found's AI is genuinely working end to end.** Inventory intended AI features; identify real AI calls, intentional basic fallbacks, missing integrations and errors. Check that onboarding answers reach content generation, industry-specific output is relevant, and failures are visible rather than mistaken for successful AI output. Verify the app and admin paths as applicable, using safe tests without changing existing clients. Bring findings and proposed repairs into a visible team discussion for Shawn's approval. This task records the requested audit, not verified AI health or authorization for a new provider, paid service, autonomous publishing or silent artwork changes.
- [ ] Evaluate AI-assisted flyer/screenshot/text-heavy/blur detection separately after the basic safeguards. Show uncertainty and allow owner override; passing a quality check must not select a background.

## Historical Checklists - Superseded; Revalidate Before Acting

Entries below preserve prior task history. SESSION_HANDOFF.md and the active
sections above take precedence. In particular, do not repeat completed Hiram
logo/email/slug/retirement operations, create replacement Ryan invoices or treat
older deployment/authentication blockers as current without checking live state.

## 2026-10-22 - Hiram Security Cleanup

- [x] October23: approved final shared securitycopy/Contactrepairs and original-pixel logo cleanup completed. Releases7a8eabb/d8fd119 verified Vercel+public pages; mobile320/360/375/390/1280px and MBJnon-guardchecks passed. First signup, billing/access unchanged. Actualdiscussion saved docs/team-meeting-security-2026-10-23.md. Older unchecked approval items below are superseded.

- [x] Security runtime release9ff67a8 deployed via existing Git/Vercel integration; isolated tests/build and independent reviews passed.
- [x] Second signup: eight service groups, reviewed copy/classification and rejected image assignments cleared; live read-back verified. First signup, billing, access, contacts and geography unchanged.
- [x] Live mobile audit of Home/About/Services/Gallery/Contact; saved screenshot evidence.
- [ ] Shawn approval for team follow-up: preserve guard About narratives, neutral location/CTA/Gallery copy, remove unsupported Contact response-time promise, fix long-email wrapping. No further source changes yet.
- [ ] Shawn approval for non-generative original-pixel logo mask/crop. Both AI candidates rejected; original remains.
- Details: docs/hiram-security-template-cleanup-2026-10-22.md. Earlier status entries below are historical.

## 2026-10-09 - CURRENT NOW

### October 20 November Promo - Approved Scope, Not Live

- [x] Independent final source review approved22-file ReleaseA; commit `e10b464` pushed to remote main, excluded billing/security backlog.
- [ ] Production NOT confirmed: public plans still old pricing; newcommit statuses empty across three reads. Restore/diagnose existing Vercel integration and verify public pages before calling live.

- [x] October 21: approved consistency fixes and authoritative eligibility wiring; isolated 426-check suite and production build passed, desktop browser inspected.
- [x] Guard subtype local implementation and 33 mocked checks; 54 existing copy fixture groups pass.
- [ ] Approve/fix three security integration bypasses (onboarding/admin subtype, copySimilarity, stock-photo API); no reply yet to new approval question.
- [ ] Refresh Stripe tool session: Shawn connected Found Co., installed/enabled but account-list now returns Unknown tool. Verify actual live inventory before changes.

- [x] Local November 15 Arizona deadline/price-display patch; independent review; 354 focused checks and TypeScript pass.
- [x] Draft Hiram security copy and document actual photo inspection; no approved hero or publication.
- [ ] Shawn answers targeted consistency repairs, new-subscriber 12-month transition plan and security-guard subtype questions.
- [ ] Restore Stripe authentication and verify actual live promo/Price configuration without calling mutating setup-products audit.
- [ ] Resolve independent findings, perform final isolated build/review, restore deployment access, release scoped changes and verify live marketing/checkout.
- [ ] Confirm Hiram's intended signup and service claims before applying content/photos. See `docs/november-promo-team-status-2026-10-20.md`.

### October 20 Hiram Security Signup - Review Only

- [x] Independent team upload/display and security-industry/imagery reviews; original saved logos inspected without editing.
- [ ] Obtain Shawn's rendered-site screenshot and confirm intended signup/artwork (two matching records).
- [ ] Approve exact customer repair and separate reusable logo/guard-category safeguards before implementation; see `docs/hiram-security-site-team-review-2026-10-20.md`.
- [ ] Confirm actual services/images/contact/location with Hiram; no assumed credentials, armed/24-hour claims, comp or billing changes.

### October 13 Billing Operations Plan - Current Priority

- [x] October 15: Stage-one local financial snapshot/event/refresh implementation; independent reviews, 88 backend/10 route/17 projection checks, existing regressions, 20 fixture screenshots, TypeScript and production build passed.
- [ ] Shawn approves restoring Vercel login/project access (saved token returns 403); do not create listener without signing-secret installation access.
- [ ] Shawn approves team-recommended transactional company/customer ownership guard; implement/review DB rollback/race tests before release. No migration applied yet.
- [ ] Deploy reviewed scoped stage-one changes, then refresh all three via live verified-default path and prove signed delivery/replay; no runtime flags enabled yet.

- [x] Independent engineering/data and product/operations team reviews; fresh complete live all-client verification, all owe $0.
- [x] October 15: Shawn approved staged `docs/billing-operations-team-plan-2026-10-13.md`; begin financial truth/observation, messages and holds stay disabled.
- [x] October 15: complete live ledger verifies MBJ Oct 14 $69 renewal paid at 6:06:53 PM Phoenix; all clients owe $0.
- [ ] Unify current financial projection; separate platform listener/signed delivery; historical-suppressed baselines; preserve Connect and Ryan access.
- [ ] Replace three-customer daily backup with scalable fair scheduling and independent watchdog; validate coverage/load.
- [ ] Billing action queues/ledger, durable receipt/delivery audit, authenticated recovery/return states; gated automation approval.

Historical RC preparation/checklist items below are superseded by verified October 13 paid catch-up and active replacement; do not create another invoice/subscription or reuse expired links.

### October 11 RC Recovery

- [x] Triple-check $78 via invoice/PaymentIntent/captured charge; verify actual default Visa 1444 and October 31 $39/month schedule.
- [ ] Send prepared combined payment receipt and future-autopay confirmation once mail access/live admin browser available; verify logged provider acceptance/delivery, avoid duplicate sends.
- [ ] Team review of stale admin billing and platform event/financial sync, operator alerts and receipt/setup confirmation history; preserve Ryan access override.

- [x] October 13: verify completed replacement Checkout, exactly one active $39/month automatic subscription with payment method and October 31 original anchor; $78 catch-up paid.
- [ ] Reconcile Found billing records against replacement subscription while preserving RC access protection; verify platform listener/signed events separately.

- [x] October 13: verify $78 catch-up paid/zero balance; replace expired uncompleted restart Checkout with same approved October 31 terms.
- [ ] Verify completion of October 13 replacement Checkout, resulting card/$39 subscription/Oct 31 anchor, and Found billing reconciliation without releasing access protection.

- [x] Shawn approved superseding original $39; voided original and finalized verified $78 manual invoice with payment URL, no duplicate collection.
- [x] Delivered catch-up and separately verified restart links to Shawn; no charge/message/access change.
- [ ] Await Ryan's catch-up payment and restart authorization; verify resulting subscription $39/month/Oct 31 anchor and safely reconcile Found. Checkout expires Oct 12 5:45:32 PM Arizona.

- [x] Prepare requested $78 replacement draft with two $39 service-period lines, manual collection, no automatic sending/charge.
- [ ] Approve superseding original $39 invoice, then finalize/retrieve $78 payment link; original must not remain collectable alongside replacement. This replaces earlier recommendation for two separate catch-up invoices.

- [x] Verify Found Co live Stripe account, RC customer/full invoice ledger, canceled subscription and $39 monthly price.
- [x] Prepare/retrieve $0-today restart Checkout with October 31 anchor and no proration; Ryan must authorize himself.
- [ ] Shawn approves catch-up invoice arrangement: existing $39 plus separate Sep 30–Oct 31 $39 recommended; no duplicate debt.
- [ ] Prepare approved catch-up invoice/payment links; no automatic charge or message. Recheck restart session expiry before providing.
- [ ] After Ryan's authorization/payment, verify both catch-up periods paid and resulting subscription anchor/next $39 renewal; preserve protected access.

### October 11 Client Admin Repair

- [x] Obtain Shawn's explicit approval of screenshot-driven team direction.
- [x] Implement wrapping Clients facts, read-only live detail facts, compact empty states, management dropdown and categorized delivery-aware history.
- [x] Verify 12 fact regressions, display/unknown/history regressions, ledger/60 backend checks and 20 fixture screenshots with collision checks.
- [x] Independent release review; preserve Ryan's access and all billing/notice/hold configuration.
- [x] Authenticated local list/all three client detail integration and production build.
- [x] Deployment `a20f7ca` and live authenticated three-client phone smoke verification; complete live ledgers and RC public site/protection confirmed.

### October 10 Safe Backend Rollout

- [x] Verify deployed Clients warnings, Ryan's unchanged legacy access/public site, and exact Stripe destination scope.
- [ ] Owner approval/access: create separate platform/self snapshot billing listener and securely configure production signing secret. Existing connected-account listener stays unchanged.
- [ ] Validate real signed delivery and recovery before observation activation; full notification/hold rollout remains pending.

- [x] Record Shawn's team-plan approval and explicit Ryan site-preservation instruction.
- [x] Apply real-PostgreSQL-tested logging/storage/projection migrations with service-only access.
- [x] Store fresh historical financial baselines with zero queued notices; add RC access protection.
- [x] Fix Clients/list/detail billing warnings without changing RC service fields.
- [x] Verify 60 backend behaviors, build/TypeScript and local mobile/desktop UI.
- [x] Commit/push `190fae3` safety release.
- [ ] Verify deployment, signing/event destinations and recovery-worker configuration before activating observation.
- [ ] Validate actual signed callback delivery, queue recovery, independent monitoring and scalable cadence.
- [ ] Implement/validate approved notice/reminder/hold/restoration lifecycle before enabling automatic actions; Ryan excluded until explicit release.


### Billing Reliability and Late Payments

- [x] Repair exact paid/remaining amounts and live owner billing status.
- [x] Add paginated admin Payments ledger and authorized private JSON export.
- [x] Fix Resend provider-error handling; test displays, accounting, access control, pagination, and incomplete/test-mode behavior.
- [x] Validate local mobile/desktop reporting and production build.
- [x] Commit/push reporting repair (`1fca743`); independent release review found no blockers.
- [x] Confirm production reporting and full live audit: 3 clients, 9 invoices, 5 charges; $246 captured and $39 open.
- [x] Verify RC: canceled September 14 for payment failure; $39 exact arrears, invalid-account card decline, no second invoice or scheduled retry.
- [x] Correct MBJ/Divine stale trial statuses and verify persisted operator audit notes.
- [ ] Apply verified billing activity-type constraint repair after Supabase access is restored; current DB rejects billing audit records.
- [ ] Approve RC recovery ($39 arrears, valid card, new monthly subscription timing); protect courtesy access before changing its legacy access-driving field.
- [ ] Restore required production/database access; validate draft migration and worker concurrency/recovery before enabling automation.
- [ ] Validate immediate alerts, provider delivery, independent missed-run monitoring, and historical-backfill suppression.
- [ ] Confirm SMS/push setup and site hold/recovery policy/route coverage with Shawn and the team before activation.
- [ ] Approve exact client communication and collection action after balances are verified.

## 2026-09-29 - CURRENT NOW

### Promo Extension + Apple App Store Prep

- [x] Extend shared Found intro-rate cutoff through **October 15, 2026**.
- [x] Update shared display label from `September 15` to `October 15`.
- [x] `npm run build` verification for the October 15 cutoff change.
- [ ] Deploy the promo deadline update to production.
- [ ] Shawn QA: Home, Plans, Compare, industry pages, and activation show/use the October 15 intro-rate deadline.
- [ ] Stripe promo-code decision needed before live billing changes: exact code text, discount behavior, plan scope, max redemptions, and whether old promo codes stay active or are disabled.
- [ ] Apple Developer Program prep: choose Individual vs Organization enrollment, confirm Apple ID with two-factor authentication, check whether Found has a D-U-N-S Number if enrolling as an organization, then pay the Apple Developer Program fee.
- [ ] App Store submission prep: privacy policy URL, support URL, app name, icon, screenshots, demo/test login, age rating, privacy answers, and review notes.

## 2026-09-12 - CURRENT NOW

### Dashboard Magic Link Login

- [x] Reproduced a likely product-side bug from code review: magic-link send could report success even if `sendTrackedEmail()` failed.
- [x] Updated `src/app/dashboard/api/send-login/route.ts` to return `503` when the email send fails.
- [x] `npm run build` passed.
- [ ] Deploy the fix.
- [ ] Shawn QA: request a new magic link for `shawnlopez@me.com`.
- [ ] If email does not arrive: check `/admin/emails` / `email_log` for the latest `magic_link_login` row and Resend delivery status.
- [ ] If email arrives but click fails: capture the final error (`link_expired`, `auth_failed`, `no_company`) and inspect `/auth/callback`.

## 2026-09-07 - CURRENT NOW

### Found Social — Week 1 production (handing to Codex for design)

Docs: `docs/social-media-content-brief.md` (voice/design/growth strategy), `docs/social-week-01-plan.md` (21-post slate), `docs/social-post-log.md` (do-not-repost list).

- [x] Scheduler chosen and set up: **Metricool** free plan, FB + IG connected (FB mirrors IG).
- [x] Confirmed pre-built library is spent — `docs/social-post-log.md` built from the live IG grid; Shawn confirmed FB matches.
- [x] Team meeting: growth strategy, 7 design containers, 7 post types, content ratio, 24h metrics — saved to brief + `DECISIONS.md`.
- [x] Week 1 slate drafted (21 posts, 3/day, `docs/social-week-01-plan.md`).
- [x] Shawn answered 4 of 5 Week 1 tactical decisions: video with guidance, paid ads, 3-7 posts/day flexibility, and batch -> redline -> Metricool workflow.
- [ ] Confirm the final open Week 1 decision: Shawn on camera for short 10-15 second clips, or text/screen-recording/montage only for now.
- [ ] Codex: produce Week 1 assets in batches — image/video + FB caption + IG caption (5 hashtags) + Story line; save to `social-assets/facebook/` + `social-assets/instagram/`; strip metadata; verify `{}` + size.
- [ ] Shawn redlines each batch before scheduling.
- [ ] Schedule approved posts into Metricool at the 3 daily windows; log each in `docs/social-post-log.md` posting record.
- [ ] Schedule `Turn interest into action` (only ready asset) into Day 1 midday.
- [ ] Upgrade Metricool to Starter annual when the 20-post/month free cap is hit.
- [ ] After 7 days: review the 7 metrics per post; test `$5-10/day` boosts for the top 2 unless Shawn sets a different ad budget.

### Found Social Media Launch System (superseded by the block above)

- [x] Add a dedicated social media handoff doc for Found content strategy, asset history, captions, hashtags, story text, and scheduling.
- [x] Link the social media brief from `BRIEF.md`.
- [x] Update `SESSION_HANDOFF.md` and `CHANGELOG.md` with the current social media handoff.
- [x] Shawn review: confirm `docs/social-media-content-brief.md` captures the direction accurately.
- [x] Decide whether to post or schedule the latest `Turn interest into action` post → scheduled into Week 1 Day 1 midday.
- [x] Decide scheduling workflow → **Metricool** (see `DECISIONS.md` 2026-09-07).
- [x] Document the chosen tool, price, channels, posting limits, first-week schedule → in the brief + `docs/social-week-01-plan.md`.
- [ ] Continue creating social posts through the team-review workflow before final images/captions are produced.

## 2026-09-01 - CURRENT NOW

### Founding Rate Extension

- [x] Extend shared intro-rate cutoff through **September 15, 2026**.
- [x] Update shared display label from `August 31` to `September 15`.
- [x] Fix activation fallback so Stripe price selection respects the cutoff instead of granting intro pricing to every inactive company forever.
- [x] Verify stale deadline copy/timestamp is gone from `src`.
- [x] `npm run build` passed.
- [ ] Deploy to production.
- [ ] Shawn QA: Home/Plans show September 15 and activation uses intro pricing.

## 2026-08-27 - CURRENT NOW

### Marketing Site Growth — SEO/AEO/GEO + Traffic Report

- [x] Team meeting; Shawn approved: Traffic Report founder-first (tenant-ready), + build cheap SEO wins + write the plan.
- [x] `FOUND_GROWTH_AUDIT.md` — audit + phased plan.
- [x] Phase 1 shipped (`597d5bf`): `channel.ts`, `VisitTracker`, `/api/track`, `site_visits` migration, onboarding signup-channel stamping, `/admin/traffic` (signups/visits by channel + trend + landing/top pages + UTM builder), nav under More > Growth.
- [x] `Product`/`Offer` schema on plan pages (`ae155bb`).
- [ ] **Apply migration `20260827164500` to Supabase `mmctzloztgkbqvofmkou`** — report is empty until then.
- [ ] Shawn QA after deploy + migration: visit foundco.app from phone (not in HQ), confirm a row in `/admin/traffic`.
- [ ] Phase 2: visible FAQ + `FAQPage` schema on `/plans` + home (needs Phil copy review).
- [ ] Phase 3: comparison pages (GoDaddy / web designer / DIY), fill ~14 missing industry pages.
- [ ] Phase 4: per-owner Traffic Report in tenant dashboards.

### Customer Site Favicons on iOS Safari

- [x] Root-caused: generated `favicon.ico` was PNG-in-ICO, which iOS Safari cannot decode (renders the broken "9 squares" glyph). `sizes="any"` on the `.ico` link made Safari prefer it over working PNGs.
- [x] Team meeting held; Shawn approved the direction.
- [x] Real 32-bit BMP `favicon.ico` encoder (dependency-free), transparent favicons, opaque apple-touch/PWA icons.
- [x] Icons + manifest route through the tenant domain with a `?v=` version hash; dropped direct Supabase Storage links; `.ico` demoted to `shortcut icon` only.
- [x] Middleware icon matching = size-map regex; legacy `apple-touch-icon-*` variants no longer 404.
- [x] `npx tsc --noEmit` + `npm run build` pass; deployed (commit `2c3e5fe`); verified live.
- [x] MBJ / Divine Remodel / RC Bicycles regenerated by Shawn (Aug 27 AM) - all three verified serving real BMP favicon.ico + correct apple-touch-icon.
- [x] Bare `/favicon.ico` + `/apple-touch-icon.png` now `no-store` (commit `7214112`) - iOS hits these unversioned paths by convention; they were edge-cacheable and freezing stale into iOS's store.
- [x] Admin bulk-regen endpoint shipped: `POST /api/admin/regenerate-site-icons?key=ADMIN_KEY`.
- [ ] Shawn's own Apple devices still show stale icons (iCloud-synced favicon cache). Servers are correct; real visitors see the right icon. Purge requires clearing Safari data on iPhone + iPad + Mac together, or wait ~days.
- [ ] Optional: run the bulk-regen endpoint for the ~27 remaining practice sites.
- [ ] Future (Jony): render 16-32px favicons from a simplified mark so detailed logos stay legible.

### Admin "View As" Regression (FIXED, commit `bf68ca6`)

- [x] Root cause: worker-role lockdown added `if (!user) redirect("/login")` gates that don't honor the admin-only "View As" session.
- [x] New `resolveDashboardIdentity()`; refactored entitlements, site/schedule/photos actions, leads layout, ~14 API routes.
- [x] `npx tsc --noEmit` + `npm run build` pass; pushed.
- [ ] Shawn QA after deploy: from admin "View As" a client (no separate login), confirm icon upload, estimates, schedule, leads, marketing, contacts all work.

### Documentation Save Process

- [x] Reaffirmed mandatory `BRIEF.md` save process: after every meaningful update, update `SESSION_HANDOFF.md`, `CHANGELOG.md`, `TASKS.md` if priorities changed, and `DECISIONS.md` / `DESIGN_DECISIONS.md` when approved decisions change.
- [ ] Keep this process active on every future change before calling work complete.

### Found HQ Admin Operating System

- [x] Team audit started for Found HQ hierarchy, Today/Growth/Clients/Emails, client detail, true client activity, and admin guidance.
- [x] Today rebuilt around operating signals instead of flat metrics.
- [x] Growth rebuilt with week/month/quarter/year goals, campaign audiences, outreach rules, manual/test automation drafts, and test-send sandbox.
- [x] Clients rows tightened for mobile scanning and full-row click-through.
- [x] Client detail command center added.
- [x] Client Health added for true customer-side usage and outreach timing.
- [x] Emails rebuilt as operations inbox with handled/reopen workflow.
- [x] Client detail activity labels clarified: exact last-activity time, `Tool actions, 90d`, and top-three most-used tool areas.
- [x] Emails screen labels clarified: `Email issues`, `Needs review`, and `Tracked emails`.
- [x] Admin activity and email timestamps forced to Arizona time for Found HQ.
- [x] Admin activity summary fixed to use Arizona calendar days and include time for today/yesterday.
- [x] Found HQ More page cleaned into a grouped `Manage` hub with a clear next admin move.
- [x] Client detail Payment now checks Stripe for real card-on-file status instead of implying `active/trialing` means a card exists.
- [x] Supabase `email_log` handled-state migration applied and verified on Found project `mmctzloztgkbqvofmkou`.
- [x] QA checklist expanded in `docs/admin-hq-qa-checklist.md`.
- [ ] Shawn QA: run the full admin checklist from Found HQ Test Center.
- [ ] Next team list item: continue Found HQ admin audit after Shawn QA, or return to the deeper owner-facing More/Manage registry rebuild.
- [ ] Future: true inbound email/reply handling.
- [ ] Future: Twilio texting and SMS logging.
- [ ] Future: arm automation only after explicit team approval and QA.

### Owner Dashboard More / Manage

- [x] Owner-facing More page now reads as `Manage` and uses plain business-area grouping.
- [x] Settings now exposes `Business Info`, `Plan & Billing`, `Team`, and `Organize Dock`.
- [x] Dock organizer copy now explains Home and More stay pinned while the owner chooses the three middle tabs.
- [x] Shawn QA: owner Manage hub tested on iPhone and approved.

### Owner Plan & Billing

- [x] Team decision locked: Found owns the billing experience; Stripe only powers secure card/invoice tasks.
- [x] Plan & Billing now shows a Found-owned account snapshot with plan, status, card signal, next billing date, and recent invoices.
- [x] Generic Stripe `Manage billing` portal removed from the owner page.
- [x] Stripe portal configuration for owner billing tasks disables subscription cancellation and plan changes.
- [x] Change/cancel path now routes through Found support context instead of a casual Stripe cancellation button.
- [x] Removed visible Stripe wording from the Found billing page after Shawn screenshot QA.
- [x] Removed `Get Paid Faster` payment-processor setup from account billing.
- [x] Removed duplicate active Business `My Plan` card.
- [x] Added Found-branded receipt pages for billing history rows.
- [x] Trial wording now separates `No charge today` from the `First bill` date.
- [x] Card update now opens inside Found using a branded slide-up sheet backed by Stripe SetupIntents.
- [x] Card-update sheet now preloads the secure setup and remains closable while loading on mobile.
- [x] Found receipts now include receipt-only `Print or save PDF` styling.
- [x] Shawn QA: Divine Remodel Plan & Billing confirmed; card update feels responsive and receipt print preview is clean.

### Owner Photos / Jobs Privacy

- [x] Team decision locked: job/project albums are private client galleries by default and only appear on the public website Gallery when the owner explicitly turns them on.
- [x] Supabase migration added/applied: `photo_albums.show_on_website_gallery`.
- [x] Existing job albums set private; regular albums remain public.
- [x] Public `/gallery` filters to website-approved albums.
- [x] Job detail now has a `Private client gallery` / `Shown on website` toggle near Share.
- [ ] Shawn QA: Divine Remodel public Gallery no longer shows the estimate/job album; direct job share link still works; toggle can intentionally feature a project.

## 2026-08-05 - CURRENT NOW

## 2026-08-17 - PWA Home Screen Icon Had No Found Branding

Richard asked Shawn how to add Found to his phone; Shawn noticed the home screen icon was blank - wanted the FOUND wordmark like the nav logo.

- [x] Codex follow-up: team direction changed from full wordmark to a single legible Found `F` because the wordmark is too small at iPhone icon size.
- [x] Updated SVG/favicon source and regenerated 192/512 PNG icons, including cache-busted `found-app-icon-v2-*` files.
- [x] Updated dashboard manifest and Apple icon metadata to use v2 icon paths.
- [ ] Run build, push, and test by deleting/re-adding the home-screen app from Safari. If old icon persists, clear Safari website data for `foundco.app` or restart device because iOS caches icons aggressively.
- [x] Found the cause: `icon-192.png`/`icon-512.png` were blank Found-Black squares (179/205 bytes), never actually branded.
- [x] Regenerated both with the real FOUND wordmark (Inter, weight 300, wide tracking) centered on Found Black, matching `FoundWordmark.tsx`. Updated `icon.svg` to match.
- [x] Pushed (`7e2bddf`). Shawn tested live on a real iPhone - **still not showing the wordmark.**
- [x] Ruled out a service worker cache - none exists anywhere in this app.
- [ ] **Handed off to Codex per Shawn's request.** Not yet checked: whether the new PNGs are actually being served live at `/icons/icon-192.png`/`icon-512.png` post-deploy, vs. Shawn testing against a stale already-added home-screen icon (iOS caches these aggressively per-URL). Confirm the live file first before assuming the image itself is the problem.
- [ ] Future, not this pass: `favicon.svg` (marketing site tab icon) is also a stale placeholder - wrong green, plain "F" instead of the wordmark.

## 2026-08-17 - Domain Screen: Real Typography/Spacing Pass, Built From a Reviewed Mockup

Shawn correctly called out that removing amber color alone didn't fix anything - typography, spacing, and hierarchy were still cramped and dashboard-y. Built an actual visual mockup first (matching Found's real Inter/Black/Green tokens) instead of guessing again in code; Shawn confirmed the direction and said build it.

- [x] Domain name promoted to visual hero (21px/700); status demoted to a quiet pill.
- [x] Real spacing: 22-24px padding/gaps replacing the prior 10-16px cramped stacking.
- [x] DNS records redesigned as legible cards - quiet label, large prominent value, no monospace.
- [x] Registrar links/copy-instructions demoted to quiet text links; one dominant green primary button.
- [x] Check Connection/Remove demoted to small centered text links, not competing full-width buttons.
- [x] `StillStuckPanel` gets an icon, stays neutral-background - green reserved for the actual button.
- [x] Verify `npx tsc --noEmit`, `npm run build` - both passed.
- [ ] Shawn QA: connect a test domain, confirm it reads calmer/more spacious with a clear single primary action.

## 2026-08-17 - Domain Screen: Real Jony-Led Team Round + Full Visual Rewrite

Shawn rejected the previous reorder pass outright - visuals were still the pre-redesign "geeky IT guy" look (amber card for the whole unverified state, monospace DNS table, "still stuck" nested inside the same wrapper as Check/Remove). Asked for an explicit Jony-led team round with everyone's input before any code.

- [x] Jony's diagnosis: amber used as the ambient card color for the entire unverified lifetime, not just real problems; DNS values in `fontFamily: "monospace"` violating the locked one-typeface-Inter decision (`DECISIONS.md` 2026-07-03); one wrapper holding everything together.
- [x] Shawn's mid-round correction: "We'll set it up for you" oversells - Found has no registrar credentials and can only guide live, never connect unilaterally. Fixed to "We'll walk you through it."
- [x] Rebuilt: two fully separate cards (status/DNS/Check-Remove vs. standalone "Still stuck?" panel). Card color now neutral by default, amber only for a genuine misconfigured-after-trying problem, green only verified - applied to card border/bg, header dot/text, and per-hostname status rows.
- [x] DNS records redesigned in Inter (no monospace), value as the prominent line instead of a shouting orange type badge.
- [x] Verify `npx tsc --noEmit`, `npm run build` - both passed.
- [ ] Shawn QA: connect a test domain, confirm the card is calm/neutral while waiting (not amber), DNS records read in normal typography, and the "Still stuck?" card is visibly separate from the status card.

## 2026-08-17 - Domain Screen: Self-Serve First, Wrapping Button Fixed

Shawn tested the redesign live and corrected it directly: DNS records should show first (self-serve), "we'll set it up for you" is the fallback for people who still can't get it done - not the leading action. Also flagged the secondary help button's label wrapping two lines inside the button.

- [x] Removed the hide-by-default `showTechnical` toggle - DNS records/registrar links/copy-instructions/admin probe show directly again, same as pre-redesign.
- [x] `SetupForYouPanel` moved to after the technical section, reframed "Still stuck? We'll set it up for you."
- [x] Fixed the wrapping button - "or have us reach out" is now a short plain-text link ("Have us reach out instead") with its explanation as separate text outside the tappable element.
- [x] Same ordering applied to the misconfigured-retry state.
- [x] Verify `npx tsc --noEmit`, `npm run build` - both passed.
- [ ] Shawn QA: connect a test domain, confirm DNS shows immediately and the help panel/link look clean below it.

## 2026-08-17 - Domain Screen Redesign + Two Live Bugs Fixed

Shawn tested the domain-help feature live (Spa Mambo test account) and reported: "View in Found HQ" 404s, the text message should include the customer's actual name, and the whole domain screen is "a catastrophe... looks like Chinese... needs to be the best user experience." Asked for an immediate Jony+Steve-led team round.

- [x] Bug: "View in Found HQ" 404 - link used `my.foundco.app/admin/...` but Found HQ lives at `admin.foundco.app`. Fixed in `requestDomainHelp()` and found/fixed the identical pre-existing bug in `adminAlerts.ts`'s new-signup alert.
- [x] Bug: SMS/email now includes the customer's real name via `contact_name`, which existed on the `companies` table but was missing from `getCompany()`'s shared select - added it there (now available app-wide), threaded through to the client-side SMS pre-fill.
- [x] Team round held live (Jony leading, Steve/Angela/Craig weighing in) - approved direction: DNS records fully hidden by default, "We'll set this up for you" promoted to the leading action.
- [x] Rebuilt `DomainConnector.tsx`: `SetupForYouPanel` (formerly `NeedHelpBlock`) is now the primary content for any unverified domain; new `showTechnical` toggle ("I'll connect it myself") defaults closed and reveals DNS records/registrar links/copy-instructions/admin probe only on request. Same pattern applied to the misconfigured-retry state. Softened remaining copy that assumed DNS was the default path.
- [x] Verify `npx tsc --noEmit`, `npm run build` - both passed.
- [ ] Shawn QA: connect a test domain, confirm the screen leads with "We'll set this up for you," DNS stays hidden until asked for, SMS/email includes the contact name, and "View in Found HQ" opens correctly.

## 2026-08-17 - Guide-Only "Text Us" Help on Domain Setup

Shawn: DNS instructions look like Chinese to non-technical clients. Wants an easy escape hatch - text or email Found for live help - without exposing his personal email or building more scope than needed. Brought to the team before building.

- [x] Team direction: guide-only help (Shawn walks the client through it live via text/call) - never take a client's registrar password. Reopening the locked no-registrar-credentials decision was explicitly declined for now.
- [x] Skip building real chat-widget infrastructure - one person answering doesn't need it. Native `sms:`/`mailto:` links instead.
- [x] Shawn confirmed: use existing business line 520.222.6308 (not a separate Found number yet), display email `support@foundco.app`.
- [x] Built `NeedHelpBlock` in `DomainConnector.tsx` - "Text us" button (pre-filled sms with domain name) + `support@foundco.app` mailto, shown after the DNS records and again if records still look wrong.
- [x] Verify `npx tsc --noEmit`, `npm run build` - both passed.
- [ ] Shawn QA: open domain setup, confirm the Text Us button opens Messages pre-filled correctly on a real phone.
- [x] Shawn caught that `support@foundco.app` isn't a real inbox yet - replaced the mailto link with an in-app "or have us reach out" button that sends Shawn a Resend notification directly (reuses the existing `sendNewSignupAlert()` pattern from `adminAlerts.ts`). No inbox provisioning needed for this flow anymore.
- [x] Built `requestDomainHelp()` in `site/actions.ts` - rate-limited 3/hour/company, emails Shawn via `sendTrackedEmail` with company/domain/contact info, logs to `/admin/emails` as `emailScope: "found"`.
- [x] Verify `npx tsc --noEmit`, `npm run build` - both passed.
- [ ] Shawn QA: tap "or have us reach out" on a test account's domain screen, confirm the email actually lands and shows up in `/admin/emails`.
- [ ] Held for later today per Shawn: sending the drafted GoDaddy Domain Connect outreach email (`docs/domain-connect/provider-onboarding-package.md`).

## 2026-08-16 - Lead Form Service Dropdown: Plain Intake Options

Shawn: MBJ's public contact/booking form used polished website service-card names such as "efficient installations," "reliable repairs," and "comprehensive maintenance" as dropdown choices. That reads well on a Services page, but it is wrong inside a customer intake form. The form should ask in plain customer language.

Team direction, approved by Shawn:

- [x] Keep polished service copy on the public Services page.
- [x] Decouple the booking/contact dropdown from raw marketing service names.
- [x] For home services, normalize service-card names into plain intake labels:
  - install/replacement/new system -> `Installation`;
  - repair/fix/broken/diagnosis -> `Repair`;
  - maintenance/tune/service plan -> `Maintenance`;
  - estimate/quote/bid -> `Estimate`;
  - inspection -> `Inspection`.
- [x] If services are too thin or generic, e.g. the owner only typed `HVAC`, fall back to industry defaults instead of showing one useless dropdown option.
- [x] Always include `Other`.
- [x] Verify `npm.cmd run build` - passed.
- [x] Shawn QA: MBJ estimate/contact-page clarification completed. Shawn initially checked `/contact`, which correctly does not show the service dropdown. The team re-confirmed the dropdown lives on the estimate/booking flow. Shawn then confirmed the estimate-page path was the right one and moved forward with Richard's notification test.
- [x] Richard notification handoff text prepared for Shawn: “Hey bro, I just tested the estimate form on your new website, and you should have received an email. Double check that you got it. I also sent you, I forwarded an email to you of what the customer sees when they fill out a form on your page.”
- [ ] Future team item: industry-aware onboarding service chips/minimum service guidance so the generated Services page itself does not become one generic "HVAC" or "Contracting" card.
- [ ] Future team item: owner/admin-editable intake dropdown options, separate from public Services page copy.

## 2026-08-16 - Domain Automation Track: Domain Connect First

Shawn: Richard's GoDaddy DNS setup exposed a scale problem. Manual DNS can work for one client, but Found cannot promote nationally if every custom domain turns into support calls.

Team direction, approved by Shawn:

- [x] Keep the already-shipped root + `www` Vercel/manual DNS flow as the safe fallback.
- [x] Do not revive the old GoDaddy Personal Access Token flow as the normal customer path. It works technically, but it asks non-technical owners to create developer credentials.
- [x] Do not ask for or store registrar passwords.
- [x] Treat Domain Connect-style registrar approval as the preferred product direction: owner enters domain, signs into registrar, approves Found adding the DNS records, and Found verifies root + `www`.
- [x] Craig/Marcus: scope a Domain Connect feasibility proof for GoDaddy first:
  - service template should add `A @ 76.76.21.21`;
  - service template should add `CNAME www cname.vercel-dns.com`;
  - flow must still verify both root and `www` after approval;
  - gate behind internal/admin-only UI until verified end to end.
- [x] Added `DOMAIN_CONNECT_FEASIBILITY.md` as the working spec for the proof.
- [x] Added draft Domain Connect template at `docs/domain-connect/foundco.app.website.json`.
- [x] Added GoDaddy proof runbook at `docs/domain-connect/godaddy-proof-runbook.md`.
- [x] Manual GoDaddy fallback proof passed with `supershawn.me`: after adding the two DNS records in GoDaddy, Found registered and verified both root and `www`, then the Visit Site button loaded the site. This proves the DNS values, Vercel registration, and root/`www` verification path. It does **not** prove automatic Domain Connect yet.
- [x] Validate the template with the Domain Connect schema tooling:
  - JSON syntax passed.
  - Official `template.schema` passed with AJV draft-07, strict mode disabled for Domain Connect custom schema keywords.
  - Manual quality checks passed: `syncPubKeyDomain` present, `warnPhishing` absent, only root + `www` website records included, no email records touched.
  - Official Go linter not run locally because Go is not installed in this workspace.
- [x] Use Shawn's disposable GoDaddy domain for the first **Domain Connect detection** proof before attempting automatic DNS edits.
- [x] Marcus/Craig: add an internal-only Domain Connect probe that can tell Found whether the registrar exposes Domain Connect for the entered domain. Template application is still intentionally marked “not proven yet” until a registrar accepts the Found template without manual DNS edits.
- [x] Shawn QA: internal probe ran from admin/view-as mode on `supershawn.me`. Result: **Domain Connect not detected; template unavailable; no provider record found; use manual DNS.** This means GoDaddy/manual fallback remains proven, but automatic Domain Connect is not available for that domain through the current discovery method.
- [x] Official-source requirement check: Domain Connect needs DNS-provider recognition of Found's service template before one-click setup can work. The local JSON template is only the recipe; GoDaddy/a supported provider still has to accept or expose it through the provider/template process.
- [x] Added provider onboarding package and GoDaddy outreach draft at `docs/domain-connect/provider-onboarding-package.md`.
- [x] Added manual-DNS support helper in the domain screen: owners/admins can copy a plain-English instruction block for a domain person without manually explaining DNS.
- [x] Verify `npm run build` - passed after the first build process finished.
- [ ] Angela/Phil: keep registrar guidance plain-English: “For easiest setup, buy/connect with GoDaddy. Namecheap and others still work manually.”
- [ ] Priya: security guardrail - no registrar passwords, no broad DNS credentials, no stored owner registrar API keys unless a later team decision explicitly reopens it.
- [x] Shawn QA after manual proof exists: `supershawn.me` connected and both root + `www` became live after manual GoDaddy DNS setup.
- [ ] Future automation research: Domain Connect cannot be a launch blocker until a registrar/template path is proven. Next team move is provider/template onboarding research, while improving manual DNS UX as the production path.
- [x] Future manual-DNS UX improvement: add a simple “copy instructions for my domain person” option so Shawn/clients can forward root + `www` records without explaining DNS by hand.

## 2026-08-16 - Phone Number Display Formatting on Public Site

Shawn: Contact page phone shows unformatted, thought it was every template. Traced it: Contact is one shared page across templates, so the bug looked universal but was one spot. Checked every public-site raw-phone render and found 3 real occurrences.

- [x] New `formatPhoneDisplay()` helper (`src/lib/formatPhone.ts`) - normalizes 10/11-digit US numbers to `(520) 425-5542` for display only, leaves anything else as typed, stored value/tel: links untouched.
- [x] Wired into Contact page, public quote page, and printable quote page - the only 3 real raw-digit spots on the public site.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [ ] Shawn QA: open any business's `/contact` page, confirm the phone reads formatted. Check a sent estimate's public view + Download PDF/print view too.
- [ ] Not touched, explicitly out of scope: transactional email body text that also mentions a raw phone number - Shawn's ask was scoped to "on site."

## 2026-08-16 - Real Control Over Add-On Visibility (Edit Website, Any Plan)

Shawn noticed MBJ (HVAC) shows a dead "Shop" nav link and asked how nav visibility is controlled and whether it's adjustable anywhere. First pass put the toggle on `/billing` for Business plan only - Shawn corrected that: it's a "show on my site" decision, not a billing one, and asked it also cover Pro/Starter's paid add-ons (with a clear warning that hiding ≠ cancelling).

- [x] Owner-facing toggle: new `SiteFeatureVisibilityPanel`, moved to a new "Features" tile in Edit Website's Site-wide section, via generalized `toggleAddonVisibility()` action - works for any add-on the company has, any plan.
- [x] Fixed `getEffectiveAddons()` to apply `disabled_addons` uniformly (paid add-ons + Pro's free pick, not just Business's bundle) - previously the toggle could never have worked outside Business plan.
- [x] Paid add-ons that get hidden show a persistent "still being billed $X/mo" note with a link to Billing - hiding never cancels the charge, confirmed directly with Shawn rather than guessed.
- [x] Admin-facing counterpart: toggle row in `/admin/clients/[id]` via `setDisabledAddon()` action, parallel to the existing Pro-plan included-addon picker (unchanged from yesterday).
- [x] Smarter default: `defaultDisabledAddonsForIndustry()` helper wired into `createOnboardingSite()` - new Business-plan signups start with industry-irrelevant add-ons already hidden. Creation-time only, not plan-upgrade/webhook-sync - existing-company mutation risk, own caution class.
- [x] Existing accounts, corrected 2026-08-16 (see entry below): all 29 `found_business` companies backfilled with the same industry-relevance default, since none had ever had a real choice recorded here.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [ ] Shawn QA: Edit Website should show a new "Features" tile under Site-wide; hiding Shopping Cart there should remove "Shop" from the live public nav. If a real test account has a paid add-on active, confirm hiding it shows the billing warning and the charge is untouched. Admin toggle in `/admin/clients/[id]` should still work the same way. A fresh non-retail Business-plan signup should start with Shopping Cart already hidden.
- [ ] Not built, explicitly deferred to its own future session per Shawn: self-serve packages/memberships for service businesses (distinct from retail Shop - checkout would need a no-shipping/no-address mode at minimum, real recurring billing for true "memberships").

## 2026-08-16 - Backfilled disabled_addons for Every Existing Business-Plan Company

Shawn asked whether the Shop tile problem was MBJ-specific or systemic. Confirmed live: all 29 `found_business` companies had `disabled_addons: []` (the column had no writer before this session), so every non-retail Business-plan account - real ones included: `cameras`, `Heating and Cooling`, `MBJ Heating and Cooling`, `Hvac`, `Flooring`, `contractor`, `dj`, `restaurant` - had the same dead tile.

- [x] Confirmed the Edit Website Pages-section Shop tile is gated by the same `effectiveAddons` check as the public nav - no separate fix needed, the Features toggle already clears both.
- [x] Ran a one-time backfill (approved by Shawn) applying `defaultDisabledAddonsForIndustry()` to all 29 companies via direct Supabase writes - zero risk of clobbering a real choice since none existed. All 29 succeeded, verified live post-write.
- [x] No application code changed - pure data correction, temp script deleted after running.

## 2026-08-16 - Three CTA Redundancy Bugs Fixed

Follow-up to the Quote-vs-Estimate task below, found while reviewing the same button system live. Shawn traced three separate redundancy bugs with real evidence (a PhotoDrop screenshot of MBJ's live site plus direct questions about Site Editor's picker) and asked for a team round before any fix.

- [x] Bug 1: Site Editor's Main Website Button picker offered 4 options for trade/service industries, but `'quote'` and `'reserve'` both resolve through `SCHEDULING_INTENTS` in `getSiteCTAs()`, so 2 of the 4 were secretly identical. Removed the duplicate `'quote'` entry.
- [x] Bug 2: mobile sticky dock bar duplicated the hero's own secondary button for every non-booking-led industry (confirmed live: "GET A FREE ESTIMATE" shown twice, stacked, on MBJ). Sticky bar now always tracks the hero's `primary` action and always waits until scrolled past the hero (`delayUntilScroll={true}`) instead of branching by industry.
- [x] Bug 3: every layout's Final CTA section hardcoded "Call Us" as its second button regardless of the business's real secondary CTA. New shared `finalCtaSecondary()` helper in `industryCTAs.ts`, wired into all 6 layout files - real secondary CTA first, phone-call fallback only if no secondary exists and the business has a phone.
- [x] Team round (Steve leading, Craig/Priya/Jony/Angela) approved by Shawn: "yes build it all and follow team directions."
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [ ] Shawn QA: MBJ's mobile sticky bar should no longer repeat the hero's secondary button; Site Editor picker should show 3 genuinely distinct options for trade/service industries; a business with a real secondary CTA should show it (not "Call Us") in the bottom Final CTA section.

## 2026-08-16 - Standardize Public CTA Copy to "Estimate"

Shawn asked why the hero says "Quote" while other text says "Estimate," whether it's on every template, and whether the mobile sticky bar's "Our Services" label could be changed by a client.

- [x] Traced precisely: buttons (hero/final-CTA/sticky bar) already share one consistent source (`getSiteCTAs()`) - the mismatch was between that button and a separately AI-generated `cta_headline` with no awareness of the button's real wording.
- [x] Confirmed the sticky bar's "Our Services" is intentional (deliberately the non-primary real action) - not a bug, but there is no owner/admin control to customize it today, a real feature gap.
- [x] Team round: standardize on "Estimate" - matches Found's own internal "Estimates" naming. Fixed across 3 independent copy systems that never cross-checked each other: `industryCTAs.ts` (4 industries' real button label), `industryDefaults.ts` (mixed-language fallback content), `contentGeneration.ts` (quote_me job-family fallback).
- [x] Fixed the root cause: added an explicit rule to the live AI-generation prompt so future AI copy can't independently pick "quote" again.
- [x] MBJ's own `cta_headline` already said "estimate" - now fully consistent automatically, no manual fix needed. RC Bicycles unaffected (different industry, unrelated CTA).
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run test:copy-quality`, `npm run build` - all passed.
- [ ] Shawn QA: reload MBJ's site, confirm hero button/final CTA button/headline all agree now.
- [ ] Not built, flagged as its own future decision: owner-editable sticky-bar secondary label - real feature gap, needs its own team round if Shawn wants it.

## 2026-08-16 - Gallery Auto-Scroll + MBJ About-Page Grammar Fix

Shawn asked for the gallery strip to slowly auto-scroll on all devices, and flagged broken About-page grammar on MBJ, asking whether it meant a template problem.

- [x] Investigated before touching anything: searched every deterministic content-generation path - all clean, none matched the broken text. Spot-checked another real client for comparison, found nothing similar. Conclusion: one-off AI-generation quality slip, not a systemic template bug.
- [x] Corrected MBJ's `about_story` directly in the live database with accurate, grammatical copy; also fixed a lowercase "hvac" issue in `about_text`/`about_preview`.
- [x] Built gallery auto-scroll on the already-proven `.catalog-showcase-track` pattern - new `.gallery-strip-track` keyframe (55s, slower/more ambient), applied to both `ImpactLayout.tsx` and `PortraitLayout.tsx`. Pauses on hover, respects `prefers-reduced-motion`.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [ ] Shawn QA: reload `mbjheatingandcooling.com/about` for the corrected copy, and the homepage on mobile + desktop for the new slow auto-scroll (should pause on hover).

## 2026-08-16 - Squished Gallery Photos on Impact/Portrait Templates

Shawn caught MBJ Heating and Cooling's homepage showing squished gallery photos on desktop/iPad, asked to check every template.

- [x] Traced to a real bug: gallery-strip owner-photo array had no upper cap, only a stock-photo top-up for too-few photos. Strip is built for exactly 4 tiles; an owner with more (Richard has ~16) got every one crushed into one fixed desktop row via `flex-1` with scrolling disabled.
- [x] Checked all 6 templates: `ImpactLayout` and `PortraitLayout` both had the identical copy-pasted bug. `Cinematic`, `Editorial`, `WellnessLuxe`, `WellnessCinematic` already cap correctly - unaffected.
- [x] Fixed: capped owner gallery photos to 4 at the source in both files, matching the other four templates.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [ ] Shawn QA: reload `mbjheatingandcooling.com` on desktop/iPad, confirm 3-4 properly-sized tiles instead of ~16 slivers.
## 2026-08-16 - Custom Domain Flow: Root + WWW Reliability

- [x] Audit finding: current custom-domain flow saved the root domain but only registered/checked one hostname in Vercel, while real customer domains need both `domain.com` and `www.domain.com`.
- [x] Server action now normalizes entered domains and registers both root and `www` with Vercel.
- [x] Status check now checks both hostnames and only reports the domain as live when both are verified and correctly configured.
- [x] Disconnect now removes both root and `www` from Vercel.
- [x] Admin domain UI now shows separate root/www status rows.
- [x] Added a repair path for existing root-only/custom-domain setups: “Fix Found setup” re-registers both hostnames in Found/Vercel without changing registrar DNS.
- [x] Manual DNS instructions now explicitly say both records are required:
  - `A @ 76.76.21.21`
  - `CNAME www cname.vercel-dns.com`
- [x] Registrar guidance now recommends GoDaddy first, then Namecheap; all other registrars remain supported manually with the same DNS values.
- [x] Verify `git diff --check`, `npx tsc --noEmit`, and `npm run build`.
- [ ] Shawn QA: open a real client domain screen, connect/check a custom domain, confirm both root and `www` show separate statuses.
- [ ] Future: research automated registrar connection options. Preferred direction: Domain Connect/Entri-style guided setup if it avoids collecting registrar passwords or broad DNS credentials.
- [ ] Future: create a registrar recommendation page/FAQ: “Buy with GoDaddy or Namecheap for easiest Found support; otherwise use manual DNS.”

## 2026-08-15 - Marketing Visual System: Product Imagery Rollout

- [x] Contractor/home-services first pass: replace labeled proof/mockup block with approved product-style image.
- [x] Remove visible "Example preview" / proof-style labeling from the contractor visual section.
- [x] Remove contractor visual outer card wrapper and convert the approved image to a product-band layout.
- [x] Add hero-style gradient blending to the contractor product image band so it has no hard bottom edge or clipped side glow.
- [x] Add homepage one-phone product visual after the "How it works" section.
- [x] Add restaurant industry product visual using a distinct food/menu/reservation image, not a contractor clone.
- [x] Add real estate industry product visual using a distinct listing/trust/home-search image, not a contractor or restaurant clone.
- [x] Verify `git diff --check`, `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build`.
- [ ] Shawn QA: `/industries/contractors` on iPhone after deploy.
- [ ] Shawn QA: homepage one-phone product visual on iPhone after deploy.
- [ ] Shawn QA: `/industries/restaurants` on iPhone after deploy.
- [ ] Shawn QA: `/industries/real-estate` on iPhone after deploy.
- [ ] Future: create homepage product-image sections so the marketing site is not mostly copy.
- [ ] Future: decide where product visuals belong on `/compare` and `/how-it-works`.
- [ ] Future: create equivalent visuals for spas/wellness, retail, salons, photographers, and cleaning only after each prior visual is approved live.
- [ ] Future: align generated templates with the level shown in marketing visuals so Found is not promising a better design than onboarding can produce.

## 2026-08-14 - Remove Stripe Link From Found's Own Billing Screen

Shawn confirmed the deferral test worked, then asked to remove Stripe's "Link" saved-card option from `/activate` and anywhere else cards get taken for Found's own billing.

- [x] Checked every Stripe payment-method config in the app first: only `activateActions.ts`'s SetupIntent listed Link explicitly. Shop/order/onboarding-setup were already card-only. Estimate payments intentionally keep broader options (Cash App, Klarna) for the customer paying a Found client - separate, already-settled decision, not touched.
- [x] Fixed: SetupIntent now `["card"]` only. Covers both `/activate` and the in-app `ActivateOverlay` drawer since they share the same SetupIntent.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [x] Shawn re-tested after deploy - Link was still showing. Confirmed the real cause: "cameras" had a `pending_setup_intent_secret` cached from before tonight, and the code's reuse logic never checked whether a cached intent's payment methods still matched - it kept serving the old Link-enabled one regardless of the new code.
- [x] Fixed self-healingly: added a `matchesPaymentMethods` check to the reuse condition - any mismatched cached intent now gets discarded and replaced automatically, for every company, not just a one-time patch.
- [x] Re-verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [x] Shawn re-tested again - Link was still there. Ran a real diagnostic (temporary builds surfacing live Stripe data to the browser console) instead of guessing a third time.
- [x] Confirmed with real proof: the live SetupIntent genuinely has `payment_method_types: ["card"]` only - the code fix is correct. Link is a Stripe account-level Dashboard setting, not something application code controls - outside the codebase entirely.
- [x] Removed all temporary diagnostic code, confirmed via `git diff` against the last real commit that nothing was left behind.
- [x] Re-verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [ ] **Shawn action needed, not something Claude can do:** check Stripe Dashboard -> Settings -> Payment methods -> Link directly. Alternative if he'd rather stay in code: build a named Stripe "Payment Method Configuration" via API that explicitly excludes Link - not yet attempted, pending his direction.

## BACKLOG - Found HQ Admin Needs a Real Design Pass (Shawn's note, 2026-08-14)

Shawn's live reaction to the new client detail page, but scoped by him as bigger than that one page: "this whole back end administration side looks like shit... doesn't feel like Found... the whole structure sucks." Specific complaints to carry into that pass:
- Slow: clicking into a client took 5-7 seconds to switch pages. Not yet root-caused - possible first-hit cold start on a brand-new route right after deploy, but not confirmed, worth checking with a second click before assuming that's the whole story.
- The billing section specifically reads as raw stacked text/forms - "like some geeky guy opened a spreadsheet" - not any deliberate visual hierarchy.
- General ask: the admin side is Shawn's own daily tool and should feel as considered as anything Found ships to a client, not an afterthought bolted onto Found HQ's existing look.
Explicitly deferred - Shawn's own words: "put it on notes." Not scoped or built this session; needs its own real team round (Jony leading) when picked up.

## 2026-08-14 - Real Client Profile Page

Shawn tried to test the deferred-billing fix via Clients and found no way back to billing controls, no contact name, no visible address. Asked for planning-mode/team-meeting first, then approved building a real per-client page.

- [x] Confirmed the root cause before proposing anything: `/admin/new-client`'s billing panel only ever shows once, right after creating a site - no persistent way back for an existing client.
- [x] Confirmed business email/phone already existed (just unlabeled/easy to miss) and business address already existed as real columns, just never surfaced - only a contact-name field was genuinely missing.
- [x] Migration (`20260814150000_company_contact_name.sql`, applied live): `companies.contact_name`.
- [x] Added "And your name?" step to public onboarding, right after phone/email, clearly marked internal-only.
- [x] Added the same field to the admin manual-onboarding form.
- [x] New `/admin/clients/[id]` real client profile page: contact name (editable), business email/phone/address, relationship status, billing controls (Activate now/Defer billing/Permanent) permanently reachable instead of one-time-only.
- [x] Fixed `deferClientBilling()`/`setPermanentComp()` to redirect back to wherever submitted from instead of always bouncing to `/admin/new-client`.
- [x] `ClientsWorkspace.tsx`: business name links into the new page; old inline "Manage relationship" expander removed.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - new route confirmed in output.
- [x] Shawn tested live: contact name saved correctly. Found a real gap - no way to enter an address at all. Confirmed via code: neither onboarding path has ever collected a street address; it was only ever editable from the owner's own dashboard. Fixed: added a real address/city/state/zip edit form to the same panel (`updateClientAddress`).
- [x] Re-verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` after the address fix - all passed.
- [x] Shawn ran a full real deferral test before agreeing to push - nothing saved. Confirmed directly against the database (not guessed): `billing_cycle_day`/`deferred_payment_amount`/`trial_ends_at` untouched, zero new email_log rows.
- [x] Root cause found: two overlapping free-text fields ("Reason" required, "Payment note" optional) - leaving one blank silently blocked the whole form via native browser validation, no visible error. Fixed by merging into one required "Notes" field on both forms.
- [x] Confirmed the duplicate "Aug 13" history entries Shawn also flagged are unrelated - pre-existing data from before tonight's build, not caused by it.
- [x] Built the manual resend Shawn asked for: `resendCardLinkEmail()` + a button on the client detail page, usable anytime a company isn't active yet.
- [x] Re-verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed.
- [ ] Still needs live testing: re-run the exact same deferral test on "cameras" now that the field bug is fixed, confirm it actually saves and the email arrives; also still owed: address save, the deferred-billing return-to-page fix, and the new onboarding "And your name?" step.

## 2026-08-14 - Intro Rate Extended + Deferred-Billing Money-Safety Fix

Shawn asked to push the intro-rate cutoff to end of month, then live-tested the deferred-billing admin tool as a dry run for onboarding Richard and flagged the activate page looked like a live charge. Tracing it found a real bug, not just a UX issue.

- [x] Fixed the intro-rate cutoff to Aug 31, and found/fixed 9 hardcoded "August 15" copy instances that weren't using the shared label constant - same bug class that let the July cutoff silently expire before.
- [x] **Real finding:** the deferred-billing flow's "nothing charged today" promise was unenforced - `confirmActivation()` created an immediately-invoiced Stripe subscription with zero awareness of `trial_ends_at`. A real deferred client entering their card today would have been charged today.
- [x] Team round (Priya leading): fix is to pass Stripe `trial_end` for deferred companies - same mechanism also delivers the separately-requested "bill on a specific day of the month" capability, since Stripe anchors future renewals to the first invoice date.
- [x] Migration (`20260814140000_deferred_billing_day_and_cash_record.sql`, applied live): `companies` gains `billing_cycle_day`, `deferred_payment_amount`, `deferred_payment_method`, `deferred_payment_note`.
- [x] `confirmActivation()` now passes `trial_end`/`proration_behavior: "none"` to Stripe when deferred, stores Stripe's real `subscription.status` instead of hardcoded `"active"`, and fixed a stale-activation guard that only checked `"active"` not `"trialing"`.
- [x] `deferClientBilling()` accepts an optional billing day (1-28) and structured cash/check payment fields; admin form updated to match.
- [x] `/activate` page shows deferred-aware copy ("Nothing charged today. Billing starts {date}...", "Save my card" button) instead of looking like a live charge screen.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - all passed. Hand-verified the day-of-month date math against 4 scenarios.
- [ ] **Not yet tested with a real live card** - needs a real test-card run through a deferred test company before Richard's real onboarding, confirming Stripe shows `trialing`/correct `trial_end` rather than an immediate invoice.

## 2026-08-14 - Email Scope Split (Found vs. Client) + Delivery/Bounce Tracking

Shawn asked whether the empty email-history state was real and whether new sends are certain to work - both verified live (only 2 pre-fix rows existed; a real test lead submitted through `cameras.foundco.app` proved new sends store full content). He then asked to also track Found's own email as a real high-end system - bounce visibility, inbound mail, Found-vs-client separation - and asked for a team review first. Team split it into three pieces by size and Shawn approved building the first two now.

- [x] Verified live (not just code-reviewed) that new sends persist content: submitted a real test lead through the "cameras" test site's public contact form, confirmed both resulting emails in `email_log` have full `html`/`text_body`.
- [x] Team round (Steve leading): Found-vs-client split and outbound bounce/delivery tracking are both additive, no new vendor - do together now. Real inbound email needs a vendor/DNS decision - its own future initiative, not bundled in.
- [x] New migration (`20260814130000_email_scope_and_delivery_status.sql`, applied live, confirmed via direct query): `email_log` gains `email_scope` (client/found), `resend_email_id`, `delivery_status`, `delivery_status_at`.
- [x] `sendTrackedEmail()` now accepts `emailScope` (defaults to `"client"`) and captures Resend's own message id for later webhook matching.
- [x] Marked the one existing genuinely-Found-internal send (`adminAlerts.ts`'s new-signup alert to Shawn) as `emailScope: "found"`. Every other existing send point is a tenant's own business activity (leads, bookings, orders, receipts, account access, team invites) and stays `"client"`.
- [x] New `/api/resend/webhook` route: verifies Resend's Svix-signed delivery webhook, updates `delivery_status` on the matching email when Resend reports sent/delivered/delayed/bounced/complained.
- [x] `EmailsWorkspace.tsx` gets an All senders/Client emails/Found emails filter row plus a delivery-status badge per row.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, `npm run build` - the new webhook route confirmed present in the build output.
- [x] Pushed (`11455af`) and confirmed on `origin/main`.
- [x] Corrected an earlier wrong assumption: Resend does have a real webhooks API. Shawn generated a "Full access" API key and shared it; used it to create the webhook via API (`POST api.resend.com/webhooks`) instead of the dashboard.
- [x] Set `RESEND_WEBHOOK_SECRET` in Vercel (production + preview) via API, triggered a fresh production redeploy so it actually took effect, deleted every temp file that touched the raw key/secret afterward.
- [x] **Verified live end to end**, not just deployed: submitted a real test lead through `cameras.foundco.app`, confirmed both resulting `email_log` rows show `delivery_status: "delivered"` with a real timestamp and populated `resend_email_id` - the full send -> Resend -> webhook -> database-update loop actually works in production.
- [ ] Shawn QA when convenient: open `/admin/emails`, confirm the sender filter and delivery badges look right.
- [ ] Deferred, explicitly its own future initiative per the team round: real inbound email (receiving mail into Found's own system) - needs a vendor/DNS decision (MX records) Craig should scope before anything touches DNS.

## 2026-08-14 - Rebuild Emails Page to Match Clients' Proven Pattern

Shawn tested the nav/detail-view fix live and reacted strongly negative - invisible search bar, felt unformatted and non-intuitive even to him as a tech-comfortable user. Asked Steve and Jony to co-lead a real review, not a two-bug patch.

- [x] Root-caused before the team round: the Emails page never reused Found HQ's own established patterns. Clients already has a proper `.hq-input` + responsive `.hq-business-toolbar` and instant client-side filtering via a small client component; Emails was hand-built with a bare unstyled `<input>` and full-page-reload search instead - that mismatch, not a design flaw, is why it felt inconsistent and unintuitive.
- [x] Team round (Steve + Jony co-leading) recommended rebuilding to match the Clients pattern exactly rather than redesigning from scratch. Shawn approved.
- [x] New `EmailsWorkspace.tsx` client component modeled directly on `ClientsWorkspace.tsx` - real `.hq-input` search, `.hq-filter-row` toggle pills (All/Failed/Flagged), instant client-side filtering, "Preview templates" moved to a footnote link matching Clients' own footnote pattern.
- [x] Simplified `/admin/emails/page.tsx` to a plain server component that fetches/joins data and hands it to the client component.
- [x] Fixed the detail page's empty-state contrast bug - the "no stored copy" message was using dark-background text styling on a light background, nearly invisible.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build`.
- [ ] Shawn QA: confirm the search box is visible and filters instantly, the Failed/Flagged pills behave like Clients' filter tabs, and the page finally feels consistent with the rest of Found HQ.
- [ ] Still unverified: whether real email content (html) renders correctly for anything sent after the html-persisting deploy - the two test emails Shawn checked pre-dated that fix, so this hasn't been proven live yet.

## 2026-08-14 - Nav Fix, Click-Through Email Detail, Lead Flagging

Shawn tested the shipped email log live: bottom nav wrapped to two rows, search/filter row visually broken on phone. Explicitly clarified this page is for him only, not customers - keep the 5-tab nav, don't demote back to More. Team round (Jony leading design, Steve deciding Craig owns engineering) presented and approved before building.

- [x] Verified (not guessed) whether "Bianca" was spam: real lead message was just the phone number restated, sender domain `toptalentvas.com` is the same VA/staffing-outreach category as two domains already blocklisted (`vettedvas.com`, `vas4hire.com`) - just not this one. Computed the actual score against `spamGuard.ts`'s real rules: only scored 2 (mostly-a-phone-number), well under the threshold of 5, because the domain list is exact-match only. Real gap, not a scoring bug - add to the spam-filter to-do list.
- [x] Root-caused the nav wrap: `admin.css`'s mobile bottom-nav grid was hardcoded to exactly 4 columns regardless of item count - fixed to 5, tabs render in one row again, no redesign needed.
- [x] New migration (`20260814100000_email_log_detail_and_lead_flag.sql`, applied live, confirmed with a direct query): `email_log` gains `html`/`text_body`/`lead_id`; `leads` gains `flagged`/`flag_note`.
- [x] `sendTrackedEmail()` now stores the actual sent html/text and an optional `leadId`, threaded through every call site where a lead naturally exists (leads, reply, bookings, lead-followup cron, online orders, shopping cart - 14 sends total). Left un-threaded where there's no lead concept (team invites, magic links, admin alerts, Stripe estimate emails) - scoped to the real need, not padded everywhere.
- [x] Built `/admin/emails/[id]`: click any email to see its actual rendered content (same iframe pattern as the existing template previewer) plus the linked lead and a flag/clear-flag form.
- [x] Built `setLeadFlag()`: flag lives on the `leads` row, not the email (Priya/Steve's call - a lead can be spam with no email ever sent).
- [x] `/admin/emails` list: rows are real links now, flagged badge per row, added "Flagged only" filter next to "Failed only", search/filter controls wrap cleanly on phone instead of overlapping.
- [x] Caught and fixed a real routing conflict during build: `/admin/emails/[companyId]` (old template previewer) collided with the new `/admin/emails/[id]` (both single dynamic segments, same level). Moved the previewer to `/admin/emails/templates/[companyId]`.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build` - confirmed all four `/admin/emails*` routes in the actual build output after the routing fix.
- [ ] Shawn QA: confirm the nav shows all 5 tabs in one row on a real phone; click into the Bianca email and confirm the content renders and the flag button works; confirm search/filter controls no longer overlap.
- [ ] Follow-up, not yet built: broaden the spam filter to catch the `*vas.com`/VA-outsourcing domain pattern (found via the Bianca investigation, not yet fixed).

## 2026-08-14 - Real Email System: Log Table, Shared Sender, Searchable Admin Page

Shawn clarified last round's "Emails sent" list wasn't what he meant - wanted a real system: see every email Found has sent, someday received mail too, plus manual send for office/marketing use. Team round (Steve leading, full team input) recommended and Shawn approved: sent-visibility across everything first (no new infra beyond one table), manual send and received mail as separate later decisions, migrate all 13 existing send points in one pass rather than half now/half later.

- [x] Verified before building: `/admin/emails` was template-preview only, never a history; grepped and found 13 files sending real email via Resend, none logging anywhere except the two built last round.
- [x] New `email_log` table (migration `20260814000000_create_email_log.sql`) - applied live via the Supabase Management API, confirmed with a direct read-only query before trusting it (not just the migration file).
- [x] New `src/lib/emailLog.ts` - `sendTrackedEmail()` is the one function everything now calls: sends via Resend and logs success/failure to `email_log` in the same call, never throws.
- [x] Rewired all 13 existing send points (leads, reservations, reply-to-lead, bookings, lead-followup cron, online orders, shopping cart, Stripe webhook estimate/order payments, team invites, magic-link login, abandoned-onboarding save, site-live/activation-reminder emails, admin new-signup alert) plus the two from last round - confirmed via grep that zero direct Resend usage remains anywhere outside `emailLog.ts`.
- [x] Rebuilt `/admin/emails` as the real searchable log (search + failed-only filter, most recent 300); moved the old template browser to `/admin/emails/templates`.
- [x] Promoted Emails to a real top-level nav item (Today/Growth/Clients/Emails/More) instead of buried in More, per the team's read that it deserves the same weight as Clients/Growth.
- [x] Clients page's "Emails sent" list now reads from `email_log` instead of last round's `client_activities` version.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build`.
- [ ] Shawn QA: trigger a real lead/booking/order/estimate email and confirm it shows up correctly in `/admin/emails`; check the new Emails nav tab and the "failed only" filter; confirm template previews still work at `/admin/emails/templates`.
- [ ] Explicitly deferred to later, per the team's phased plan: manual send composer (office one-off + marketing), and received/inbound mail (real new infrastructure - no MX/inbound parsing exists in Found at all today).

## 2026-08-13 - Admin New-Client Tool + Deferred Billing

Real scenario: migrating Shawn's friend Richard (mbjheatingandcooling.com) onto Found. Richard already paid this cycle via Zelle outside Stripe, isn't ready to enter a card today, needs one on file by next cycle. Multiple team rounds, each approved by Shawn before building:

- [x] Policy decided: term menu fixed at 30/60/90 days; if no card by the deadline, the public site pauses (dashboard stays reachable); a typed reason is required per deferral; admin-only (Shawn is the only one running Found today).
- [x] Architecture question resolved: neither existing tool covered this (public onboarding demands a card immediately; admin's lead-to-client tool only makes a bare stub, no real site) - the fix is a plain admin form that calls the same `createOnboardingSite()` engine the public flow uses.
- [x] Verified (live read-only query, not just the TS type file) that `trial_ends_at` is a real, already-existing column on `companies`, unused until now. Also verified the existing `PreviewBanner` "Site paused" state was cosmetic only - the real site still rendered underneath it. Both confirmed before building on top of them.
- [x] Built `/admin/new-client`: plain intake form (same required fields as public onboarding), creates a real site via `createOnboardingSite()`, then either links to the existing `/activate?slug=...` card-collection flow or sets deferred terms (30/60/90 days + reason) via a new `deferClientBilling()` action.
- [x] Built real pause enforcement in `[slug]/layout.tsx`: once `trial_ends_at` passes with no active/trialing subscription, the public site shows a "temporarily unavailable" placeholder instead of real content. Dashboard and reactivation are untouched.
- [x] Added a "Card due {date}" / "Paused - no card" badge to the existing Clients list issues, so deferred clients are visible without having to remember who's on the clock.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build`.
- [ ] Shawn QA: build Richard's real site through `/admin/new-client`, defer billing 30 days with a reason, confirm the Clients list shows "Card due" correctly, confirm `/activate?slug=...` still works for adding the card whenever Richard's ready.
- [ ] Not yet tested: what the public site actually looks like once a deadline passes with no card (the pause path itself) - no live account has hit that date yet.
- [x] Follow-up: Shawn asked for an automated email option alongside manual (both always available, not either/or) - client gets an email with a "View my site" link and an "Add my card" link, billing starts on the due date, nothing charged today (Shawn specified this content directly). Built: `deferClientBilling()` sends this via Resend to the company's own email when the new "also email them now" checkbox is checked; failure doesn't block the deferral, manual link stays available either way; confirmation screen shows whether the email actually sent.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build` after the email addition.
- [ ] Shawn QA: defer a real test account with "email them now" checked, confirm the email actually arrives and both links in it work.
- [x] Shawn caught a real bug testing a real test site ("cameras"): even with a 30-day deferral set, the public site still showed the "Activate my site / add payment" banner. Traced and team-reviewed (Craig/Marcus/Priya/Jony/Angela/Steve) before fixing:
  - [x] Root cause: `PreviewBanner`'s day-count logic only special-cases the final 9 days and the post-deadline paused state - anything further out falls through to the same copy used for a never-arranged site, and the banner was never gated to the owner, so real customers of a deferred client would see it too.
  - [x] Shawn's call: suppress the banner entirely whenever a deferral or permanent arrangement exists, not just rewrite the copy - fixed with a one-line condition change (`trial_ends_at` is only ever set by this admin tool, so it's a safe signal).
  - [x] Also approved building "Permanent" (free forever) as a third billing choice, reusing the existing `is_comp`/`comp_reason` mechanism per the prior round's tech review - built `setPermanentComp()`, its own email copy, and a third panel on the billing page.
  - [x] Added email history: emails sent through this tool now log with `activity_type: "email"` (previously mixed into the general note) and show as an "Emails sent" list on each client's row in Clients. Scoped honestly - only this tool's emails log this way today, other existing email sends elsewhere in the app don't yet.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build` after all three fixes.
- [ ] Shawn QA: re-check the "cameras" test site (or any deferred account) - banner should no longer show; set a permanent-comp test account and confirm no billing chrome ever appears; check the Clients page shows "Emails sent" for an account that got the automated email.

## 2026-08-11 - FOUND Systems: Analytics/SEO/AEO/GEO Tracking Stack (Started)

Shawn's question: besides PostHog, what's free or near-free to track everything going in/out of Found and help the team grow (SEO, AEO, GEO)? Named this initiative "FOUND Systems" per Shawn - a durable, ongoing checklist (also saved to memory so "remind me of FOUND Systems" works in any future conversation, not just this one).

### Team round + decision
- Priya: keep PostHog (event-level behavior), add **Microsoft Clarity** alongside it - 100% free, no traffic cap, session recordings + heatmaps show *why* not just *what*.
- Phil: **Google Search Console** and **Bing Webmaster Tools** are non-negotiable and free - the only places that show real indexing/ranking data; Bing matters because its index feeds Copilot and part of what ChatGPT browses.
- Craig: no mature *free* AEO/GEO tracking tool exists yet (Profound/Otterly/Peec are paid and still new) - don't spend money there yet.
- Steve: the actual AEO/GEO lever isn't a tracking tool, it's structured data/schema markup - and for Found specifically this is a product opportunity, not just a marketing chore: auto-generating clean schema (LocalBusiness/Service/FAQ) for every tenant site Found hosts is real AEO advantage for every client, not just Found Co.'s own site.

### Step-by-step setup checklist
- [x] Google Search Console - verified `foundco.app`, submitted `https://foundco.app/sitemap.xml`, Google discovered 30 pages on first read.
- [x] Bing Webmaster Tools - imported/verified `foundco.app` from Google Search Console and submitted `https://foundco.app/sitemap.xml` (processing, normal up-to-48h delay).
- [x] Microsoft Clarity - created Found Co project (`y0u9dw7ln4`) and wired tracking into the root Found marketing site only, behind the same root-site gate as Vercel Analytics/PostHog.
- [x] Microsoft Clarity QA - Shawn confirmed live sessions from iPad Pro and phone: Clarity showed 2 live users, Mobile Safari sessions, tablet/mobile device details, and live recording movement.
- [x] PostHog Personal API Key (read scope) - generated and added in Vercel with `POSTHOG_PROJECT_ID=535458` and `POSTHOG_HOST=https://us.posthog.com`.
- [x] Found HQ Health now reads PostHog pageviews/unique visitors for 7d/30d when env vars are present.
- [x] PostHog Health QA - Shawn confirmed live on iPhone: Found HQ > More > Health shows 13 visitors / 245 pageviews for 7d and 24 visitors / 292 pageviews for 30d instead of the old blocked message.
- [x] Health founder-clarity pass - kept "funnel" language but explained it in-place as the path from stranger to paying customer; changed Marketing to Marketing funnel; added "Next money step"; softened Sentry from raw scary error wall to System issues with context and badges.
- [x] Full funnel instrumentation - added clean PostHog events for `onboarding_started`, `plan_selected`, `onboarding_completed`, `checkout_started`, and server-side `activation_completed`; Found HQ Health now shows Started / Site built / Checkout / Activated plus Business plan picks.
- [x] Funnel QA issue found - Shawn's live iPhone test showed Started and Business plan pick, but Site built stayed 0 after the preview/reveal screen. Root cause: `onboarding_completed` was still client-side and could be dropped during the heavy mobile completion transition.
- [x] Funnel reliability fix - moved `onboarding_completed` to server-side capture inside `createOnboardingSite()` and reduced Health's PostHog cache from 5 minutes to 60 seconds.
- [x] Funnel re-QA - Shawn ran a fresh practice signup and reached `dj.foundco.app`; Health now shows `2 Started` and `1 Site built`, proving the server-side Site built event is working.
- [x] Activation QA issue found/fixed - Shawn saw `Activate as comp (Found team)` on the public activation plan screen because his admin browser session leaked an internal control into the customer path. Removed the comp button, removed onboarding admin-session plumbing, and removed the unused comp server action.
- [x] Onboarding recovery issue found/fixed - returning to Found and entering an already-built business name only showed "web address taken" instead of offering a safe resume path. Added a slug + email verified "Already built this site? Continue my site" recovery path from the taken-address sheet.
- [x] Verified `2 Site built` was not a duplicate DJ event - live DB shows two recent built test sites today: `dj` and `flooring`.
- [x] Activation plan-repeat issue found/fixed - if a plan is already known from onboarding/pricing entry, the final activation overlay now skips the second plan selector and goes straight to Stripe/payment setup. General entry paths with no known plan still show plan choice before questions.
- [x] Activation funnel reliability issue found/fixed - Shawn paid/activated `dj.foundco.app`; Supabase showed `subscription_status = active`, plan `found_business`, and Stripe customer present, but PostHog `Activated` stayed 0. Added Stripe-webhook-side `activation_completed` capture with transition guarding so future activations are recorded from Stripe/server truth without double-counting the browser return route. Manually backfilled the missed DJ activation event once.
- [x] Funnel checkout/activation QA - Shawn confirmed Health now shows `8 Started / 2 Site built / 2 Checkout / 1 Activated` after the DJ paid activation and manual verified backfill. Checkout and Activated are now reading correctly.
- [ ] Content uniqueness + typography QA pass before schema - Shawn flagged same/similar generated wording across tenant sites and typography issues such as one-word line orphans and tight/overlapping display-font line-height (example: HVAC Impact-style hero text). Team decision: pause schema until Found can generate/index sites that are meaningfully unique and visually balanced at scale. Full handoff plan: `FOUND_SYSTEMS_CONTENT_UNIQUENESS_PLAN.md`.
  - [x] Add first-pass content uniqueness guardrails: compare generated hero/about/service copy against existing tenant copy and deterministically rewrite when similarity is too high. Wired into onboarding site creation and admin copy regeneration; no schema changes required.
  - [x] Strengthen onboarding inputs: added one lightweight focus screen that asks what jobs/customers the owner wants more of, what service-area detail matters, and what proof point is safe to use. The focus screen now includes quick-select chips to help owners think before typing. These answers feed the AI prompt, fallback copy, copy uniqueness guard context, and abandoned-lead partial answers without adding a database migration.
  - [x] Focus-chip mobile QA fix: removed autofocus from the custom text field so iPhone/Safari lands at the top of the focus step and shows the chips first.
  - [x] Add first-pass industry/sub-industry fallback variety so non-AI or failed-AI home-service sites do not reuse the same phrases across nearby trades. Built specialty fallback copy for HVAC, remodeling, plumbing, electrical, roofing, painting, flooring, and handyman/home repair; added copy-quality fixtures for HVAC/remodeling so the generic `quote_me` wording cannot silently return there.
  - [x] Add automated typography safeguards for hero/display text: shared public hero/display classes now prevent line overlap, improve mobile wrapping, and tune line-height/letter-spacing across tenant homepage layouts and major public subpage hero headings. Added `test:public-hero-typography` regression check.
  - [x] Add owner/test-only full-page preview access before payment: onboarding reveal now shows `Open full preview` under `Activate my site` only for test/comp accounts, using `?preview=true`, so Shawn can QA real generated sites without paying and without exposing the QA escape hatch to real clients.
  - [x] Add sample-site QA set before release: Shawn checked the current test sites plus Ryan/RC Bicycles and confirmed the generated copy/typography looked good enough to continue. Typography updates apply automatically after deploy; copy guard requires targeted copy regeneration/dry-run for existing saved sites before overwriting live copy.
  - [ ] Later controlled existing-site copy refresh: do not bulk-regenerate current test sites or Ryan/RC Bicycles now. When ready, run a dry-run comparison first, review the proposed copy changes, then selectively apply only approved updates so hand-edited/live client content is not overwritten blindly.
- [x] Tenant schema markup baseline: centralized public-site JSON-LD generation with LocalBusiness, WebSite, Service, and FAQPage graph nodes; respects phone/email/address visibility flags; added `test:public-site-schema`.
- [ ] Later schema enhancement pass: check whether more schema will help Found and business owners before adding it. Only add richer industry-specific schema when the data is real and visible on the page (examples: Restaurant menu, product catalog, booking/service-specific markup, opening hours, real reviews/ratings).
- [x] Industry-page pricing/proof pass: Shawn caught that industry pages anchored prospects on Starter/$29 twice and lacked enough proof visuals. Shared industry page now leads with Pro/Business, defaults selection to Found Pro, adds an industry-specific proof/customer-path section, gives visitors a Pro-first Apple-style swipe carousel for Starter/Pro/Business, and keeps Starter secondary as the website-only fallback.
- [x] Industry-page pricing clarity correction: removed the hero mini pricing teaser, stopped describing Starter as website-only, reframed Starter/Pro/Business around Found's camera/gallery/lead system, included Pro add-on value, and Business team/full-system value. Plan carousel now orders Starter -> Pro -> Business and starts centered on Pro.
- [x] Root mobile viewport correction: added explicit `width=device-width` and `initialScale=1` to the root layout after live iPhone screenshots showed Found industry pages rendering as if Safari had a wider desktop/tablet canvas.
- [x] Industry iPhone overflow correction: replaced the native horizontal-scroll/snap pricing carousel with a controlled one-card selector because the old implementation widened the body on real iPhone Safari. Added `test:industry-mobile-layout` to block the risky classes (`100vw`, `w-max`, `overflow-x-auto`, snap scrolling, negative margins) from returning inside the industry plan selector.
- [x] Industry pricing presentation cleanup: after Shawn's real iPhone QA, removed the early hero CTA, removed extra pricing controls/side arrows/pill buttons, removed the card-inside-card pricing wrapper, and made the launch path section larger and more adult.
- [x] Industry pricing peek refinement: center plan card is narrower and adjacent cards peek left/right inside a clipped, controlled stage. This keeps the Apple-style visual hint without reintroducing the old native-scroll body overflow bug.
- [x] Industry pricing peek positioning fix: changed the card placement from compounded translate math to explicit left/center/right positions so the Pro card stays centered and is not clipped.
- [x] Industry pricing peek layering fix: side cards are opaque visual peeks with no readable text, and the selected card is solid/opaque so iPhone users do not see stacked transparent pricing copy.
- [x] Replace fake pricing peeks with an Apple-style real card track: Starter -> Pro -> Business, Pro centered first, neighboring real cards visible at the edges, swipe/tap updates the centered plan and CTA.
- [ ] Future marketing visual system: create purpose-made visuals for each industry and for the major Found marketing pages. Do not reuse the homepage hero device image everywhere. Use real-looking site previews, onboarding preview screenshots, device mockups, or generated industry-specific assets that show what Found actually builds.
  - Team round held 2026-08-13 (Jony leading design, not yet built - Shawn said "let's not start this yet"): recommended v1 approach is manually curated real screenshots (not a live/automated screenshot pipeline yet - Craig: prove the need before building that infra), reusing the homepage hero's exact device-frame styling (Jony), starting with the "What Found builds" fake-proof block on Industry/Compare pages (`IndustryOutcomeProof` in `IndustryPage.tsx`) matched per industry to a real test account (hvac, flooring, audio-pro, tacos, etc.), Home's "What's actually different" section as the follow-up pass. Angela flagged a content-quality check is needed on each candidate test account before using it as public proof (some test accounts are informal/throwaway); Chris flagged mobile-first framing since that's most of Found's traffic. Claude offered to pull up the test accounts via browser to capture real screenshots directly rather than needing Shawn to export anything - not yet done.
  - [x] First scoped v1 built 2026-08-15 after Shawn approved the team direction exactly: `IndustryOutcomeProof` used a stronger static Found-built-site visual with an industry-aware hero, request CTA, lead/request cue, and feature-driven services/gallery/contact proof cards. No homepage changes, no screenshot pipeline, no template changes, and no database work.
  - [x] Direction corrected after Shawn's live QA: the section should be a showroom of what the customer's finished website can look like, not an explainer of lead flow or Found workflow. Team reset with Jony leading; Steve approved the product sentence "Show me the website Found can make for my business."
  - [x] Contractor/home-services showroom v1 built: `/industries/contractors` now gets `WHAT YOUR SITE CAN LOOK LIKE`, a premium fictional contractor site preview, no "New request" card, no workflow cards, no "Lead-ready" badge, and the explicit caption that the example is generated from the owner's business, services, photos, and style.
  - [ ] Shawn QA needed after deploy: check `/industries/contractors` on iPhone first and judge whether the showroom looks like a finished premium contractor website Found could actually generate. Do not judge other industries yet; their showroom standards are not approved/built.
- [x] Extend the shared pricing-card system beyond industry pages: `MarketingPlanCard` is now used by Home, Plans, and Industry pages off one `foundPlans.ts` source of truth (`ddd638f`), plans relabeled for consistency (`808d511`).
- [x] Team review (Jony-led) after Shawn's live QA of the unified cards: Recommended badge clipped, homepage cards too cramped, three redundant CTAs stacked on the homepage, industry carousel forcing a phone pattern onto iPad/desktop. Layout/spacing/CTA-behavior only, no copy changes.
- [x] Fixed Recommended badge clipping - moved inside the card's own padding instead of floating outside the border, so it can't clip regardless of container overflow (Home, Plans, Industry).
- [x] Increased homepage pricing card spacing and replaced the three per-card CTAs with one shared "Start with {Plan}" button below the group that follows the selected card.
- [x] Split the industry pricing carousel: iPhone keeps the swipe carousel unchanged; iPad/desktop now gets a real non-clipping 3-card row on the same shared `MarketingPlanCard` component instead of a stretched phone carousel.
- [x] Shawn QA (partial): real iPhone screenshots (PhotoDrop) confirmed badge/spacing/CTA fixes work correctly on Home and Plans. Chrome desktop screenshots of `/compare` and `/industries/contractors` caught the industry desktop 3-card row squeezed to ~185px wide inside the sidebar column, causing severe text wrapping - worse than the original clipped-badge issue.
- [x] Root-caused the desktop squeeze: the industry grid was nested inside `lg:grid-cols-[0.82fr_1.18fr]`, so it only had ~59% of a 1024px container instead of full page width like Home/Plans.
- [x] Second issue Shawn found live: tapping a homepage pricing card only recolors it - the CTA that reacts is scrolled far below, easy to miss, annoying to scroll back to find. Shawn confirmed he likes the industry page's swipe-carousel pattern (CTA attached directly under the visible card) and wants Home to use the same pattern; card height staying tall is fine.
- [x] Built one shared `PlanPicker.tsx` component (swipe carousel with peeking neighbors for phone widths, full-page-width 3-card row for tablet/desktop, CTA always attached directly below) built on `MarketingPlanCard`. Both `HomeClient.tsx` and `IndustryPage.tsx` now use it instead of two separate hand-built implementations.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout` (updated to check the new shared `PlanPicker.tsx`), and `npm run build`.
- [x] **Correction**: that pass's "root-caused and fixed" claim above was wrong - the `lg:grid-cols-[0.82fr_1.18fr]` split was never actually removed, only the carousel component was rebuilt. Shawn's next round of desktop screenshots showed `/compare` and `/industries/contractors` completely unchanged, still squeezed. Now actually removed: `IndustryPage.tsx`'s "What happens after launch" and "Choose your path" stack as two full-width blocks instead of a two-column split, so the desktop 3-card row finally gets full page width.
- [x] Fixed peek-card visibility: Shawn's iPhone screenshot showed the swipe carousel's neighbor cards were "almost invisible" - widened cards from 82% to 72% (more peek per side, ~9% to ~14%) and added a `peekEmphasis` prop on `MarketingPlanCard` that boosts non-selected cards' border/background contrast inside the carousel.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build` again after both fixes.
- [ ] Shawn QA: check `/compare` and `/industries/*` on a real desktop/tablet width and confirm the 3-card row is full width with no squeezed/wrapped text; confirm the mobile carousel's neighbor cards are now clearly visible while swiping.
- [x] Shawn approved the Jony-led team round's proposed direction "to the detail" - built both items:
  - [x] Vertical compression: "Intro rate" moved inline next to the price instead of its own line; tightened margins through badge -> tagline (shrunk, not removed) -> plan name -> price block. Shorter card means the CTA attached below it sits higher with less scrolling.
  - [x] Bullet grouping: added `inherits` field to `FoundPlanOption` ("Everything in Starter" / "Everything in Pro"), removed that line from `homepageBullets`/`industryBullets`, dropped the redundant "Plus " prefix from the first remaining bullet. `MarketingPlanCard` now renders the inherited line distinctly (icon + bold text + background chip) followed by a "Plus" label before the real addition bullets - two visually separate groups instead of one flat checklist. Left the base `bullets` field (used by `FoundPlanSelector.tsx`/`OnboardingFlow.tsx`) untouched, confirmed via grep - out of scope.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build` after the compression + grouping changes.
- [ ] Shawn QA: card top section feels less cramped and the CTA is reachable with less scrolling; Pro/Business cards clearly show "Everything in X" as its own line followed by a "Plus" group of real additions, not one flat list.
- [x] Shawn caught a real regression: narrowing carousel cards to 72% made them *taller* (same bullet text wraps across more lines in a narrower box), which is why it looked worse and needed more scrolling - not a real tradeoff. Asked for another Jony-led team round (not immediate coding) before fixing. Team round presented, Shawn approved following it exactly:
  - [x] Reverted carousel cards to 82% width (peek back to ~9% per side, offset math restored).
  - [x] Added peek affordance without narrowing: edge-fade gradient at both screen edges, plus a one-time "nudge" hint animation on first load only (`carousel-nudge` keyframe in `globals.css`) to teach the swipe gesture.
  - [x] Moved the CTA inside the card for the mobile carousel only (Home and Industry both) - `showCta` is true for whichever card is currently selected, standalone button below the dots removed for mobile. Desktop 3-card row unchanged (still one shared CTA below, to avoid reintroducing three redundant buttons).
  - [x] Swapped the "Everything in X" up-arrow icon (Shawn: "does not make sense") for a solid checkmark-in-a-filled-circle, visually distinct from the outline checkmarks in the "Plus" bullets below it.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build` after all four changes.
- [ ] Shawn QA: carousel cards are back to the original (shorter) proportions; peek cards feel noticeably more "there" via the edge fade/nudge without needing to swipe blind; CTA is visible immediately inside the active card on mobile with no scrolling; icon reads as "included" rather than confusing.
- [x] Shawn confirmed the above round looked right on a real iPhone. Two smaller items raised, routed through a Jony-led team round before coding: Home's Pro card still feels long top-to-bottom, and a "Get my site"/"Learn more" button pair after "How it works" felt unclear/possibly redundant. Team round presented, Shawn approved following it exactly:
  - [x] Home's Pro card tagline shortened to one line: "Automatic follow-ups with every lead." (local to `HomeClient.tsx`, confirmed via grep it's not shared with `/plans`, `FoundPlanSelector.tsx`, or `OnboardingFlow.tsx`).
  - [x] Removed the "Learn more" link from the "How it works" section's closing CTA - kept "Get my site" and the "Most sites are ready the same day" line; `/how-it-works` is still reachable from the main nav.
- [x] Verify `npx tsc --noEmit`, `npm run test:industry-mobile-layout`, and `npm run build` after both changes.
- [ ] Shawn QA: Home's Pro card tagline reads as one line; the "How it works" section shows only "Get my site" with no adjacent "Learn more" link.

## 2026-08-11 - Supabase Security

- [x] Investigate Supabase email warning `rls_disabled_in_public` for FOUNDCO APP.
- [x] Run live Supabase security advisors via CLI.
- [x] Enable RLS and revoke direct `anon`/`authenticated` access on the seven flagged public tables: `estimate_rate_sheets`, `email_campaigns`, `estimates`, `estimate_line_items`, `contact_suppressions`, `addon_subscriptions`, `addon_stripe_prices`.
- [x] Verify critical `rls_disabled_in_public` errors are gone.
- [x] Verify representative anonymous REST reads now return `401`.
- [x] Smoke-test app flows that use those tables: verified the seven tables remain locked from direct anonymous REST (`401`), server/admin table counts work, a live public quote print page renders `200`, and live tenant pages using add-on reads render `200` for HVAC and RC Bicycles.
- [x] Fix remaining WARN advisor: `public.update_updated_at` had mutable `search_path`; applied live fix and added migration `supabase/migrations/20260812053814_fix_update_updated_at_search_path.sql`.
- [ ] Revenue-gated Supabase Pro upgrade: enable leaked password protection once Found has enough customer revenue to justify upgrading Supabase. Current dashboard shows this setting is Pro-plan-only; not a launch blocker because the critical public-table exposure is already fixed.

## 2026-08-11 - Found HQ: Sales -> Growth Rebuild, Auto-Promotion, Visual Depth

Shawn's call, not mine: "let the team decide what's next." Team round (Jony leading design, Steve on Sales direction) - approved and built.

- [x] Today's "Active clients"/"Open sales"/"At risk" stats are now real links (Active clients -> Clients filtered to active, At risk -> Clients filtered to past_due, Open sales -> Growth). Added `?state=` support to Clients' initial filter to make this work.
- [x] **Sales renamed to Growth, rebuilt from a CRM pipeline into what Shawn actually asked for**: no more stages (New/Contacted/Demo/Proposal/Won/Lost) - replaced with automatic "upgrade cohorts" (2+ real clients sharing a plan + industry, e.g. "3 Starter clients - HVAC", pulled live from Clients data, with an "email all" action) plus a simple manual "Add a lead" (name/business/contact/note only) for one-off referrals. Confirmed abandoned-onboarding data is still all noise (1 distinct email, 0 in 30 days) before deciding not to build anything around it yet.
- [x] "Mark converted" now does both things at once (set stage + create/link the real client record) instead of two separate manual steps.
- [x] Fixed the real structural gap behind RC Bicycles getting stuck at "onboarding": `client_state` now auto-promotes to "active" the moment a real client's Stripe subscription actually goes active/trialing, via the webhook sync - no longer a manual switch Shawn has to remember to flip. Test accounts and non-onboarding states are untouched.
- [x] Visual depth pass (Jony-led): panels/lists get a whisper of surface lift instead of pure flat-on-black (deliberately restrained - Shawn already rejected the heavy card look once, July 8), section headers get a hairline + uppercase treatment so grouped content (like More's Quality/Monitoring split) actually reads as separated groups.
- [ ] Shawn QA: Today's stats link correctly; Growth shows cohorts/leads with no stage-picking; converting a lead creates/links a real client in one step; a real Stripe activation auto-promotes a client out of onboarding; More/other pages read with more visual separation.

## 2026-08-11 - Found HQ: Real Trust-Breaking Data Bugs, Caught by Shawn Live

Shawn tested the rebuilt admin live via screenshots and found it actively lying about his business state - "0 active clients" while looking at his one real paying client, 8 fake "due now" items that were all his own throwaway test signups, test accounts leaking into every state tab. Team decision (his call: "let the team decide"): fix the trust-breaking data bugs as the sole priority; leave Sales exactly as-is (no real sales-touch acquisition channel exists yet, so an empty manual pipeline is accurate, not broken - don't invest further, don't remove it either).

- [x] Root-caused with live data: RC Bicycles (Shawn's one real client) had `client_state: null`, never set - reading as "onboarding" instead of "active". Fixed directly.
- [x] Found exactly 8 companies matching Today's "8 due now" - all `account_kind: client` with no subscription, no comp, throwaway names (nanas, Catalina, test, finally, etc.), all Shawn's own untracked test signups. Reclassified to `account_kind: test`.
- [x] Fixed the structural cause, not just today's bad rows: `account_kind` column now defaults to `'test'` at the database level (previously defaulted to `'client'`, silently mislabeling every future practice signup as real with zero prompting to fix it). `createOnboardingSite()` now explicitly computes the real value - Shawn's own known email(s) (`OWNER_EMAILS` env var, defaults to his address) default to `test`, everyone else defaults to `client` - so this can't quietly recur, and real future customers aren't wrongly hidden either.
- [x] New-signup email alert now skips Shawn's own test signups - no point alerting him about his own action.
- [x] Fixed Clients' state tabs (Attention/Onboarding/Active/Past due) - they were showing test accounts mixed in with real ones; only the dedicated Clients/Test tabs excluded them correctly before. Now every state tab is real-clients-only by default.
- [x] Added back-navigation to all 5 of More's sub-pages (Copy, Photos, Emails, Health, Test Billing) - confirmed missing, a real gap.
- [ ] Shawn QA: Today shows 1 active client / 0 due now; Clients' default and state tabs show only RC Bicycles; test accounts only appear under the Test tab; back-navigation works from every More sub-page.

## 2026-08-11 - Found HQ Rebuild: Phase 5 (Final), Marketing Health

- [x] Added a Marketing section to the Health page - leads last 7d/30d across real clients (test accounts excluded), top clients by lead volume. Real data, not a placeholder.
- [x] Traffic/conversion (PostHog) explicitly flagged as blocked, not silently faked: only a public write-key exists locally, querying real analytics data back out needs a Personal API Key with read scopes from PostHog's own settings, which doesn't exist yet.
- [ ] Shawn QA: Health page's new Marketing section shows real lead counts.
- [ ] Shawn: generate a PostHog Personal API Key (read scope) and add as an env var when ready to close the traffic/conversion gap.

### Found HQ rebuild: all 5 phases from the team audit complete
Data integrity fixed, orphaned pages removed, brand system fully migrated (3 legacy components), new-signup visibility + real email alerts built, Won->Client conversion built, marketing health added. See FOUND_HQ_V2_AUDIT.md for the original audit and CHANGELOG.md (Aug 11 entries) for the full build record.

### CI build check: one real failure, caught by Shawn via GitHub email
- [x] Shawn caught a GitHub Actions "Build failed" email for commit `b32c5cd` (Phase 5) via his PhotoDrop screenshot folder. Investigated via the GitHub Actions API (no local token, used unauthenticated endpoints - run/job status is public, raw logs are not).
- [x] Confirmed this is NOT the old missing-secrets issue (that was fixed and confirmed green in July) - the "Pull Vercel environment variables" step succeeded; only the actual `vercel build` step failed.
- [x] Checked every commit from today's 5-phase run: Phase 1 and 2 succeeded clean; Phase 5 failed; Phase 3 and 4 sat "in_progress" for 10+ minutes (a normal build takes ~35s) - a pattern pointing at resource contention from 5 rapid pushes each triggering a full `vercel pull` + `vercel build`, not a code defect. Every one of these 5 commits also passed a real local `npm run build` before being pushed.
- [ ] Confirm via a fresh, isolated push (well clear of the original burst) that CI goes green again with no code changes - if it does, this was transient, not a real regression.

## 2026-08-11 - Found HQ Rebuild: Phase 4, Won -> Client Conversion

- [x] Built the one required V2 action that was never implemented: marking a sales prospect "Won" previously did nothing beyond the stage change - no client record got created, `linked_company_id` existed in the schema since July 8 but was never read or written anywhere.
- [x] `convertProspectToClient()` in `sales/actions.ts` - auto-links to an existing company if one already matches by email (zero retyping); otherwise creates a minimal client stub carrying the prospect's identity data over (name, email, phone), landed in `onboarding` state for Shawn to finish setting up.
- [x] "Convert to client" button appears on any Won prospect without a linked company; becomes "View client record" once linked.
- [ ] Shawn QA: mark a test prospect Won, convert it, confirm it shows up correctly in Clients with the right info carried over.

## 2026-08-11 - Found HQ Rebuild: Phase 3, New-Signup Visibility + Alerts

- [x] Found where a company signup actually happens: `createOnboardingSite()` in `src/app/onboarding/actions.ts:246` - this is where the old Overview page's "6 most recent signups" list (dropped when V2 replaced it, never restored) should hook in.
- [x] Added a "Recent signups" section to Today (last 7 days, links straight to that company in Clients) - real in-admin visibility, not just a count.
- [x] Added a "New" badge on Clients rows for companies created in the last 48 hours.
- [x] Built the real-time email alert: new `src/lib/adminAlerts.ts`, fires to Shawn (`ADMIN_ALERT_EMAIL` env var, falls back to his known address) the moment a company record is created. Confirmed `RESEND_API_KEY` is live in Vercel production before building this. Best-effort/non-blocking - a failed alert can never break someone's actual signup.
- [ ] Shawn QA: test a real signup end to end, confirm the email alert arrives and the company shows up in Today's Recent signups.

## 2026-08-11 - Found HQ Rebuild: Phase 2, Brand System Migration

- [x] Migrated the 3 legacy components identified in the audit as the actual source of the "two designs" feeling - all were pre-dating the brand system and never migrated.
- [x] `EmailPreviewTabs.tsx` - rebuilt the tab bar on the real `hq-filter-row` class instead of a filled rounded-pill box.
- [x] `CopyRegenPanel.tsx` - rebuilt on `hq-business-list`/`hq-business-row`/`hq-badge` (same pattern as Clients/Sales) instead of Tailwind cards with hardcoded hex colors.
- [x] `PhotoCurator.tsx` (largest, most complex - full state machine preserved untouched) - replaced every hardcoded hex color (off-brand amber `#f5c842`, non-token green `#4caf50`, arbitrary grays) with real brand CSS variables. Removed the blanket `!important` radius override that was fighting intentional circular elements (count badges, remove buttons) once the actual colors/shapes were fixed at the source.
- [x] Removed now-dead CSS override rules from `admin.css` that only existed to patch over the unmigrated components.
- [ ] Shawn QA: Photos, Copy, and Email preview pages now read as part of the same system as Today/Sales/Clients, not a different app.

## 2026-08-11 - Found HQ Rebuild: Phase 1, Data Integrity + Kill Orphaned Pages

Team-ordered rebuild of Found HQ (admin panel) per full audit - see FOUND_HQ_V2_AUDIT.md. Audit found V2 (July 8) was ~80% built then abandoned mid-migration: real architecture, real schema, but two orphaned pages still live and writing to legacy fields.

- [x] Found and fixed a real production data-integrity bug live in the database: the 32 accounts comped earlier this session (raw SQL, bypassing the Clients page's own sync logic) had a messy mix of stale `account_kind`/`client_state` values - all corrected to `account_kind: test`, `client_state: active`.
- [x] Fixed `/admin/billing`'s query - was filtering by the old `is_test` (sitemap-indexing) flag instead of `account_kind` (business-classification), so a company reclassified as test via Clients wouldn't show up in Test Billing.
- [x] Folded the unique capabilities of the old Businesses page into Clients before removing it: "No payment setup" issue detection, the Pro-plan included-addon picker, and the is_test (search-indexing) toggle.
- [x] Deleted `/admin/businesses` (page.tsx + BusinessesTable.tsx) and `/admin/quality` (dead duplicate of More's own Quality section) - both were fully unlinked from any nav, only reachable by bookmark/URL guess. Kept `businesses/actions.ts` (setViewAsCookie/exitAdminView/toggleTest/setIncludedAddon still used elsewhere).
- [x] Cleaned stale route references out of `AdminShell.tsx`'s nav match arrays.
- [ ] Shawn QA: Clients page shows the payment-setup issue, addon picker, and search-visibility toggle correctly; Test Billing shows the right accounts.

## 2026-08-10 - Job Photo Grid, Gallery Tab Filter, "View Job Photos" Flicker

- [x] Team round: "This week" date-group headers don't fit inside a Job (a bounded project record, not a rolling photo stream) - dropped for Jobs specifically, kept for the general Photos/Gallery views where they still do real navigational work.
- [x] Fixed: filter button (Favorites/Not on site) only worked on the All Photos tab, disabled everywhere else. Enabled Favorites on the Website/Gallery tab too (Shawn confirmed) - "Not on site" correctly stays All-Photos-only since it's meaningless once you're already looking at what's on the site.
- [x] Root-caused the "View Job Photos" flicker Shawn reported when opening an estimate from a job: `DetailSheet` and `BuilderSheet` each ran their own independent `/api/albums` fetch on mount, starting from empty every time - the linked-job name only resolved after that fresh fetch completed, showing the generic fallback text first. Lifted `jobs` state up to the parent `EstimatesPage` (fetched once, already-loaded by the time either sheet opens) and removed both duplicate fetches.
- [x] Shawn QA confirmed 2026-08-10: job photo grid shows flat (no date headers); Favorites filter works on the Gallery tab; clicking into an estimate from a job shows the real job name immediately, no flicker.

## 2026-08-10 - Estimate List/Detail Never Actually Displayed the Job Title

- [x] Shawn retested and reported "no job name listed" - checked the live database directly rather than guess: confirmed the title-sync fix from the prior entry genuinely worked (his second test estimate has `title: "Hvac Install"` saved correctly), but neither the Estimates list card nor the estimate detail header ever rendered `title` anywhere - it was a fully dead field visually even when populated.
- [x] Estimate list card (`EstimateCard`) now leads with the job title when present (matching how the Jobs list itself reads), with client name + address moved into the subline underneath - exactly the "Job Name at top, client + address on second line" pattern Shawn asked for.
- [x] Estimate detail header now shows the same pattern - job title as the heading, client name as a secondary line beneath it.
- [x] Falls back to client_name as the heading for estimates with no linked job (unchanged behavior for non-job estimates).
- [x] Shawn QA confirmed 2026-08-10: Estimates list and detail both show the job title as the primary line for job-linked estimates.

## 2026-08-10 - Job <-> Estimate: Real Deep Links + Title Sync

- [x] Shawn tested the new Create Estimate flow: the "Linked to Job" card on the estimate showed the job name but the link went to the general Jobs list (`/photos?tab=jobs`), not the specific job - had to search for it manually. Fixed: `/photos?album=<id>` now actually opens that job's detail directly. Added real deep-link handling to the Photos page (didn't exist before - `?album=` was previously only consumed for camera/upload flows, never to open a job's detail on load).
- [x] Estimate's title now seeded from the job's own name/title at creation (e.g. "Flooring for kitchen") instead of being blank/generic - `createEstimateForJob()` now passes `title`.
- [x] Shawn QA confirmed 2026-08-10: tapping "Linked to Job" on an estimate opens that exact job (not the general list); a new estimate's title matches the job it was created from.

## 2026-08-10 - Job -> Estimate: the Missing Forward Direction

- [x] Shawn's question surfaced a real gap: estimate->job worked (attach/create a job from the estimate builder), but job->estimate did not exist at all - zero mention of "estimate" anywhere on the Jobs detail screen.
- [x] Clarified scope with Shawn: photos are reference-only for now (not attached to the customer-facing quote) - smaller, faster build, matches what he actually described (take photos on-site, then write the estimate using them as your own reference).
- [x] Added a "Linked Estimates" card to the Job detail screen - shows every estimate tied to that job (a job can have several over time) with status and total, tap to open.
- [x] Added a real "Create Estimate" button directly on the Job screen - creates a new estimate pre-linked to the job (`job_id` set immediately) with customer name/phone/email/address carried over automatically from the job's own fields, then opens it via the estimates page's existing `?estimate=<id>` deep link.
- [x] Gated on actually having estimate access (`quote_payments` addon) - hidden entirely rather than showing a button that would just fail for companies without it.
- [x] Shawn QA confirmed 2026-08-10: creating an estimate from a job opens it pre-filled and correctly linked; a job with multiple estimates lists all of them.

## 2026-08-10 - Delete Confirmation/Feedback, Bulk Delete, Select-Mode Redesign

- [x] Team round: Lightroom's Delete button was skipping the existing confirm dialog entirely (grid thumbnail already had one); no feedback after any delete; select mode could only download, not delete; select-mode bar visually inconsistent with the Lightroom's own icon-button design.
- [x] Lightroom Delete now routes through the same confirm dialog as the grid, instead of deleting instantly.
- [x] "Photo deleted" / "N photos deleted" notice after any successful delete (single or bulk), reusing the existing notice-pill pattern.
- [x] Bulk delete added to select mode with its own scaled confirm dialog.
- [x] Select-mode bottom bar rebuilt with circular icon buttons (Delete + Download) matching the Lightroom's visual language.
- [x] Upload error diagnostics improved further - real HTTP status/response detail instead of generic "Upload failed" text.
- [x] Shawn QA: delete confirmation + feedback, bulk delete, and the redesigned select-mode bar all work as expected. Confirmed 2026-08-10.

## 2026-08-10 - Chased "Only 1 of N Uploads Succeeds" Past the Storage-Path Fix

- [x] Confirmed via Vercel API that both prior upload fixes (single-file bug, storage-path collision) were genuinely live in production when Shawn hit this again - not a deploy-lag issue.
- [x] Confirmed via direct DB query only 1 photo actually landed - a real, different failure, not the same bug recurring.
- [x] Leading hypothesis: concurrent uploads racing on Supabase's session refresh - simultaneous requests can share the same (single-use, rotating) refresh token cookie; only one wins, the rest get silently logged out mid-batch. Consistent with the pattern being intermittent (Shawn's next test with 5 photos: all 5 succeeded) rather than tied to file count.
- [x] Stopped swallowing upload errors - the banner now shows the real thrown error text on failure, so the next occurrence gives proof instead of another guess.
- [x] Applied the safe preventive fix regardless of full confirmation: `ensureFreshSession()` in `uploadDashboardMedia.ts`, called once before any concurrent upload batch fires (nav upload + job/album upload), forcing the token refresh to happen once, sequentially, before requests can race on it.
- [ ] Shawn QA: retest a multi-photo upload; if it still fails, read back the exact banner error text.

## 2026-08-10 - Shared Upload-Status Banner (App-Wide, All Business Types)

- [x] Team round: big/unmissable but not a full-screen block, three real states (uploading/done/needs attention), never traps mid-task, one shared system not three separate ones.
- [x] `UploadStatusProvider.tsx` - context + hook, mounted once at the dashboard layout level so every business type/folder system (Jobs, Albums, whatever a given industry calls it) gets the same banner automatically.
- [x] Wired into nav FAB upload, job/album library upload, and live camera capture (photo/video/annotated) - the 3 real upload entry points.
- [x] Replaces the old small per-screen progress pills (2026-08-09 entry below) and DashboardNav's upload toasts.
- [x] Shawn QA confirmed 2026-08-10: 3-photo library upload shows live progress and lands on a clean success state; camera capture shows the same banner ("business owners are gonna like that feature"); forced failure keeps the banner up with a clear message instead of disappearing.

## 2026-08-09 - Real Billing Bug: Webhook Silently Reset Plan to Starter

- [x] Root-caused Taco Shop showing Starter despite active paid Business subscription.
- [x] Fixed checkout.session.completed hardcoding plan:"found" and racing with the correct subscription-sync handler.
- [x] Got scoped Stripe Restricted key (not the production Secret key) for live investigation - stored in .env.local, gitignored.
- [x] Audited all 34 companies with a stripe_customer_id against real Stripe data.
- [x] Corrected Taco Shop and Tacos in the database to found_business (matches real Stripe state).
- [x] Verify `npx tsc --noEmit` and `npm run build`.
- [ ] Shawn QA: Taco Shop dashboard now shows Found Business correctly.
- [ ] Shawn QA: fresh real plan upgrade on a test account sticks correctly (no silent reset).
- [ ] Follow-up, not yet investigated: 22 companies have a stripe_customer_id that doesn't exist in live Stripe - likely test-mode ids from before live billing was wired up mid-July. Needs its own look.

## 2026-08-10 - Test-Account Discounts: "Once" Coupons Were Getting Wasted on Proration Invoices

- [x] Root-caused why Taco Shop showed $69/mo after upgrading Starter -> Business: the existing `found_1_first_invoice` / `found_business_1_first_invoice_68_off` coupons are `duration: once`, which discounts whichever Stripe invoice comes next. Because the upgrade happened mid-cycle, the "next invoice" was a $0 proration adjustment, not a real bill - the discount got spent there instead, leaving the subscription at full price going forward. Confirmed live via Stripe invoice/subscription data, not guessed.
- [x] Built new `duration: forever` coupons for internal test accounts, separate from the real-customer once-off onboarding coupons (left untouched): `found_1_forever_business` ($68 off Business, forever), `found_1_forever_pro` ($38 off Pro, forever).
- [x] Created promo code `F0UND1138` -> `found_1_forever_pro` (max_redemptions 25), satisfies the original Pro-plan $1 test-discount request.
- [x] Applied `found_1_forever_business` directly to Taco Shop's live subscription, then superseded by the decision below - see final resolution.

### Final resolution: practice accounts don't need coupons at all - use `is_comp`
- [x] Shawn clarified test coupons served two different purposes that need different tools: (1) Shawn's own practice accounts testing the product, (2) real promo codes for network/referral/trade prospects.
- [x] For (1): practice accounts should never be on real Stripe billing in the first place - `is_comp` (`toggleComp()` in `admin/businesses/actions.ts`) already exists for exactly this and is Stripe-independent.
- [x] Canceled 11 real live Stripe subscriptions: Audio Pro, Hats, Hvac, Lucky, music, Rosa's Mexican Food, T-Shirts, Taco Shop, Tacos (x2), Taquero Mucho.
- [x] Set `is_comp: true` + `subscription_status: 'active'` on all 32 practice accounts (everyone with a stripe_customer_id except RC Bicycles, left billing normally). Verified in DB after the run.
- [x] Corrected a stale assumption: Nereidas salón was previously thought to be a real customer; Shawn confirmed 2026-08-10 it's actually his own account too, now comped.
- [x] For (2): kept the real `once` coupons untouched for genuine signups; the new `forever` coupons (`found_1_forever_business`, `found_1_forever_pro` / promo `F0UND1138`) stay live and reserved for real network/trade deals, not practice accounts.
- [ ] Shawn QA: spot-check a couple of comped accounts (Taco Shop, Hvac) still show full plan access with no billing prompts.

---

## 2026-08-09 - Security Audit: Billing Auth Gap + Worker-Role Gaps

- [x] Ran dedicated security audit of worker-role feature (not a self-check).
- [x] Fixed more/actions.ts: zero-auth billing actions (pre-existing, not worker-specific) - new requireCompanyOwner() guards all 6.
- [x] Fixed social-posts/route.ts: no requireOwnerAccess on any method.
- [x] Fixed company-slug/route.ts: PATCH had no check; GET now strips billing fields for non-owners.
- [x] Fixed photos/download/route.ts: bulk export had no check.
- [x] Fixed layout.tsx: lead/order/reservation counts leaked to worker sessions.
- [x] Confirmed solid: /api/photos, /api/albums, no owner-escalation path, revoked members blocked everywhere.
- [x] Verify `npx tsc --noEmit` and `npm run build`.
- [ ] Shawn QA: owner billing flows still work (buy add-on, upgrade, billing portal).
- [ ] Shawn QA: worker still blocked from the 4 fixed routes.
- [ ] Shawn QA: Photos page still works for a worker account.
- [ ] Next: back to Jobs feature list - cover photo selector, photo notes (+ possible estimate linkage), job notes, worker permission toggles (owner grants specific access like estimates), job search/filter, address privacy toggle. Facebook link-preview also needs a real test (iMessage confirmed working, Facebook assumed but unverified).

---

## 2026-08-09 - iOS Native-Picker Delay + App Store Timeline Question

- [x] "Preparing..." focus-triggered signal for the native-picker handoff gap.
- [x] Shoot made primary action in camera sheet, Upload from Library secondary with expectation-setting copy.
- [x] Verify `npx tsc --noEmit` and `npm run build` after both commits.
- [ ] Shawn QA: Preparing pill appears immediately on return from native picker.
- [ ] Shawn QA: camera sheet reads Shoot-first now, Upload feels clearly secondary.
- [ ] Decision needed: App Store strategy. Team recommendation given (Google Play this week via TWA, Apple needs D-U-N-S number + real native functionality, don't block ad launch on either) - awaiting Shawn's direction on what to build next.

---

## 2026-08-09 - Upload Speed/Limits + Estimate<->Job Reverse Link

- [x] 12-file soft cap on multi-file uploads (Photos + Jobs share this path).
- [x] Bounded concurrency (3 at a time) replacing sequential uploads.
- [x] Real "Uploading X of Y" progress indicator.
- [x] Migration 059: estimates.job_id references photo_albums(id).
- [x] BuilderSheet: "Link to a Job" - pick existing or create new, pre-filled.
- [x] DetailSheet: "Attach to a Job" / tap-through to linked Job's photos.
- [x] Verify `npx tsc --noEmit` and `npm run build` after both commits.
- [ ] Shawn QA: select 15+ files, confirm 12-cap + progress pill.
- [ ] Shawn QA: create estimate with new Job, confirm pre-fill.
- [ ] Shawn QA: attach existing estimate to a Job, confirm it persists.
- [ ] Next on Jobs pipeline (not started): "Ask about this job" real context, cover photo selector + per-photo notes, Job/scope notes, worker permissions beyond camera-only, search/filter + privacy toggle (low priority, deferred).

---

## 2026-08-09 - Regression Fix: Gallery Showed Zero Photos

- [x] Root-caused: company_photos has no mime_type column, my earlier fix's .select() calls silently failed.
- [x] Removed mime_type from all 4 select() calls; isVideoMedia() works from URL extension alone.
- [x] Verified 11 real rows exist for Hvac test company directly against live DB before pushing.
- [x] Verify `npx tsc --noEmit` and `npm run build`.
- [ ] Shawn QA: HVAC /gallery shows all 11 photos again, video plays correctly.

---

## 2026-08-09 - Blank Videos on Public Gallery + Job Pages

- [x] Fix public /gallery page to render video (grid tile + lightbox), both plan tiers.
- [x] Guard CTA background image and album-cover picks to skip video URLs.
- [x] Fix the same bug on the shared Job public page (AlbumPhotoGrid.tsx).
- [x] Fix OG/social-preview image generator to skip video when picking a cover photo.
- [x] Verify `npx tsc --noEmit` and `npm run build` after both commits.
- [ ] Shawn QA: HVAC test account video now shows/plays on public gallery.
- [ ] Shawn QA: same check on a Job's shared public page.
- [ ] Shawn QA: sharing a job link with a video-first album to iMessage doesn't break the preview.
- [ ] Next (approved shape, not built): upload speed/limit - 12-file soft cap, 3-way concurrency instead of sequential, real progress indicator. Affects Photos and Jobs both.

---

## 2026-08-09 - Live QA Follow-Up: 3 Bugs + Nav/Settings Restructure

- [x] Fix Sign Out to also clear admin View As override cookies (real access-control gap, not confusion).
- [x] Fix misleading "Deposit paid" copy on estimate-accept page when business has no Stripe Connect.
- [x] Label owner vs. worker-only access in the company picker (`/select`).
- [x] Split Billing/Plan and Business Info out of More into their own pages.
- [x] Add top-right AccountMenu (Switch Business, Team, Business Info, Billing & Plan, Sign Out).
- [x] Strip More down to pure page navigation.
- [x] Remove Team tile from Site Editor's Site-wide section.
- [x] Add "site" tool to toolPolicy.ts registry (Edit My Site had no other entry point).
- [x] Retire BusinessNameEditor (duplicate of Site Editor's Contact Info tile).
- [x] Verify `npx tsc --noEmit` and `npm run build` after each of 7 commits.
- [ ] Shawn QA: admin View As has full access again on a real customer account.
- [ ] Shawn QA: no-Stripe-Connect estimate accept no longer claims a payment.
- [ ] Shawn QA: new AccountMenu (avatar icon) - all 5 rows work correctly.
- [ ] Shawn QA: More/Billing/Business Info split - nothing lost, nothing 404s.
- [ ] Next phase (not started): reverse Jobs<->Estimates link, "Ask about this job" with real context, OG/link-preview caching diagnosis, cover photo selector + per-photo notes.

---

## 2026-08-09 - Worker Roles/Permissions

- [x] company_members table + owner/worker access resolver (migration 058, additive).
- [x] Enforce owner-only access on Leads/Contacts/People/Estimates/Schedule/Site editing/Marketing/Payments/Locations/Rate Sheet/Menu/Products/dashboard home.
- [x] Owner-facing /team invite flow (magic-link based, reuses existing login infra).
- [x] Worker nav restricted to Photos + minimal More (Sign Out only).
- [x] Fix admin "View As" regression caught while building nav (getCompanyRole now treats admin override as owner-equivalent).
- [x] Verify `npx tsc --noEmit` and `npm run build` after each of the 4 commits.
- [ ] Shawn QA: invite a real worker end to end (email arrives, magic link works, lands on Photos).
- [ ] Shawn QA: worker cannot reach owner-only pages by direct URL.
- [ ] Shawn QA: admin View As still has full owner access on a real customer account.
- [ ] Shawn QA: Team page "Remove" actually revokes access.
- [ ] Next phase (not started): reverse Jobs<->Estimates link (create/attach a Job from the Estimate builder), "Ask about this job" with real job context, OG/link-preview caching diagnosis, cover photo selector + per-photo notes.

---

## 2026-08-09 - Job Leads Connected to Estimate Builder

- [x] Job/shared-work leads show Create Estimate even outside the estimate-only inbox.
- [x] Creating an estimate from a job lead pre-fills customer info.
- [x] Estimate work description uses the job/project title first when available.
- [x] Verify `npm run build` and `git diff --check`.
- [x] Shawn QA: tapped Create Estimate on a job-page lead, confirmed prefilled customer info and job-title-based description.

---

## 2026-08-08 - Photos IA Cleanup: Favorites and Albums

- [x] Rename Photos tabs to owner-facing language: All Photos, On Website, Favorites, Albums.
- [x] Remove the Social tab from the main Photos page.
- [x] Keep the star but relabel it as Favorite instead of Social.
- [x] Make On Website include hearted gallery photos and photos placed on exact website sections.
- [x] Rename Collections/Projects language in this screen to Albums.
- [x] Update empty states to plain owner language.
- [x] Remove the old Social Assistant workspace from the active Photos page bundle.
- [x] Verify `git diff --check` and `npm run build`.
- [ ] Shawn QA: Photos page tabs read All Photos, On Website, Favorites, Albums.
- [ ] Shawn QA: hearting a photo shows it under On Website and still feeds the public gallery.
- [ ] Shawn QA: starring a photo shows it under Favorites and no Social wording appears.
- [ ] Shawn QA: long press/Add to Site still opens the placement sheet and saves to the chosen website section.
- [ ] Next phase: add Add to Product / Add to Menu Item flow for shopping cart and restaurant businesses.

---

## 2026-08-08 - Email Signup Modal and Subscribe Fix

- [x] Keep `/subscribe` available for QR/direct links.
- [x] Change homepage `Join the List` into a modal signup flow.
- [x] Hide the sticky public CTA bar on `/subscribe` and `/unsubscribe`.
- [x] Fix `/api/subscribe` so existing contacts update without relying on a database conflict rule.
- [x] Polish standalone `/subscribe` spacing.
- [x] Verify `git diff --check` and `npm run build`.
- [ ] Shawn QA: homepage `Join the List` opens a modal and successfully saves.
- [ ] Shawn QA: footer/direct `/subscribe` page looks clean and saves.

---

## 2026-08-08 - Public Email Signup Entry Points

- [x] Add a shared public homepage signup section gated by the effective `email_marketing` add-on.
- [x] Add a gated footer `Join our list` link to public websites with email marketing active.
- [x] Keep the implementation shared across templates instead of Lucky-only.
- [x] Update Marketing dashboard copy so owners understand customers can join from the website or QR/link.
- [x] Verify `git diff --check` and `npm run build`.
- [x] Shawn QA: Lucky or another email-marketing site shows `Stay in the loop.` near the bottom of the homepage.
- [x] Shawn QA: a site without email marketing does not show the signup section or footer link.

---

## 2026-08-08 - Marketing Subscriber Count Fix

- [x] Reproduce Lucky mismatch: contact exists and is email opted-in, but source is `website`.
- [x] Remove overly strict `source = subscribe_page` filter from Marketing page counts.
- [x] Remove overly strict `source = subscribe_page` filter from Marketing send API.
- [x] Update Marketing helper copy to explain subscribers are opted-in email contacts, not every contact.
- [x] Make subscribe API return an error if Supabase insert/upsert fails.
- [x] Verify corrected Lucky query returns `1` email subscriber.
- [x] Verify `git diff --check` and `npm run build`.

---

## 2026-08-08 - Security Hardening Sprint 2

- [x] Confirm Lucky public form smoke test still submits normally.
- [x] Replace unauthenticated public marketing sender with guarded dashboard sender.
- [x] Require dashboard ownership before stock-photo route can update a company website image.
- [x] Add throttling and input validation to public Places lookup.
- [x] Add throttling to dashboard Places autocomplete.
- [x] Point dashboard Places input at secured `/dashboard/api/places-autocomplete`.
- [x] Review cron routes for `CRON_SECRET`.
- [x] Confirm Stripe webhook signature check is present.
- [x] Verify `git diff --check` and `npm run build`.

---

## 2026-08-08 - Security Hardening Sprint 1

- [x] Add hidden form-loaded timestamp to public contact, estimate, and reservation forms.
- [x] Teach spam guard to score impossible instant submissions as bot-like behavior.
- [x] Add IP-level throttling to password login.
- [x] Add IP-level throttling to magic-link login.
- [x] Add throttling and payload-size guard to public QR endpoints.
- [x] Tighten admin login cookie with explicit same-site behavior and shorter lifetime.
- [x] Verify `git diff --check` and `npm run build`.
- [ ] Owner/platform check: confirm GitHub secret scanning and push protection are enabled.
- [ ] Owner/platform check: confirm Vercel security settings match launch posture.
- [ ] Future decision: add Cloudflare Turnstile only if spam pressure continues after hidden-field, timing, and rate-limit protections.

---

## 2026-08-08 - Lead Spam Protection and RC Bicycles Cleanup

- [x] Add shared spam guard for website lead/reservation submissions.
- [x] Add hidden bot field to public contact, estimate, and reservation forms.
- [x] Save obvious spam as `status = spam` without deleting the record.
- [x] Skip owner notification emails, customer auto-replies, and contact auto-save for obvious spam.
- [x] Hide spam from normal inbox search/open/done workflow.
- [x] Add collapsed `Spam hidden` recovery section with `Not spam`.
- [x] Add manual `Mark as spam` action for owner cleanup.
- [x] Exclude spam from dashboard home counts, navigation badges, and People/Customers.
- [x] Mark 10 obvious RC Bicycles spam leads as spam in live Supabase.
- [x] Keep Shawn Lopez test lead open.
- [x] Verify `git diff --check` and `npm run build`.
- [ ] Shawn QA: Ryan / RC Bicycles inbox shows only the real open test lead by default.
- [ ] Shawn QA: collapsed `Spam hidden` section can restore a lead with `Not spam`.

---

## 2026-08-08 - Edit Website Dynamic Pages and Wrapper Consistency

- [x] Edit Website dropdown now hides inactive Shop unless the effective shopping-cart add-on is active.
- [x] Food businesses still show Menu in Edit Website.
- [x] Retail/makers businesses without shopping cart now use Products & Services owner language for the services page.
- [x] About, Contact, and Services/Products & Services edit controls now sit inside one connected wrapper like Homepage.
- [ ] Shawn QA: Ryan no longer sees Shop in the Edit Website page dropdown while shopping/cart is inactive.
- [ ] Shawn QA: About, Contact, and Products & Services feel visually grouped like Homepage.

---

## 2026-08-07 - Featured Update Button Grouping Polish

- [x] Button action and Button words now live in one visual wrapper.
- [x] Button words helper now says "Change what customers see on the button."
- [ ] Shawn QA: Button action/words read as one connected control.

---

## 2026-08-07 - Featured Update Button Action/Words Split

- [x] Featured Update now separates Button action from Button words.
- [x] Action choices update visible button words at the same time.
- [x] Other page opens a page picker instead of raw `/path` or `tel:` editing.
- [ ] Shawn QA: choosing Call Us changes the public button to call and updates the visible words.
- [ ] Shawn QA: Other page picker feels owner-friendly and does not expose technical links.

---

## 2026-08-07 - Featured Update Dynamic Destinations

- [x] Featured Update button choices now respect active add-ons and live site paths.
- [x] Duplicate destination choices are deduped.
- [x] Stale public Featured Update paths fall back to a valid customer-facing content path.
- [x] Removed `Clean` from Banner Style owner choices; old saved default maps to Dark visually.
- [ ] Shawn QA: Ryan Featured Update no longer shows Shop when shopping cart is inactive.
- [ ] Shawn QA: clicking Products/Services/Contact updates the destination without opening the link edit sheet.

---

## 2026-08-07 - Featured Update Button/Banner Polish

- [x] Destination choices no longer overflow horizontally.
- [x] Button destination summary now uses owner language instead of URL paths.
- [x] `Look` renamed to `Banner style`.
- [x] `Default` displayed as `Clean`; `Custom link` displayed as `Other page`.
- [ ] Shawn QA: Featured Update Button card fits cleanly on iPhone.

---

## 2026-08-07 - Featured Update Wrapped Like Homepage

- [x] Featured Update preview and edit rows are now inside one wrapper like First Impression.
- [x] Removed the overlapping clickable-looking "Photo off in this look" pill.
- [x] Added passive helper text for photos saved while a non-image look is selected.
- [ ] Shawn QA: Featured Update feels like one connected editing card on mobile.
- [ ] Shawn QA: photo helper is readable and does not compete with the camera button.

---

## 2026-08-07 - Home Featured Update Preview Cleanup

- [x] Featured Update now uses one live-feeling preview instead of a disconnected image/card/control stack.
- [x] Non-image looks no longer imply the uploaded photo is live; they show "Photo off in this look."
- [x] Featured Update controls now use plain labels: Headline, Supporting line, Button, Look.
- [x] Button wording and destination now live together in one Button control.
- [x] Services Preview now shows examples from the Services page before the Edit services action.
- [ ] Shawn QA: Ryan Home > Featured Update feels as intuitive as First Impression.
- [ ] Shawn QA: Featured Update Look = Image is the only mode that shows the uploaded photo as live.
- [ ] Shawn QA: Services Preview examples match Ryan's Services page.

---

## 2026-08-07 - Main Website Button Truthful Labels

- [x] Main Website Button now uses public-site CTA labels instead of hardcoded editor labels.
- [x] Ryan-style retail businesses without shopping cart no longer see misleading "Shop Now" for a Services destination.
- [x] Removed Home "Button Words" booking-only control.
- [ ] Shawn QA: Ryan's Main Website Button options match the live public button labels and destinations.

---

## 2026-08-07 - Home Editor Owner-Language Cleanup

- [x] Team certified "First Impression" as the owner-facing replacement for "hero".
- [x] Home editor now surfaces Main Website Button instead of separate Main Button / Primary Action controls.
- [x] Main Website Button clears the old hidden CTA override when saved.
- [x] Home Gallery strip removed from the Home editor.
- [x] Services Preview added as a handoff to Services for non-food businesses.
- [x] Footer Call to Action moved near the bottom and labeled with current-headline reference.
- [ ] Shawn QA: Home editor order and labels make sense for Ryan-level non-technical owners.
- [ ] Shawn QA: changing Main Website Button updates the public site top/mobile button.

---

- [x] Team audit Rosa's Mexican Food mobile order page before more code changes.
- [x] Decide whether no-photo menu items should stay initials-only, use richer food-style placeholders, or push owners harder to add real photos. Final team correction: no placeholder at all for restaurant no-photo items.
- [x] Replace Edit Website > Menu/Products handoff with embedded shared CatalogManager.
- [x] Add shared menu/product search and large-catalog category collapse behavior.
- [ ] Shawn QA: Edit Website > Menu should show page image controls followed by the real menu editor, not a detour button.
- [ ] Shawn QA: Edit a menu item from Edit Website and confirm it saves and updates the public menu.
- [x] Documentation recovery checkpoint added after credit interruption; current truth is back at the top of `SESSION_HANDOFF.md`.

---

## 2026-07-31 - Custom-Domain Share QA

- [x] Fix Safari custom-domain share source of truth: public metadata and live-preview links prefer connected domains over foundco.app fallback URLs.
- [ ] Shawn QA: open `https://rcbicycles.com` in normal Safari, use Share, and confirm the shared/opened URL stays on `rcbicycles.com`. Repeat from Shop/Menu if present.

---
## 2026-07-28 - CURRENT PENDING DECISIONS (read this block first)

- [x] Page switcher (`BackHeader` in `SiteEditor.tsx`) - **CLOSED, Shawn approved the final version.** Full-width drop-down panel under the persistent header, numbered list, editing-context cues. Do not reopen without a new specific complaint - see `SESSION_HANDOFF.md` for the full iteration history and final shape.
- [x] **Launch punch list (7 items) - ALL FIXED.** Comp-link secret, CI build check (code done, needs Shawn to add GitHub secrets - see below), Shop/Services search+collapse, AI rewrite disclosure+rate-limit, field validation, CTA picker for all industries, photo resize before upload. Full detail in `SESSION_HANDOFF.md`.
- [x] CI build check - Shawn added the 3 GitHub secrets, hit one real bug (workflow pulled the wrong Vercel environment), fixed, confirmed green via screenshot. Full 7-item launch punch list is now genuinely complete, not just shipped.
- [x] **Sentry + uptime monitor - SHIPPED.** Sentry SDK, env vars, and the Found HQ `/admin/health` page (uptime + open Sentry issues in one view) are all committed and live. Confirmed 2026-07-30.
- [x] **PostHog Phase 2 analytics - base SDK shipped 2026-07-30**, after a computer crash interrupted the prior session mid-setup. See `SESSION_HANDOFF.md`. Full funnel/attribution event instrumentation still needs its own session.
- [x] **3 pending clients - resolved 2026-07-29.** Shawn confirmed it was only ever the Edit My Site design/redesign work (now shipped and closed above). No other blocker exists.

---

## 2026-07-27 - Team Audit: Silent Save Failures + No-Confirm Deletes, Fixed

- [x] All Edit My Site save paths now check server-action results, roll back optimistic state on failure, and show a shared error toast instead of a false "Saved."
- [x] Confirm-before-delete sheet added for removing services, menu/product categories, and menu/product items - the three that destroy real owner content permanently with no undo.
- [x] Build passed.
- [ ] Shawn QA: verify error toast appears on a forced-failed save; verify confirm sheet blocks accidental deletes.

**Explicitly still open from the same audit, not forgotten:**
- AI rewrite falls back to generic copy silently on failure, no disclosure.
- No rate limit on AI rewrite calls.
- No email/phone/price format validation.
- No file-size check before photo upload.
- Zero accessibility labels in SiteEditor.tsx.
- Home's "Main Button" CTA picker only exists for food/wellness industries - silently missing for every other industry.

---

## 2026-07-27 - Section Nav Redesign + Tap-to-Edit Label Removed

- [x] Removed confusing "Tap to edit" label on the hub Pages section.
- [x] BackHeader: back-row + pill-strip collapsed into one row with a dropdown switcher (matches company-switcher pill/chevron style).
- [x] Build passed.
- [ ] Shawn mobile QA: hub reads cleanly without the label; dropdown switcher opens/jumps correctly on every Pages section.

**Explicitly deferred, not forgotten:** Shop/Services search + collapsed categories for scale - real feature work, needs its own scoped session. Flagged to Shawn to confirm whether this is actually what's blocking his 3 pending clients before prioritizing it.

---

## 2026-07-27 - Horizontal Overflow: Root-Caused For Real

- [x] Found the actual cause: bare `display: "grid"` (no `gridTemplateColumns`) sizes its implicit column to max-content, which ignores nowrap/ellipsis/overflow-hidden entirely. Long text (Home's supporting line, About's story, Featured Update body) blew the column hundreds of px past its container; the outer `overflow:hidden` just silently clipped it.
- [x] The pills row (yesterday's suspect) was not the cause - it's on every section but only Home/About had long enough text to trigger the real bug, which is why Contact/Shop/Services/Gallery were always fine.
- [x] Converted all 7 affected bare-grid wrappers to `flex`/`column`, matching Services' already-working pattern.
- [x] Verified with a direct DOM measurement at a real 390px width (iframe-based repro, not a screenshot guess): 5 overflowing elements before, 0 after.
- [x] Build passed.
- [ ] Shawn mobile QA: reload Home and About, confirm nothing is cut off this time.

---

## 2026-07-27 - Edit My Site Sections: Lateral Nav + Home-Matched Visual Treatment, needs Shawn's mobile QA

Follow-up team meeting (Jony/Steve leads) after Shawn flagged sections still felt "robotic" and lateral movement between sections required a hub detour. Full detail: `SESSION_HANDOFF.md`.

- [x] Sticky `BackHeader` on the 6 Pages sections now carries a horizontal jump row (Home/About/Contact/Shop-or-Menu/Services/Gallery) - no more hub detour to move between sections. Business Info/Domain intentionally excluded.
- [x] About and Contact now show a live-preview block (real current copy) above the edit controls, matching Home's pattern.
- [x] Shared `EditRow` component replaces the old "Change your story / Change page label / Change headline / Change supporting line" buttons with plain-noun labels + explicit green Edit pill, matching Home's row style.
- [x] Deliberately left Services/Shop/Gallery visual treatment as-is - they already show real content, not blank fields; they did get the lateral nav.
- [x] Build passes clean, `git diff --check` passed.
- [ ] **Shawn mobile QA (not done yet):** jump directly between all 6 Pages sections via the new pill row; confirm About/Contact preview blocks show real copy and Edit rows read as plain nouns; confirm saves still work.

---

## 2026-07-27 - Edit My Site Hub: Sticky Back Nav + Slim Site Link, needs Shawn's mobile QA

Fix for two issues Shawn found during his first mobile QA pass on the new hub (screenshots). Team-approved, built same day. Full detail: `SESSION_HANDOFF.md`.

- [x] `BackHeader` (used on every section: Home, About, Contact, Shop/Menu, Services, Gallery, Business Info, Domain) is now sticky under the main dashboard header instead of scrolling away.
- [x] Top "Lucky / lucky.foundco.app" row on the hub is now a slim text link instead of a full card.
- [x] Build passes clean, `git diff --check` passed.
- [ ] **Shawn mobile QA (not done yet):** Edit My Site top link reads as light text now, not a card. Open each section, scroll down, confirm the back bar stays pinned with no gap/overlap against the header.

---

## 2026-07-27 - Edit My Site Hub: BUILT, needs Shawn's mobile QA

Full team meeting held (Steve led - see `DESIGN_DECISIONS.md` [2026-07-27]), mockup reviewed and approved (Jony/Steve design pass, toggle concept cut after Shawn found it confusing), then built same day. Full detail: `CHANGELOG.md` "2026-07-27 - Edit My Site Hub Rebuild".

- [x] Three-tier hub: Pages (Home incl. Featured Update, About, Contact, Menu/Shop, Services, Gallery), Business Info (new - name/phone/email/city/state), Site-wide (Photo library links to `/photos`, Domain).
- [x] Business Info is a genuinely new feature - didn't exist before this. Saves on blur, no Save button.
- [x] All existing Edit My Site functionality preserved, just moved behind tile navigation instead of one scroll.
- [x] Build passes clean.
- [ ] **Shawn mobile QA (not done yet):** Dashboard -> More -> Edit My Site. Confirm hub loads, tiles work, back button returns cleanly, Business Info saves and persists, and every section still works exactly as before inside its new view.
- **Known follow-up, not done this pass:** per-page photo pickers (e.g. changing the About photo from inside About). Photo slot assignment stays consolidated under Home for now - see CHANGELOG for why.

---

## 2026-07-26 - Launch QA Update
- DONE: Rebuild Edit Website homepage/first-impression controls into explicit owner rows instead of hidden tap zones.
- NEXT QA: On mobile, open Dashboard > More > Edit My Site; confirm Homepage shows explicit rows for Headline, Supporting line, Main button, Short hook, and Header photo. Tap each text row, save, and confirm the sheet closes cleanly. Tap Header photo and confirm the picker opens.
## JULY 26 SITE EDITOR OWNER FLOW

- [x] Remove confusing top readiness cards from Edit My Site.
- [x] Replace Site Studio copy with direct owner-facing Edit website copy.
- [x] Make Homepage the first visible edit surface.
- [x] Rename lower editor sections into plain owner panels.
- [x] Production build passed.
- [ ] Shawn mobile QA: Lucky/tshirts > More > Edit My Site, confirm the top and section flow feel clearer.

---

## JULY 26 FEATURED UPDATE SMART COPY GUARD

- [x] Create shared Featured Update draft system.
- [x] Replace old generic filler in editor preview with smart draft copy.
- [x] Reuse the same smart copy on the public tenant site.
- [x] Add duplicate guard against hero/about/shop/menu copy.
- [x] Keep owner-edited copy unless blank/generic.
- [x] Production build passed.
- [ ] Shawn mobile QA across Lucky, Rosa's, Construction, and FRCC.

---
# TASKS.md - Found Co. / found-websites
### Active work board. Current session truth lives in `SESSION_HANDOFF.md`.
*Last updated: July 25, 2026*
*Current handoff: read `SESSION_HANDOFF.md` first for changed / open / test status.*

---

## ANALYTICS - Phase 1 SHIPPED July 20, 2026

Shawn asked for traffic/activity monitoring for marketing purposes. Scoped as two phases:
- **Phase 1 (SHIPPED):** Vercel Web Analytics on `foundco.app` only (not tenant sites, not dashboard/admin) - visitor counts, page views, referrers. Gated via a new `x-found-root-site` header set only by `middleware.ts` for root-domain requests. Not yet confirmed whether Vercel needs a one-time dashboard enable before data flows.
- **Phase 2 (SHIPPED 2026-07-30):** PostHog wired onto the root marketing site (`foundco.app` only, same scoping as Phase 1), pageview tracking live. Full funnel/attribution event instrumentation (visit -> onboarding start -> onboarding complete -> activation/paid, UTM campaign tracking) still needs its own session - only the base SDK + pageviews are in so far.

---

## CURRENT PHASE

**Phase 4: Customer Dashboard - ACTIVE**
**Add-On System: SHIPPED**
**Online Ordering Add-On: SHIPPED**
**Unified Product Catalog / Online Shop: SHIPPED July 16-17, Shawn confirmed live and tested**
**Plan Upgrade Flow (Stripe portal): SHIPPED July 15 - also resolved the plan-card savings display question**
**Live-mode Stripe Connect webhook: SHIPPED July 19 - closes the sandbox-only webhook gap flagged July 7**

*Note: this phase line was stale until July 20 - see "DOC GAP BACKFILL" below. Several major features (full catalog/shop rebuild, live payment webhook, plan upgrade flow) shipped July 13-20 without being logged here in real time.*

Online ordering flow live. Full product catalog/shop rebuilt and confirmed working by Shawn. Dashboard tab customization shipped. Next: finish the remaining launch-payment QA pass (see NOW #1) and the upsell banner.

---

## JULY 26 FEATURED UPDATE REDESIGN

- [x] Rename dashboard feature from Announcement to Featured Update.
- [x] Remove public Announcement label.
- [x] Replace boxed public card with full-width premium feature band.
- [x] Add industry-aware public labels/defaults.
- [x] Seed useful starter content when the owner turns the feature on.
- [x] Production build passed.
- [ ] Shawn mobile QA: toggle Lucky Featured Update off/on, refresh live site, and confirm the section appears below hero with the right feel.

---## JULY 26 LIVE ANNOUNCEMENT SCHEMA

- [x] Apply existing `048-site-announcements.sql` migration to live Supabase.
- [x] Confirm Lucky announcement fields are readable from live Supabase.
- [x] Confirm Lucky public page contains the announcement in live HTML.
- [ ] Shawn mobile QA: refresh Lucky live site and confirm the announcement is visible below the hero.

---
## JULY 26 ANNOUNCEMENT EDITOR

- [x] Clarify announcement editor controls: explicit preview, edit headline/message/button text, image, style, and destination controls.
- [x] Clean corrupted visible labels in the site editor.
- [x] Production build passed.
- [ ] Shawn mobile QA: Lucky > Edit My Site > Announcement, test on/off, copy edits, style variants, link destinations, and live preview.

---
## DOC GAP BACKFILL - July 20, 2026

Docs were not kept current July 13-20 (~80 commits, several major features). Reconstructed from `git log` and confirmed with Shawn. Full detail logged in `CHANGELOG.md` under matching dates. Summary of what changed status as a result:

- **Unified Product/Service Catalog** (see BACKLOG below) - was marked "not built yet, needs its own session." Actually shipped July 16-17 as an industry-aware catalog editor with variants/inventory, homepage showcase, and cart-sheet checkout. Shawn confirmed it's live and tested. Menu and product managers are dedicated (not yet confirmed whether estimates line items pull from the same catalog table - that unification may still be partial, needs a follow-up check).
- **Stripe Connect webhook** - live-mode signing secret added July 19 (`d9dbc68`). This was the last piece of the P0 launch gate flagged July 7. Shawn said mark it ready for QA.
- **Plan card savings display** (see BACKLOG below) - was "UNRESOLVED." The July 15 Stripe-portal plan-upgrade flow (`Add Found plan upgrade sheet`, `Route plan upgrades through Stripe portal`) resolved this per Shawn - removed from backlog, logged as a decision in `DECISIONS.md`.
- **Copy quality audit/repair system** - shipped July 13, applied to production copy in staged risk tiers (high-risk fixed first, then medium-risk, plus new faith-industry copy). Shawn confirmed it ran against real customer sites, not just test/audit mode.
- **Estimate payment fixes** (`Fix remaining balance estimate payments`, `Confirm estimate payment request sends`, etc., July 15) - may close part of the outstanding estimate/payment QA list below; not yet confirmed which specific test-list items this covers.
- Smaller undocumented fixes: dashboard badge clearing on view (July 18), payment receipt sender name showing the business instead of "Found" (July 19), black video thumbnails in Photos grid (July 19), mobile checkout sheet stabilization (July 17), 3-option add-to-project photo picker + zoom label/camera button fixes (July 20).

---

## JULY 14 DASHBOARD INTEGRITY TEST

- [x] Switch between tshirts, Tacos, Taco Shop, Construction, and Musician from one login. Shawn confirmed dashboard company switching works July 25.
- [x] Confirm Home greeting, top-right company picker, More plan card, bottom tabs, and page titles always show the same selected company. Shawn confirmed switching works July 25.
- [ ] Confirm Musician shows bookings/schedule language and no Orders tab.
- [ ] Confirm Construction still shows Estimates as the primary Business message.
- [ ] Confirm restaurants show Reservations/Orders based on available tools and do not fall back to generic Inquiries when using the Reservations tab.

---



## VIDEO UPLOAD SAVE FIX - COMPLETED July 19

- [x] Confirmed existing videos were missing from company_photos, not hidden by the Photos UI.
- [x] Added signed direct upload path for videos to avoid serverless body-size failures.
- [x] Made failed camera/library uploads visible to owners instead of silently disappearing.
- [x] Preserved album placement during upload record creation.
- [ ] Test on iPhone: record/upload short video, verify Photos -> Unsorted shows VIDEO badge, then heart/star it.

---
## CONTACT EDITING + VIDEO MEDIA - COMPLETED July 19

- [x] Add editable Contact Page copy fields in Edit My Site.
- [x] Add Contact as a named website media slot.
- [x] Allow Photos uploads to accept videos and show playable video previews/badges.
- [x] Let selected Header media render as a public muted looping hero video when the media is video.
- [ ] Later: owner-controlled hero motion setting for static / rotate-on-load / slideshow.

---
## NAMED SITE PHOTO SLOTS - COMPLETED July 18

- [x] Replace single header-only image picker with explicit Header, About, Visit / CTA, and Gallery slots.
- [x] Persist section assignments through existing company_photos.website_section values: hero, about, cta, and gallery.
- [x] Update public home/about/services templates so selected owner photos win before stock images.
- [x] Keep slideshow/random rotation out of this pass; motion needs a separate owner setting later.

## SITE HEADER PHOTO EDITING - COMPLETED July 18

- [x] Replace mystery hero thumbnails in Edit My Site with an explicit Header Photo control.
- [x] Sync selected owner photos to the public site through `website_config.hero_image_url` and `hero_images`.
- [x] Add a clear header-photo picker and remove action.
- [x] Keep Save/Cancel visible when editing headline/supporting copy on mobile.

---

## NOW (MAX 3)

**Full team audit re-run July 20, 2026 - see `LAUNCH_READINESS_AUDIT_2026-07-20.md`.** All 5 P0s from that audit are now fixed (list below, same day). Kept for history; the remaining 14 P1s from that audit are still open and are the next real priority list.

**All 5 P0s FIXED July 20, 2026:**
0. Payment trust bug - `accept-estimate` now requires and server-verifies the Stripe PaymentIntent before marking anything paid; webhook now also handles `estimate_balance`. **Test next:** run a real test-mode deposit payment and a real balance payment end to end.
1. Post-activation login handoff - `confirmActivation` now generates a real sign-in link and the activation redirect carries the owner's browser through it, landing them signed in on `/api/select-company` instead of a bare `/login` screen. **Test next:** run a full fresh onboarding -> activation and confirm you land in the dashboard already signed in, not at a login screen.
2. Sitemap/indexing - added a per-business `is_test` toggle (`/admin/businesses` -> Manage -> "Hide from search"), separate from `is_comp` billing status. Classified July 20: 36 of 37 companies are Shawn's own practice accounts and are now excluded from the sitemap and marked `noindex`; only Nereida's real salon stays indexable. Sitemap also now includes Found's own marketing/legal pages, which were previously missing entirely.
3. "Automatic review requests" claim - changed to "coming soon" everywhere it appeared (found-business plan page, More page plan cards) instead of building the feature, per Shawn.
4. Catalog editor mobile keyboard/scroll-lock bug - `CatalogManager.tsx`'s Add/Edit Item sheet now uses the same body-lock pattern as SiteEditor.


**Launch smoke checklist - July 25, 2026:**
- [x] Safari shop/cart/payment-start smoke passed.
- [x] Fresh signup/payment and polished site-live email passed in Spark and Apple Mail.
- [x] Dashboard company switching passed.
- [x] Public lead/inquiry notification passed: red dot appeared, lead was visible, and alert cleared.
- [x] Final quick receipt/payment email check after latest polish passed.
**Launch payment QA backfill - July 21, 2026:**
- [x] Fresh onboarding / live activation payment - Shawn confirmed this passed live; production companies under Shawn's test-owner emails now show active subscriptions and Stripe customer IDs. Activation/site-live email polish shipped July 25 and needs one Spark + Apple Mail visual retest before checklist #2 is closed completely.
- [x] Retail shop order payment - verified in production Supabase: Lucky (`lucky`) has a `shopping_order` lead for Shawn Lopez, created July 17, 2026, `payment_status: paid`, $1.00 subtotal, selected option `Size: XL`, Stripe PaymentIntent recorded.
- [x] Restaurant online order payment - verified in production Supabase: Rosa's Mexican Food (`rosas`) has paid `online_order` leads for Shawn Lopez, including July 18, 2026, $1.00 Carne Asada order, `status: closed`, `payment_status: paid`, Stripe PaymentIntent recorded.
- [x] Estimate deposit payment - verified in production Supabase: Blue Luna Events (`bluelunaevents`) has an accepted $1.00 estimate for Shawn Lopez, 50% deposit, `payment_status: deposit_paid`, `accepted_payment_choice: pay_now`, Stripe PaymentIntent recorded, deposit paid July 20, 2026.
- [x] Estimate final-balance payment - verified in production Supabase: Construction (`construction`) has a $1.09 estimate marked `payment_status: paid`, deposit paid July 16, 2026, final paid July 16, 2026, payment link timestamp recorded.
- [x] Pay-later estimate path - Shawn tested the current Construction pay-later flow. Dashboard showed the estimate as unpaid with `Payment request sent` and the balance still due, which is the expected accepted-but-not-paid state.
- [x] Connected-profile Found DB ledger audit - verified July 21 with a read-only production Supabase pass. Production has 6 Stripe Connect profiles: `bluelunaevents`, `construction`, `lucky`, `molcas-mexican`, `rosas`, and `tshirts`. Found DB payment evidence exists for 5 of 6; `tshirts` has Connect set up but no completed paid order/estimate payment evidence recorded.
- [x] T-Shirts connected-account payment proof - Shawn completed a live shop-order payment on `tshirts` with Shipping after Connect setup. Customer and owner emails were received; follow-up cleanup now formats fulfillment details clearly in receipts.
- [x] Paid-order receipt fulfillment details - shop and restaurant/menu receipts now show `Ship to` for shipping and `Pickup details` for pickup, using saved company location when available and a clear pickup-instructions fallback when not.
- [ ] Optional Stripe Dashboard reconciliation - local `.env.local` only exposed a test Stripe secret during Codex verification, so Stripe API could not read live connected-account PaymentIntents from this machine. Supabase production rows are verified; Stripe-side reconciliation should be checked in the Stripe Dashboard if Shawn wants a second ledger confirmation.

*Prior verdicts: `LAUNCH_READINESS_AUDIT_2026-07-09.md`, `LAUNCH_READINESS_AUDIT_2026-07-20.md`. **SUPERSEDED 2026-07-29: GO for open self-serve launch** - see `LAUNCH_READINESS_AUDIT_2026-07-29.md` and `DECISIONS.md`. All P0s from July 20 confirmed fixed; the July 20 "no-go" had simply never been updated in writing after that day's fixes shipped. P1 launch hardening attempted July 21; custom security headers were rolled back after iPhone Safari Stripe `inner.html` download prompts (root cause was eager Stripe.js prefetching, since fixed via lazy-loading - not the headers themselves, but treat header work here as high-risk going forward) and remain deliberately deferred post-launch. Rate limiting shipped July 21 (see below) - it is DONE, not remaining.*

## P1 CLEANUP STATUS - as of July 27, 2026 (consolidated, supersedes scattered mentions above)

From `LAUNCH_READINESS_AUDIT_2026-07-20.md`'s 14 P1s:
- [x] Rate limiting on public write routes - shipped July 21.
- [x] Homepage SEO metadata (canonical/OG/Twitter) - shipped, `src/app/page.tsx` + `HomeClient.tsx`.
- [x] Homepage CTA delay - shortened (was 3.3s, no skip path) and made tap-to-skip.
- [x] Shop page metadata - shipped, `[slug]/shop/page.tsx` + `[slug]/order/page.tsx`.
- [x] Shop/order checkout mobile keyboard bug - fixed, same `visualViewport` pattern as SiteEditor.
- [x] Resend module-level init in 3 files - moved inside each function.
- [x] **FIXED July 28** - comp-link secret decoupled from `ADMIN_KEY` into its own `COMP_LINK_SECRET`. Old comp links built with the admin key no longer work (intentional).
- [x] **PARTIALLY FIXED July 28** - CI build check added (`.github/workflows/build.yml`), runs `npm run build` on every push/PR. Still no automated tests. Workflow needs GitHub Actions secrets added by Shawn before it runs green - see top of this file.
- [ ] **Still open:** hero image optimization (still full-res PNGs, not WebP/AVIF).
- [ ] **Still open:** shop/online-order checkout has no webhook fallback if the tab closes right after a successful payment (the `/complete` routes themselves are solid; this is a missing safety net, not a broken primary path).
- [ ] **Still open, not urgent:** Stripe subscriber price audit (verify no Pro/Business subscribers were charged wrong price before the `activateActions.ts` fix) - read-only check, not yet done.
- [ ] **Still open, not urgent:** RLS policy verification on `estimates`/`addon_subscriptions`/`leads`/catalog `website_config` fields - only 3 migration files exist in source control despite far more live tables; needs a live Supabase check, not a code-review assumption.
- **Not a bug, a product decision:** "one catalog, three systems" (Estimates/Shop/Menu are still 3 separate data stores) - documented, not scheduled.

---

## P1 LAUNCH HARDENING - STARTED July 21, 2026

- [ ] Add browser security headers later; full header experiment was rolled back after iPhone Safari Stripe `inner.html` download prompts.
- [ ] Revisit CSP/Permissions-Policy after launch smoke testing; first attempt caused an iPhone Safari Stripe `inner.html` download prompt and was removed.
- [x] Add public write-route rate limiting / bot controls - launch in-process guard shipped July 21 across subscriber, booking, shop/order checkout, estimate, login-link/password-login, lead/reservation, and reply routes. Later optional upgrade: Supabase/edge-backed distributed ledger.
- [x] Full header rollback did not clear the iPhone Safari Stripe `inner.html` prompt; cause is not the launch header experiment.
- [x] Remove public preview-banner Stripe prefetch so Stripe.js is not downloaded while customers only browse inactive/unactivated public sites.
- [x] After first prefetch fix, normal Safari still showed the prompt while Firefox and Safari Private did not.
- [x] Remove module-level Stripe loading from `ActivateOverlay`; Stripe now loads only after a real activation client secret exists and the payment step renders.
- [x] Safari extensions and Hide IP Address were ruled out by Shawn; normal Safari still showed the prompt, Private Safari and Firefox did not.
- [x] Public shop/order Stripe isolation shipped: `ShopClient` and `OnlineOrderClient` no longer import Stripe at module load; Stripe Elements now live in lazy payment-only components.
- [x] Normal iPhone Safari shop smoke passed July 25: Shawn confirmed #1 on the launch checklist passed for Lucky/T-Shirts shop browsing/cart/payment-start; no Stripe `inner.html` download prompt reported.
- [x] Public write-route rate limiting / bot controls - shipped July 21 (see line above - this bullet was a stale duplicate, corrected July 27).

---

## JULY 6 SESSION - WHAT'S LEFT TO TEST

**Read `SESSION_HANDOFF.md` first. This section keeps the active July 6 live-verification gap visible.** All code is pushed to `main` and builds clean; this is purely the live-verification gap. Commits referenced below are on `main`.

1. **Camera black screen (`e9906d4`)** - if camera permission is blocked, confirm a clear guidance message appears (not a black screen), with iOS vs Android wording. Confirm normal camera flow still works on a device that has never been asked before.
2. **Company-switch speed (`c6b6b38`)** - switch between businesses on an account with 2+ companies, confirm it feels noticeably faster.
3. **Company-switch instant feedback (`1d55ed1`)** - confirm tapping a business highlights it green + shows a spinner immediately, and the other options dim/disable during the switch.
4. **Leads: Warm default removed + form-as-sheet (`161716f`)** - open the add-lead form on a temperature-based business: confirm no pill is pre-selected, Save stays disabled until one is picked, and the empty state never shows through/under the open form.
5. **Estimate Request guidance (`0e59182`)** - manually add a lead on an Estimate-Request business: confirm the added/create-estimate prompt appears and both buttons work. On an existing Estimate Request in the list, confirm Create Estimate shows directly on the row.

---
## LEADS/INQUIRIES AUDIT (July 5, 2026) - ALL 4 ITEMS RESOLVED (July 6)

**Read this first if you're picking this up.** Shawn reviewed live screenshots of the Blue Luna Events test customer/profile on `my.foundco.app` and flagged 4 things. Blue Luna Events is the account/slug Shawn created for testing; do not treat the word "Events" alone as the issue. Team discussed (Steve/Jony/Craig/Angela), all 4 items are now shipped Ã¢â‚¬â€ see notes below on how each was actually resolved.

### 1. "Inquiries" vs "Leads" labeling on the Blue Luna Events test profile - needs correction
- `src/lib/dashboard/typography.ts` -> `defaultFormIntentFor()` maps industries to an intent, which drives the page title/vocab (Leads/Estimates/Inquiries/Bookings/Reservations/Orders/Appointments).
- The live Blue Luna Events test profile was showing "inquiry" language on the Leads page. Shawn clarified that Blue Luna Events is the customer/profile name and slug used for testing; the note should not imply he was asking about generic "events" wording in isolation.
- Current code maps these industries to `"inquiry"` by default: `real_estate, events, event_planning, balloon_decor, creative_services, photography, education, professional_services, childcare, nonprofit`.
- **Team take:** audit the actual intent model and labels so a business on the Leads tool does not feel like it is in the wrong product. Do not blanket-flip all 9 industries without review, but Blue Luna Events should be checked as a real account/profile case.
- **IMPLEMENTED July 6:** Quote-first businesses use `Estimate Requests` as intake and keep `Estimates` as a separate priced document workflow. Blue Luna Events / balloon decor now follows this model by industry/sub-industry, not by business name or slug.
- **Shawn clarification:** Estimates/quotes are not the same thing as leads, inquiries, or bookings. Estimates are their own information pathway and should remain a separate tool/tab when the business needs to price work. A business can need both: one intake path for leads/bookings/inquiries and a separate estimates/quotes path for priced work.
- **Product implication:** Do not use one single intent value to decide everything. We need at least two separate decisions: (1) what the incoming customer/intake tab is called (`Leads`, `Inquiries`, `Bookings`, `Reservations`, `Orders`, `Appointments`), and (2) whether the business also gets an `Estimates`/quotes workflow as a distinct tool.

### 2. Temperature (Hot/Warm/Cold) silently defaults to "Warm" Ã¢â‚¬â€ FIXED July 6
- `src/app/dashboard/(app)/leads/page.tsx`: `newTemp` now starts `null`, resets to `null` on cancel/save. Save is disabled until a temperature is picked (for temp-based intents), with a quiet "Pick one to save." hint under the pills.
- Pushed in `161716f`.

### 3. Add-lead form pushes the empty state down instead of covering it Ã¢â‚¬â€ FIXED July 6
- Converted the inline `{showAdd && (...)}` card into a real slide-up sheet (scrim + fixed bottom sheet), matching the `IntentPickerSheet` pattern already used elsewhere in this exact file (`#101411` background, same radius/z-index language). No longer shares document flow with the empty state below it.
- Pushed in `161716f`.

### 4. Schedule page needs a calendar Ã¢â‚¬â€ FIXED July 6 (Codex)
- Codex rebuilt Schedule as its own session: tab order flipped to Calendar Ã¢â€ â€™ Bookings Ã¢â€ â€™ Hours (was Hours-first). Calendar shows a 7-day week strip with booking indicators. Hours redesigned into a read-first weekly summary (Open/Closed + times) with an explicit Edit mode, instead of a dense settings form by default.
- Not yet confirmed live by Shawn Ã¢â‚¬â€ see "JULY 6 Ã¢â‚¬â€ STILL TO TEST" below.

---

## RECENTLY COMPLETED (July 3, 2026 - Codex Session 4)
- Completed dashboard payment-state polish for estimates.
- Estimate cards now distinguish `Paid`, `Deposit paid`, and `Accepted, unpaid` instead of showing every won job as only `Accepted`.
- Accepted estimate detail now shows the payment state, total, accepted date, and the owner next action.
- Added owner-side `Send Payment Link` / `Resend Payment Link` for accepted-but-unpaid estimates with client email.
- Added dashboard API `payment_link` send mode; it emails a clean secure payment link and updates `payment_link_sent_at` without changing accepted status back to sent.
- Added timeline events for payment link sent, deposit paid, paid in full, and receipt sent.
- Verified with `cmd /c npm run build`.

---
## RECENTLY COMPLETED (July 3, 2026 Ã¢â‚¬â€ Claude Code session)
- Ã¢Å“â€¦ Estimate builder step pills Ã¢â‚¬â€ were hardcoded fake (`index === 0`), now real `IntersectionObserver` scroll-spy + tap-to-jump
- Ã¢Å“â€¦ Estimate builder card-stack removed Ã¢â‚¬â€ five sections now flow as one surface with hairline dividers, not five bordered boxes
- Ã¢Å“â€¦ FOUND wordmark Ã¢â‚¬â€ was hardcoded Arial in 12 places, now one shared `src/components/FoundWordmark.tsx` component
- Ã¢Å“â€¦ Sitewide font root cause Ã¢â‚¬â€ `globals.css` had dead `create-next-app` boilerplate (`body { font-family: Arial... }`, `--font-sans: var(--font-geist-sans)`) silently overriding the real Inter font loaded in `layout.tsx`. Removed both; `--font-sans` now points at `--font-inter`.
- Ã¢ÂÂ³ Not yet visually confirmed Ã¢â‚¬â€ see NOW #1
- Ã¢ÂÂ³ Gray status-bar band on estimate builder Ã¢â‚¬â€ suspected iOS Safari chrome, not app CSS. Needs Shawn to test via "Add to Home Screen" to confirm.

---

## RECENTLY COMPLETED (June 24, 2026 Ã¢â‚¬â€ Codex + Claude session)
- Ã¢Å“â€¦ Online ordering system Ã¢â‚¬â€ inline add-to-cart on public menu, Stripe checkout, paid order handler
- Ã¢Å“â€¦ Owner order email Ã¢â‚¬â€ itemized table, pickup time block, notes, customer contact
- Ã¢Å“â€¦ Customer confirmation email Ã¢â‚¬â€ order summary + business branding
- Ã¢Å“â€¦ `DashboardTabsManager.tsx` Ã¢â‚¬â€ owners reorder/choose bottom tabs from More tab
- Ã¢Å“â€¦ `DashboardNav.tsx` Ã¢â‚¬â€ dynamic tabs per industry + active add-ons (Orders, Reserve auto-appear)
- Ã¢Å“â€¦ Leads page `?view=orders` / `?view=reservations` filtering
- Ã¢Å“â€¦ `dashboard/layout.tsx` Ã¢â‚¬â€ fetches activeAddonSlugs server-side, passes to DashboardNav
- Ã¢Å“â€¦ CHANGELOG + TASKS updated

## RECENTLY COMPLETED (June 22-23, 2026 Ã¢â‚¬â€ add-on session)
- Ã¢Å“â€¦ 7 add-ons all live in Stripe Ã¢â‚¬â€ `addon_subscriptions` table, `addon_stripe_prices` table
- Ã¢Å“â€¦ Reservation system Ã¢â‚¬â€ `/[slug]/reserve` page + form + server action + emails
- Ã¢Å“â€¦ More page rewrite Ã¢â‚¬â€ plan features, Lock In My Rate button, plans link
- Ã¢Å“â€¦ Menu fallback Ã¢â‚¬â€ warm copy + Call Us button
- Ã¢Å“â€¦ Admin email preview Ã¢â‚¬â€ reservation tabs conditional on industry
- Ã¢Å“â€¦ Gallery vocab Ã¢â‚¬â€ `albumLabelFor` used everywhere
- Ã¢Å“â€¦ `custom_domain` ungated (was accidentally Pro+ only)

## RECENTLY COMPLETED (June 19Ã¢â‚¬â€œ20, 2026 Ã¢â‚¬â€ continuous session)
- Ã¢Å“â€¦ SiteEditor: all accent colors unified to Signal Green; progress bar removed from More plan card; "contact" Ã¢â€ â€™ "lead" on Leads
- Ã¢Å“â€¦ Migration-035 live Ã¢â‚¬â€ `photo_albums` table + `company_photos.album_id` column
- Ã¢Å“â€¦ Photos page full rewrite Ã¢â‚¬â€ date grouping headers, albums/projects tab, album detail view, share sheet
- Ã¢Å“â€¦ `/api/albums` route (GET/POST/DELETE with slug dedup)
- Ã¢Å“â€¦ `/api/company-slug` returns `{ slug, industry }`
- Ã¢Å“â€¦ Public album gallery page Ã¢â‚¬â€ `/[slug]/gallery/[album]/page.tsx`
- Ã¢Å“â€¦ `albumLabelFor(industry)` Ã¢â‚¬â€ 18-industry vocab map in `typography.ts`
- Ã¢Å“â€¦ `getCompany` Ã¢â‚¬â€ `industry_category` added to type + SELECT
- Ã¢Å“â€¦ Camera pre-flight Ã¢â‚¬â€ pre-fetched albums, instant sheet, project picker with horizontal tile scroll
- Ã¢Å“â€¦ Camera picker visual overhaul Ã¢â‚¬â€ 84px glowing hero circle, 72Ãƒâ€”72 color album tiles, Apple spring easing
- Ã¢Å“â€¦ "New" tab renamed "Unsorted"
- Ã¢Å“â€¦ Gallery integration Ã¢â‚¬â€ `company_photos.for_website` now appears on public `/[slug]/gallery` (dashboard photos Ã¢â€ â€™ site, gap closed)
- Ã¢Å“â€¦ Home redesign Ã¢â‚¬â€ 3 pure states (new lead hero / caught up momentum / welcome share), all stat chips + quick-action buttons removed
- Ã¢Å“â€¦ Photo curation Ã¢â‚¬â€ all 10 new industries approved by Shawn at `/admin/photos` (June 20, 2026) Ã¢â‚¬â€ ALL 22 industries complete
- Ã¢Å“â€¦ Plan gating Ã¢â‚¬â€ "Share with Client" locked to Pro; base plan sees UpgradeSheet with feature list + CTA to /more
- Ã¢Å“â€¦ Pro album-organized gallery Ã¢â‚¬â€ `/[slug]/gallery` shows album cover grid for Pro users; base plan flat grid unchanged
- Ã¢Å“â€¦ Lead auto-reply Ã¢â‚¬â€ confirmed live in `leads.ts`; no new work needed

---

## RECENTLY COMPLETED (June 19, 2026 Ã¢â‚¬â€ launch day session)
- Ã¢Å“â€¦ Full team audit (Jony + Steve co-lead) Ã¢â‚¬â€ P0/P1/P2 items identified and all approved by Shawn
- Ã¢Å“â€¦ Greeting Ã¢â€ â€™ `TYPE.largeTitle h1`; new lead Call button full-width green pill with glow
- Ã¢Å“â€¦ Welcome state added (isActive + 0 leads); caught-up state "View all Ã¢â€ â€™" link
- Ã¢Å“â€¦ Emoji temperature (Ã°Å¸â€Â¥Ã¢Å¡Â¡Ã¢Ââ€žÃ¯Â¸Â) Ã¢â€ â€™ geometric dot system; emoji photo flags Ã¢â€ â€™ SVG heart/star
- Ã¢Å“â€¦ Unread badge: 8px red dot on Leads tab (mobile + desktop) when newLeadCount > 0
- Ã¢Å“â€¦ Context-aware quick actions: 1-col (photo only) when new lead showing
- Ã¢Å“â€¦ `?upload=1` param Ã¢â€ â€™ auto-opens file input on Photos page (from sidebar Add Photo button)
- Ã¢Å“â€¦ Contacts page complete rewrite Ã¢â‚¬â€ all 20+ px violations fixed, FAB 44px, SVG empty state
- Ã¢Å“â€¦ More page: Found plan green, billing section removed, email row added, upgrade features rewritten
- Ã¢Å“â€¦ Banner condition fixed for canceled accounts; favicon 404 fixed in middleware
- Ã¢Å“â€¦ All px sizes Ã¢â€ â€™ rem; iOS HIG Dynamic Type ramp enforced sitewide
- Ã¢Å“â€¦ TypeScript Ã¢Å“â€¦ build Ã¢Å“â€¦ Ã¢â‚¬â€ committed `09f502b`

## RECENTLY COMPLETED (June 19, 2026 Ã¢â‚¬â€ typography session)
- Ã¢Å“â€¦ Typography system rolled out to all remaining dashboard pages Ã¢â‚¬â€ `SiteEditor.tsx`, `more/page.tsx`, `photos/page.tsx`. Commits: `f87c359`
- Ã¢Å“â€¦ Desktop sidebar layout Ã¢â‚¬â€ responsive 220px sidebar on Ã¢â€°Â¥ 768px, mobile bottom nav unchanged. Commits: `94d7db4`

## RECENTLY COMPLETED (June 18, 2026 session)
- Ã¢Å“â€¦ Remove trial from upgrade checkout Ã¢â‚¬â€ confirmed no `trial_period_days` in `more/actions.ts`
- Ã¢Å“â€¦ In-dashboard activation banner (white bar, green button, inline overlay Ã¢â‚¬â€ no black screen)
- Ã¢Å“â€¦ Lead/Contact detail sheets with full edit capability (PATCH /api/leads, updateContact action)
- Ã¢Å“â€¦ Home screen redesign (single decisive status card)
- Ã¢Å“â€¦ Shared typography system (Leads, Contacts, Home, DashboardNav)
- Ã¢Å“â€¦ Identity-based avatar colors (Apple Contacts style)
- Ã¢Å“â€¦ Bulk-fixed 14 companies with stale `plan: "found_pro"` Ã¢â€ â€™ `plan: "found"`

---

## CURRENT SESSION HANDOFF (July 1, 2026 Ã¢â‚¬â€ Claude Code)

### Shipped
- Business name step: name input only, no URL shown while typing
- Web address shown calmly after name is entered and verified available
- Ã¢â‚¬Å“Change my Found web address Ã¢â€ â€™Ã¢â‚¬Â link (opens SlugSheet, now using plain-language Ã¢â‚¬Å“web addressÃ¢â‚¬Â)
- Progress bar: thin Signal Green bar in header during questions phase
- Bookings route Resend init moved inside POST handler (local build fix)
- Commit: `b3c5791`
- Drawer modal polish: gap fixed, Dynamic Island dark, keyboard awareness, double safe-area padding removed, progress bar removed
- Commit: `d73ac49`
- Typeform-style step animations: title wave 1 Ã¢â€ â€™ inputs wave 2 (90ms stagger), spring easing, 44px travel
- Contact step: email reveals progressively after 10-digit phone Ã¢â‚¬â€ keyboard/scroll problem gone
- Commit: pending

### Decisions
- Owners type the business name. Found generates the web address. They see it after, not during.
- `company.name` and `company.slug` are separate and always were. Now the UI reflects that.
- Always say Ã¢â‚¬Å“Found web addressÃ¢â‚¬Â Ã¢â‚¬â€ never Ã¢â‚¬Å“slug,Ã¢â‚¬Â never Ã¢â‚¬Å“URL,Ã¢â‚¬Â never Ã¢â‚¬Å“addressÃ¢â‚¬Â alone.

### Must Test Next
- Onboarding on mobile: type name Ã¢â€ â€™ see web address appear calmly below Ã¢â€ â€™ tap Ã¢â‚¬Å“Change my Found web addressÃ¢â‚¬Â Ã¢â€ â€™ SlugSheet language is correct Ã¢â€ â€™ slug conflict flow still works
- Progress bar grows correctly through all question steps
- Found Business full E2E flow (carry from last session)
- Display-name prompt save closes and does not return (carry from last session)

---


### ESTIMATOR BUILDER TEAM RESET (July 2, 2026)

Problem Shawn identified during testing:
- The builder feels like filling out a database, not running a business tool.
- The visual hierarchy is weak; the eye has no clear path.
- The bottom sheet sits over Found branding and feels like an overlay, not the actual work surface.
- Line items feel like spreadsheet rows.
- Internal payment setup issues must never be visible to clients.

Team-approved redesign direction:
- Full-screen mobile-first estimator surface, starting directly under phone/browser chrome.
- Workflow: Customer -> Job -> Work -> Price -> Review.
- Work item composer should be guided: describe work, choose flat price or quantity/rate, then price it.
- Unit is optional and contextual, not a required-looking database field.
- My Services should feel like quick reusable work, not a rate-sheet database.
- Public client page never says Stripe/payments are not set up. Owner dashboard handles setup warnings.

Do not continue patching random fields before this plan is implemented.

## ESTIMATES REBUILD HANDOFF (July 2, 2026)

### Product Goal
The estimate page is the decision moment. Found should get the customer from "yes" to payment while the emotion is still warm. Do not force the standard estimate -> separate invoice -> later payment pathway unless the customer truly needs it.

### Current State
- Built: public estimate page, print/PDF page, decline flow, expiration, sequential estimate numbers, default tax, lead/client autocomplete, Google Places proxy, embedded Stripe Payment Element, pay-now/deposit flow, quiet pay-later acceptance, payment-link email, customer receipt email, owner notification, and webhook backup for paid deposits.
- Missing: dashboard polish for `Accepted, unpaid` / `Deposit paid` / `Paid`, owner resend payment link, manual QA with Stripe test mode, invoice mode, and AI line-item generation.
- Completed cleanup: builder split client fields now persist through estimate create/update APIs.

### Session 3 - Modern Accept & Pay (Code Implemented, Needs Migration + QA)
- Done: persist split client fields end to end.
- Done in code and database: payment status fields for `unpaid`, `deposit_paid`, `paid`, accepted payment choice, pay-later time, payment-link sent time, paid time, and receipt sent time. Migration 046 was applied to Supabase on July 2, 2026 and verified against `information_schema.columns`.
- Done: primary CTA on public estimate is `Accept & Pay Deposit` or `Accept & Pay Now`.
- Done: embedded Stripe Payment Element uses Stripe automatic payment methods so wallet eligibility can surface Apple Pay, Google Pay, and card where available.
- Done: on payment success, mark accepted and paid/deposit-paid, show a human success state, email receipt/confirmation to customer, notify owner. Webhook fallback mirrors this path.

### Session 4 - Pay Later Without Making It The Default
- Done: quiet secondary text link `Accept now, pay later` exists under the main payment CTA.
- Done: pay-later marks estimate accepted/unpaid and sends the customer a payment-link email.
- Done: public estimate page remains payable after accepted/unpaid until paid.
- Dashboard shows `Accepted, unpaid` and lets owner resend payment link.
- Keep invoice language as a fallback/admin convenience, not the default customer path.

### Session 5 - AI Estimate Builder
- Owner describes the job in natural language.
- Found drafts line items from My Services and, later, the unified catalog.
- Suggested quantities, units, descriptions, and prices are editable.
- AI-generated items are marked internally.
- Owner must review and send manually.

### Test After Each Estimate Session
1. Run `cmd /c npm run build` and confirm TypeScript plus page generation pass.
2. Create a new estimate in the dashboard with first name, last name, email, phone, property/job address, tax, and at least two line items.
3. Save, reopen, and confirm client split fields, totals, tax, deposit amount, and line items persisted.
4. Open the public `/q/[id]` page on mobile width and desktop width.
5. Test primary pay path in Stripe test mode: `Accept & Pay Deposit` or `Accept & Pay Now`, complete payment, confirm success state, customer receipt email, owner email, and public page no longer allows decline.
6. Test secondary path on a fresh estimate: `Accept now, pay later`, confirm accepted/unpaid state, customer payment-link email, owner accepted email, and same public page still lets the customer pay.
7. Check dashboard list/detail status labels for the touched estimate: draft/sent, accepted unpaid, deposit paid, paid, declined, expired as applicable.
8. Run `git diff --check` and record the exact test result in `CHANGELOG.md` before ending the session.
### Later - Invoice Mode / POS-Lite
- Add invoice mode as a sibling inside the same tool: `Estimates | Invoices` or `New Estimate / New Invoice`.
- Invoice means the work was verbally agreed/done and the owner needs payment now.
- Reuse the same client, line-item, tax, payment, receipt, and email engine.
- Do not build a separate POS system yet. Future simple language: `Send Invoice`, `Collect Payment`, `Take Payment Now`.

## BACKLOG

### Add-Ons & Monetization
- ~~Plan card savings display~~ - resolved July 15 via the Stripe-portal plan upgrade flow. See `DECISIONS.md`.
- Upsell banner Ã¢â‚¬â€ not built; planned as next after June 22
- Stripe custom payment form Ã¢â‚¬â€ Option B approved (in-app Stripe Elements), not built
- ~~Menu add-on gating~~ - resolved 2026-07-29: `menu_display` was never actually sellable (not in `ALL_ADDONS`, zero purchases ever) and the real menu page never checked it. Removed the dead flag entirely rather than gate something never sold. Menu display is free by design; only `online_ordering` (checkout on top of it) is a real paid capability, and that is correctly gated. See `SESSION_HANDOFF.md`.
- ~~Food CTA bug~~ - not a bug, correct by design now that `menu_display` is gone. "View Our Menu" showing unconditionally is intended.
- Stripe subscriber audit Ã¢â‚¬â€ verify no Pro/Business subscribers charged wrong price before activateActions.ts fix

### Dashboard
- Auto-reply message Ã¢â‚¬â€ owner writes it once during onboarding/settings, Found sends it to every new lead via Resend
- Manual lead follow-up sequence Ã¢â‚¬â€ one toggle: "Follow up automatically if I don't reply in 24 hours"
- Business card scanner Ã¢â‚¬â€ camera Ã¢â€ â€™ OCR Ã¢â€ â€™ pre-fill lead or contact form
- ~~Dashboard home/overview for desktop (sidebar nav, two-column leads/inbox)~~ Ã¢â‚¬â€ sidebar shipped June 19
- Real-time lead notifications (push notification when new lead arrives)
- Contacts tags Ã¢â‚¬â€ allow custom tags beyond the preset 5
- Photo Before & After social post creator

### Site
- Hero photo also syncs to `website_config.hero_image_url` for layouts that read it
- Photo social export Ã¢â‚¬â€ format with brand typography, save to camera roll
- Color/theme picker (Pro feature)
- Logo upload

### Platform
- Favicon 404 Ã¢â‚¬â€ all client sites throw a 404 for `/favicon.svg`. Noisy in logs, bad for SEO. Not urgent enough for NOW slot but still unresolved.
- Photo curation for 10 new industries at `/admin/photos`
- Remove debug `[Activate]` console logs
- ~~VERCEL_API_TOKEN + VERCEL_PROJECT_ID for connect-domain feature~~ - resolved 2026-07-30: both confirmed live in Vercel production env.
- ~~Custom domain flow end-to-end test~~ - resolved 2026-07-30: verified live against the real Vercel Domains API (add/check/remove round-trip). Also un-gated the flow (was still Pro-only, stale since custom_domain was made free on every plan in June) and removed a dead duplicate implementation. **Caveat added same day:** that round-trip used `example.com`, which can never pass Vercel's real ownership check - it proved the API plumbing worked, not that the reported "Live" status was trustworthy. See the false-"Live" bug entry directly below.
- ~~False "Live" domain status~~ - resolved 2026-07-30: Found only checked Vercel's domain-ownership signal, never its separate DNS-config-correctness signal, so untouched domains could read "Live" within moments of being typed in. Team-reviewed (Shawn-convened, Steve leading), fixed - both signals now required, fails closed on errors, 3-check grace window before showing a "records look wrong" message. See `SESSION_HANDOFF.md` and `DECISIONS.md` [2026-07-30].
- ~~Custom domains 404'd for real~~ - resolved 2026-07-31, second and more serious domain bug found same session: `getCompanyByDomain()`'s Supabase query didn't actually restrict results by domain (missing `!inner` on an embedded-resource filter), so it never worked once a second active company existed - unrelated to the dashboard-status bug above. Fixed, migration added (unique constraint on `custom_domain`), standalone regression script added (`scripts/verify-domain-lookup.mjs`, no test framework exists yet), verified live end-to-end against `mambostudio.app`. See `SESSION_HANDOFF.md` and `DECISIONS.md` [2026-07-31].
- **No test framework in this repo** - noted while fixing the above. `npm run build`/manual QA/standalone verification scripts are the only checks today. Worth a real scoping conversation (vitest vs jest, CI integration) when there's time - not decided or started.
- **Registrar recommendation copy** - SHIPPED 2026-07-30. GoDaddy + Namecheap only, no 3rd forced pick. See `DECISIONS.md`.
- **Domain registrar auto-setup** - the GoDaddy scoped-token path was built, then REVERTED 2026-07-30: Shawn correctly rejected it as unusable by real non-technical owners ("my business owners are not developers"). Real team meeting held (Shawn-convened, Steve leading, full roster) - conclusion: hold all new automation, no data yet showing it's the actual blocker. **Instead SHIPPED 2026-07-30:** manual DNS flow improvements - plain-English explanation, replace-not-duplicate warning, direct GoDaddy/Namecheap DNS-settings links, explicit "Done - I added these records" confirmation step. See `SESSION_HANDOFF.md` for full detail.
- **Longer-term, not started:** Domain Connect (true one-click, no-token UX) - Craig owns submitting the template + emailing GoDaddy, 2-week check-in committed. Entri Connect (paid, $3-9K+/year) explicitly tabled until real customer count justifies the cost. Instrumenting the manual flow to see if domain-connection is actually a drop-off point - not done, should happen before spending on either option above.
- **Resend module-level init cleanup** Ã¢â‚¬â€ `app/actions/reply.ts`, `app/actions/leads.ts`, `app/onboarding/actions.ts` all init `new Resend(...)` at module level (same pattern that broke the bookings route). Low risk since these are server actions, not route handlers, but should be moved inside each function as a housekeeping pass.

### Unified Product/Service Catalog Ã¢â‚¬â€ Cross-System Data Sharing
**STATUS UPDATE July 20, 2026: shipped July 16-17, confirmed live and tested by Shawn.** Industry-aware catalog editor, variants/inventory controls, homepage catalog showcase, and cart-sheet checkout are built (commits 66877a8 through 27c48d6). Dedicated menu and products managers exist. **Not yet confirmed:** whether Estimates line items pull from this same catalog table, or whether that integration is still a separate future step. Verify before assuming full cross-system sharing is done.

**Vision:** One catalog, three systems. A business enters their products/services/prices once and that data flows into:
- **Online store** (sell products by card)
- **Online ordering** (menu items, catering packages)
- **Estimates** (line items pulled from catalog)
- **Eventually: invoices** (same items, same prices)

**Use cases that drove this:**
- Tire shop sells tires online + wants to pull tire prices into estimates
- Auto mechanic has service prices in estimates + wants them in the store
- Caterer uses online ordering for regular orders + needs same menu items for party/event estimates
- Restaurant with online ordering wants to create catering estimates using the same menu data

**Architectural note:** The current rate sheet (estimate add-on), online store products, and menu items are THREE separate data stores with no connection. The rebuild should unify them into a single `company_catalog` table:
- `id`, `company_id`, `name`, `description`, `price`, `unit`, `category`, `available_in` (array: store | ordering | estimates)
- Each system reads from the same table, filtered by `available_in`
- Owner manages one list, controls where each item appears

**When to build:** Needs its own dedicated session. Prerequisite for Session 2 of estimates rebuild (service catalog feature). Also blocks the online store and ordering system from feeling connected.

### New Industry Photo Curation
- Curate Pexels photos for 3 new industries: `print_signage`, `tech_repair`, `transportation`
- Team selects, Shawn approves via `/admin/photos` Ã¢â‚¬â€ same process as existing 22 industries
- Needed before these industries can show real stock photos to new owners

### Decisions needed
- Portal name Ã¢â‚¬â€ "Found Studio" proposed, needs Steve/team sign-off
- Inbox tab Ã¢â‚¬â€ currently redirects to Leads. Should it become a full conversation thread view?
- Social posting Ã¢â‚¬â€ direct API vs save to camera roll (locked: camera roll for launch)

### Schedule QA note - July 6, 2026
- Verify sticky Calendar / Bookings / Hours tabs on mobile Safari.
- Verify Calendar empty state says `No bookings this week`.
- Verify Bookings empty state says `No booking history yet`.
- Verify Hours shows a separated Weekly hours summary and `Save Changes` only when editing or unsaved changes exist.

### Launch Addition - Site Announcements / Promotions (July 25, 2026)
- Built one configurable announcement/promotion block for customer websites.
- Owners can enable it from Edit My Site, customize headline/body/button/link/style, and optionally assign a promotion image.
- Public layouts now render it below the hero across all primary templates.
- Use case: RC Bicycles/back-to-school sale and any owner needing a current announcement without making the site look hacked together.
- Still needs live Supabase migration application if deployment does not auto-run migrations.
- QA: turn on announcement for one retail/bike-style site, one restaurant/menu site, and one service site; confirm each CTA lands correctly.
### Announcement QA Fix - July 26, 2026
- Lucky/apparel announcement default corrected from bike-school copy to generic shop copy.
- Announcement style selector contrast corrected for readable editor preview.
- QA needed after deploy: Lucky announcement default + Light/Dark/Default readability.
### Edit Site Slate QA - July 26, 2026
- [ ] Owner QA: Edit My Site opens with Site Studio and readiness cards.
- [ ] Owner QA: readiness cards jump to the right sections.
- [ ] Owner QA: no confusing "tap to edit" wording remains in the main edit slate.
- [ ] Owner QA: photo/gallery guidance makes stock vs owner photos understandable.
- [ ] Owner QA: Custom Domain reads as a launch trust step.

### Photos Page QA - August 8, 2026
- [ ] Owner QA: Heart adds/removes a photo from Favorites only.
- [ ] Owner QA: Gallery adds/removes a photo from the public gallery/New Arrivals area.
- [ ] Owner QA: Add to Site only shows specific page photo destinations.
- [ ] Owner QA: Featured Update is managed from Edit Website, not Photos.
- [ ] Owner QA: Deleted test photos do not remain on the public Gallery page.

### Photos + Jobs QA - August 9, 2026
- [ ] Owner QA: Photos opens without corrupted `Loading...` text or mojibake.
- [ ] Owner QA: All Photos, Gallery, and Jobs tabs keep the dark Found photo-workspace feel.
- [ ] Owner QA: The filter opens as a compact dark popover near the filter button.
- [ ] Owner QA: Heart only controls Favorites.
- [ ] Owner QA: Gallery icon only controls public website gallery/New Arrivals.
- [ ] Owner QA: `Use on page` only opens page/section photo placement choices.
- [ ] Owner QA: Service companies see `Jobs`, not `Albums` or `Projects`.
- [ ] Owner QA: Jobs tab label never flashes `Projects` on load.
- [ ] Owner QA: New Job form asks for job name first, then customer name, address, phone, and email.
- [ ] Owner QA: Job names display in title case in the Jobs list and job detail.
- [ ] Owner QA: Jobs list gives enough context to distinguish repeat jobs, such as customer name and/or address.
- [ ] Owner QA: Job detail has more breathing room than the normal photo grid and feels like its own workspace.
- [ ] Owner QA: Shared job link opens the public branded job page instead of the Found 404.
- [ ] Owner QA: Public shared job page does not show a duplicate business-name eyebrow above the job title.
- [ ] Owner QA: Public shared job page hides street address by default.
- [ ] Owner QA: Public shared job photos open in the black full-screen viewer.
- [ ] Owner QA: iMessage/Facebook preview uses the job photo/logo OG image and does not show customer name/address inside the image.

### Active Pipeline - Service Industry Jobs
- [x] Connect Jobs to Estimates: create estimate from a job and attach/create job from an estimate. Estimate->job direction shipped first (picker/create UI in the estimate builder and detail sheet); job->estimate direction was actually missing until 2026-08-10 (Shawn caught it by asking) - now a real "Create Estimate" button + linked-estimates list live on the Job screen itself.
- [x] Worker role: camera/job capture only by default. Shipped - `company_members`/`getCompanyRole()`, DashboardNav restricts workers to Photos + More only.
- [x] Make `Ask about this job` open a job-aware contact form instead of a generic contact page. Shipped - `JobLeadCapture` component on the public job/gallery album page.
- [x] Cover photo selector for each Job. Shipped 2026-08-10 - "Set as Cover" button in the photo viewer (job photos only, replaces the Add-to-Site slot); `photo_albums.cover_photo_id` was already in the schema but unused, now actually read/written by the dashboard job list, job detail cover fallback, and the public Pro gallery list (all three previously computed "most recent photo" independently).
- [x] Photo notes inside Jobs. Shipped 2026-08-10 - tap-to-edit caption row in the photo viewer, job photos only. New `company_photos.note` column.
- [x] Job-level notes or scope summary. Shipped 2026-08-10 - `JobNotesEditor` on the job detail header (tap-to-edit card, same pattern as the customer-details editor). New `photo_albums.notes` column.
- [x] Add an owner-facing privacy toggle for customer name/street address on the shared job link. Shipped 2026-08-10, scoped to address only (customer name was already intentionally shown) - checkbox in Job Details, off by default. New `photo_albums.show_address_public` column.
- [ ] Owner-controlled worker permissions for estimates, publishing website photos, and broader dashboard access (only the default camera-only worker role exists - no per-worker granular toggle yet). Deliberately kept out of this round - team called this its own security-reviewed cycle, not bundled with the CRUD work above.
- [ ] Search/filter Jobs by customer, address, worker, date, and status.
- [ ] Search/filter Photos by job, worker/uploader, favorites, on-site, and not-on-site.

### Active Pipeline - Email Marketing
- [ ] Email dashboard should show who is on the list, not only subscriber count.
- [ ] Rename `Share QR` to `Download QR code` unless actual QR sharing is implemented.
- [ ] Keep `Share Link` for sending the signup URL.
- [ ] Upgrade campaign templates from plain text to branded, premium email layouts.

### Active Pipeline - Menu / Ordering
- [ ] Menu editor should scale cleanly for 30-50+ items.
- [ ] Add search/collapsible categories for long menus.
- [ ] Keep money formatting consistent across menus, carts, and ordering: `$1.00`, not `1`.
- [ ] Missing product/menu photos need a premium fallback that does not look fake or cheap.

### PWA App Icon QA - August 17, 2026
- [ ] After deploy, delete the old Found home-screen icon on iPhone and re-add from Safari at `https://my.foundco.app`.
- [ ] Confirm the icon is a readable single Found-style `F`, not a blank square and not the full tiny wordmark.
- [ ] Confirm the text label under the iPhone icon reads `FOUND`.
- [x] Add the Found black/green centered launch loader for dashboard/PWA startup.
- [x] Remove the older dashboard wireframe/skeleton loader from startup-facing Photos, Leads, Contacts, and Estimates fetches.
- [ ] After deploy, fully close and reopen the iPhone PWA and confirm the brief wait shows the centered green spinner instead of a white flash or wireframe `Loading` skeleton.
