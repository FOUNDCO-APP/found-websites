## December 12, 2026 — FoundCo permanent prices and app-store payments (Approved)

### [2026-12-14] Full-screen photo is native in the FoundCo app; Use on Page is a full-screen page
Approved by Shawn after his build 115 recordings. In the app, a photo opened from the native grid uses a native full-screen viewer (grid visible behind on swipe down, flies back into its square, native video). The page keeps doing the actions. Use on Page follows the Dec 11 rule: a full-screen page with a back arrow, never a slide-up, everywhere (app, website, PWA). The pinch zooms the whole grid and crossfades between sizes; it never shows gaps.

## [2026-12-14] Photos grid is native in the FoundCo app
Shawn approved using Apple's UICollectionView for the Photos grid in the iPhone app instead of polishing the web grid. Focus is the native app and Apple quality; the PWA is no longer the priority. Website keeps the web grid.

## [2026-12-12] Deleting a business vs. deleting the account
Approved by Shawn. Owners with many businesses must be able to delete one without touching the rest. Business Info offers "Delete {business}" (that business only, login stays) as the main action, and a quieter "Delete my whole account" (Apple 5.1.1(v)) that warns with the business count and requires typing that number. Each deleted business is restorable for 30 days.

Shawn approved after visible team rounds (role views written by one assistant):
- Permanent prices: Starter $29, Pro $49, Business $79 per month. Team vote 7-1 (Jony preferred $39/$69/$99); repeated against website builders only, 6-1-1. The four current clients keep their founding prices.
- Same prices everywhere: website, Apple app and Android app (vote 7-1; Priya would charge more in the apps). Found accepts Apple/Google's 15% on owners who subscribe through the stores; revisit only if most signups come through the stores.
- Payment direction: offer both. Inside the apps, an "Activate on foundco.app" button (allowed on the US storefront) plus Apple in-app purchase as a second choice. Customer payments for real-world work (estimates, deposits, shop orders) stay on Stripe.
- Proposed plan limits (not yet approved in detail): texts 50/250/750, marketing emails 0/1,000/5,000, storage 10/50/200 GB; lead alerts, receipts and login emails never limited; warning at 80%; add-on packs.
- Not yet done: new Stripe prices, site/app price copy, Apple in-app purchase, limits and add-ons. Each needs its own build plan.

## December 12, 2026 — Industry words stay; every business gets the full customer workflow (Approved)

Shawn approved after the team round:
- Keep the industry-aware folder word (Jobs for trades/HVAC/plumbing, Projects for audio/visual and home & property, Shoots for photographers, Events for balloon/event businesses, etc.). Use that one word consistently on every screen for that business.
- Every business gets the same full customer workflow (customer name/contact/address, photos, notes with measurements, estimate, share with customer), no matter what its folder is called. Previously only "Job"/"Project" businesses got it. Example: a balloon decorator quotes like a contractor: customer name, photos of the wall/location, measurements.
- Still open: the redesign of Home, the project list and the project page (team split on the Home tile and on where the next-step button sits).

## December 5, 2026 — Emergency security containment (Approved)

Shawn authorized emergency containment and fixes, explicitly requiring all businesses owned by his personal account to be private and customer spam protection strengthened. Seven test flags corrected; no customer records deleted. Public lookup and lead/reservation guards reject test flags and test account kind; shared email guard blocks test lead/reservation automation. Direct main commits under emergency authorization without normal independent review; deployment and regression verification remain mandatory. Turnstile and durable rate limiting are proposed, not yet implemented. No paid service or customer communication authorized here.

## November 22, 2026 - Anchored Automatic Retry And Private Wait Diagnostics (Approved)

Shawn's explicit Push authorizes publication; app e588d10 is live with Vercel
READY/exactSHA and read-only checks verified. Actual phone acceptance remains open.

Shawn approves the independently reviewed correction after home-WiFi field feedback,
and supplies prior weak Mexico carrier context. Count time closed/offline toward
the existing capture cycle; an aged start must not impose a new15minute penalty.
At most4attempts per durable15minute cycle; keep actual future deadlines, shared
context bounds, account checks, originals and ownership protection. A fourth
retryable failure schedules no earlier than the anchored cycle end and existing
backoff/provider guidance. Expired cycles may attempt in the same pump; no infinite
reset by reopening. Existing old-client future cooldowns remain honored.

Add bounded, strictly whitelisted private wait diagnostics through existing Sentry,
not new owner-facing controls/banners. Reasons/counts/bounded remaining seconds/
normalized category/ownership only; no media, hashes, IDs, customer details, URLs,
provider messages or credentials. Native filesystem/background transfer remains a
separate reviewed scope. App Store packaging alone does not confer native recovery.

## November 22, 2026 - Media Integrity Before Encoding Tuning (Approved)

Publication approved by Shawn's explicit Push instruction; appdcf7abd released,
VercelREADY/exactSHA and read-only live checks verified. Physical device and
compression default acceptance remain separate; see newest SESSION_HANDOFF.

Shawn approved the visible engineering/design recommendation: qualify reliable
device storage first, then measure automatic compression without sacrificing job
detail. Keep originals and account isolation. New payloads use immutable binary
bytes with separate mutable metadata and fresh committed readback/checksum;
legacy conversion is additive/verified before its atomic switch, not storage
clearing. Existing database version remains2; older tabs keep their legacy work
but cannot see new-format captures. Actual iPhone/Safari qualification remains
required; desktop browser proof does not establish a universal Safari fix.
Encoding measurements are approved, not an unmeasured quality reduction or
recompression of existing originals. Final tested release publication is separate.

## November 22, 2026 - Status And Portrait Follow-Up Approved

Shawn approved both visible-review corrections after actual iPhone feedback:
replace floating saved messages with one inline owner/expiring acknowledgments
while keeping pending originals reachable; remove capability-based landscape
substitution and verify delivered preview/decoded playback aspect before claiming
orientation. Preserve originals and existing recovery/auth/transport contracts.
No canvas transformation or guessed upright-content verification. Physical iPhone
acceptance remains open; prepared release requires final publication approval.

## November 21, 2026 - Measured Media And Resumable Transfer (Approved)

Shawn approved preparing explicit video settings and resumable uploads alongside
the camera layout refinement. Starting field profile: ideal1080p/30fps, requested
5Mbps video/128kbps audio; browsers may differ. Retain sanitized local measurements,
actual recorder/chunk MIME, high-detail still ideals and existing original files.
Unknown nonempty recordings retain raw device bytes rather than guessing a format.
Queue videos and photos >=4MiB use direct signed TUS; small photos/legacy callers
retain compatible paths. 4MiB avoids Vercel multipart overhead below4.5MB.
Use pinned tus-js-client4.3.1, 6MiB chunks, no upsert, bounded outer retries, scoped
credential-free resume metadata, fresh capabilities and cloud confirmation before
local cleanup. Correct signed endpoint is /storage/v1/upload/resumable/sign, per
official signed example; unsigned endpoint failed actual storage verification.
No new service, schema migration, billing or paid settings change. Prepare/test
and show final independent results before publishing; physical iPhone remains open.

## November 21, 2026 - Device Save And Automatic Upload Approved

Compatibility detail: new device-queue clients always send expected account and
company; server rejects explicit mismatches before storage and authenticates every
request. Already-open87c clients lack the account field, so absence remains legacy-
compatible rather than rejecting their uploads. Stable-ID company binding stays
mandatory. Actual old-helper tests protect this contract. Do not confuse optional
legacy metadata with authorization: current server identity/company grants access.

After visible Jony-led/Steve-co-led product review and independent engineering
recommendation, Shawn approved verified device storage for photos/videos with
automatic foreground upload/reopening recovery, account isolation and storage-full
handling. Owners capture; Found manages saving/uploading. Local-save and cloud-
upload states must be distinct and truthful. Retain stable IDs, reconcile before
retry, bound attempts and preserve pending originals on logout. Browser storage
is not permanent backup. Native background transfer is separate, not promised.

## November 21, 2026 - Compact Upload Design Correction Approved

Shawn approved replacing the rejected large upload box with compact status,
removing Hide/Dismiss buttons and placing recovery with the affected capture.
Jony leads the Apple-inspired design review; Steve co-leads. This is UI scope only:
preserve retained-session retry, company binding, close warnings and duplicate
prevention. Video transport remains unresolved; no speculative transport repair
or diagnostic-upload/data changes authorized by this design approval.

## November 21, 2026 - Team Review Leadership Clarified

Shawn explicitly states Jony Ive leads the Apple-inspired team and Steve Jobs
co-leads. Apply those AI review roles with actual visible independent review;
engineering supports their design/product discussion. Shawn remains the only human
and implementation authority. This does not authorize pretending the real people
participate or fabricating dialogue. Current camera banner is rejected and iPhone
video acceptance remains open despite automated test passes.

## November 21, 2026 - Shared Weak-Signal Camera Repair Approved

After two independent AI engineering/design reviews visible in chat, Shawn
approved accurate photo/video status, separated permission errors, patient slow
uploads with bounded stalled-request handling, and retained-session duplicate-safe
Retry. All industries/plans share the repair. Use existing company_photos UUID
primary key for idempotency, never overwrite on collision, bind captures to their
authorized company before their first request and reconcile uncertain saves.
Preserve original capture bytes/MIME/album while camera remains open. Warn before
closing; no claim of durable offline storage, reload recovery or iPhone background
uploads. No billing, gallery publication or existing media rewrite in this scope.

## November 21, 2026 - First Camera Repair Approved

Shawn approved the independently reviewed recorded-video filename correction and
asked for team signoff and regression protection. Scope is the actual uploadVideo
filename argument, preserving its MP4/WebM extension through the existing helper
and API. No microphone/lifecycle change, schema migration or old-file rewrite is
included. Run upload/reload and still/annotation checks before release.

## November 21, 2026 - Store Version1 Scope And Shared Preparation

Shawn explicitly defined version1 as the full existing Found product including
Starter, Pro and Business. Approved planning for website and in-app subscriptions,
one Found account/subscription across platforms, with Apple leading and Android
alongside. Shared readiness audit authorized; Mac available Sunday night Nov22.
D-U-N-S queued per Shawn. Exact store prices/offers, billing-provider switching,
deletion semantics and native production architecture are still proposals. No
store submission, purchases or live billing alterations authorized by this audit.

## November 20, 2026 - Ordinary Mail In Namecheap/Spark; Admin For Clients

Shawn confirmed Namecheap and Spark working, rejected general inbox/history in
Found admin, and approved cleanup after visible independent role review.
Retire general Received/Compose/unread controls and processing. Preserve stored
records, client email history, automated sending and delivery/bounce tracking.
This supersedes the general inbox/compose and redesign direction below. No
customer outreach or data deletion authorized by this cleanup.

## October 28, 2026 - Shared Found Addresses And Occasional New Email

Shawn confirmed shawn@foundco.app and directed making this work. After actual
independent Steve/Jony/Craig discussion, the bounded next preparation is one inbox
for hello/support/shawn; unexpected catch-all addresses remain recoverably in Spam
without ordinary alerts. Original To remains visible. Receiving at any address or
rescuing Spam never authorizes that address as an outgoing identity. Replies use
the unique recognized addressed alias; multiple or no recognized aliases require
an explicit approved From choice. Dangerous/authentication-blocked mail stays
blocked independently of address choice or sender allow rules.

Occasional New email is admin-only, one recipient, approved From, subject/plain
text, Save -> persisted exact review -> explicit Send. Preserve immutable intents,
stale-version protection, one transport claim and honest uncertainty. No bulk,
CC/BCC, attachments, automated mail, client enrollment or new tenant mailbox.
Shawn's get-this-working instruction authorizes this bounded preparation without
another product approval loop. Actual provider configuration/installation requires
verified access, exact safe settings and concrete activation review. No paid
upgrades or education sends. Access findings and current status remain in handoff.

## October 28, 2026 - Found Mail First Local Build Approved

After visible independent Steve/Jony-led discussion with Craig security review,
Shawn approved the first build: admin Received/Sent navigation, in-app polling
unread indicator, recoverable Spam, safe plain-text viewing, quarantined attachment
metadata and explicit single-recipient manual replies with saved drafts, reviewed
recipient/body and duplicate-send protection. Receiving is Found's own mailbox,
not a new tenant-business inbox. Preserve the shipped client-first Sent history.

No automatic replies, forwarding, reply-all, general outreach composer, external
personal inbox alerts, paid AI service or automatic spam deletion. Sender identity
and account ownership are never inferred from matching an email address. Familiar
wording or a provider acceptance is not authentication or delivery proof.

This approval covers local implementation, unapplied migrations and synthetic
tests/previews only. Production schema installation/publication, domain/provider
activation, costs/retention and controlled real-message testing remain separate.
All four education drafts remain held; no client sends or drip enrollment.

## October 26, 2026 - Staged Protection And Pre-Store Team Handoff

Latest approved scope: Pro included-tool selection, following visible independent
customer/engineering reviews and their exchange. Quiet active-Pro unset-choice
Home prompt, optional chooser/Later, separate paid extras, explicit hidden-tool
consent, saved-choice truthfulness and direct setup. No auto-pick or Hiram test
mutation; preserve existing selections, billing and saved hours. Selection must
validate owner, allowed tool and current plan/status/expected choice atomically.
Shared visibility writers must preserve unrelated flags. Calendar selection does
not initialize hours; setup opens Hours. Signed-in phone login check deferred.
Shawn subsequently explicitly approved production publication of source 8aa08d4
and installation of both server-only helpers. This adds no permission to choose
for Hiram, mutate client data for testing, send messages or change billing.

Publication approval: Shawn explicitly answered "Approve production release"
for the tested activation/account-access repair. Normal push to GitHub main
succeeded through 4bd2cc9 (source release 49873fc); Vercel deployment verification
is separate from push success. This adds no approval for deferred repair groups.

After the visible independent review and plain-English scope explanation, Shawn
approved first release: activation repeat safety and dependable login/password
recovery, coordinated and separately tested. Implement durable service-only
activation records/company lock, unchanged-parameter Stripe retries/reconciliation,
existing-subscription reuse and safe account entry; preserve existing subscriptions,
prices, discounts, billing dates and access. Ambiguity must stop rather than bill
again. Additive schema installation/testing is within this safeguard, not approval
to run real payment tests or reset clients. No new paid services/auth provider.
Pro selection/reminder/drip, tracking, media fixes and pricing-policy changes need
their own visible review/approval. See handoff for installed/prepared vs live state.

Latest explicit priority supersedes backup-first ordering: Shawn approved checking
the four existing clients' full journey, promos, adoption, errors and self-service
password recovery. Execute read-only audit and isolated mocks; repairs require
visible team review and his approval. Backups remain pending/separate, no Pro
upgrade required to begin the audit. No customer emails, resets, new subscriptions,
charges, lead submissions, photo publication or new tracking deployment authorized.
First findings and verification limits are in SESSION_HANDOFF and TASKS. Audit
approval does not reopen deferred pricing/copy consistency or approve new promises.

Shawn is the only human on Found's team. Other members are AI assistants/agents;
Apple-inspired roles describe review responsibilities, not actual participants.
Independent reviewers inform Shawn; only he authorizes new execution scope.

Approved: lean staged backup approach for four reported clients/216 USD monthly
revenue. Begin basic dated encrypted database/account and separate original-file
copies outside Supabase plus safe recovery testing. Temporary greater loss than
the original one-hour maximum is accepted; prefer minimal loss, few-hours outage
acceptable. No new interim numeric loss limit, retention/destination, exact review
date or guarantee selected. Resolve unchosen sensitive-data handling details
before execution. No paid upgrade, PITR, vendor, public export or production
restore authorized. Backups/restore not yet performed or verified.

Pro at 25 USD/month is a later spending decision, not a 130 USD requirement.
The latter estimate includes optional PITR and minimum compute, not file copies
or excess usage. Reverify prices before purchase. Existing cloud servers do not
imply a new server per client; actual plan/commercial eligibility remains to check.

Four independent reviews covered all eight team roles on back-end protection,
front-end truth/customer proof and later mobile/store readiness. Their proposed
milestone is "Found can onboard, serve and recover a customer without Shawn
rescuing the process." Shawn asked to save all information BEFORE moving forward;
this is not permission to implement every recommendation, alter billing or submit
to either store. Details/role positions/disagreements are in SESSION_HANDOFF.md.
Information-consistency review remains deferred. Other pending Gallery/theme/
image approvals are unchanged. No invented testimonials, automatic publication,
unverified AI claims or assumed store payment-policy exemption.

Save in the existing MD process; documentation commit is not a deployment or
permission to push to a shared branch. No competing status/handoff file.

## October 25, 2026 - Previous Supersession And Approval Boundaries

Security follow-up: Shawn approved investigation, requested the backup approach
in a visible team meeting, and selected at most ONE HOUR of recent customer work
lost after failure. Do not confuse this with a promised one-hour restore time.
Daily backups alone are insufficient. No plan upgrade, PITR purchase, new provider
or production configuration is approved yet. Return the complete database/file
recovery proposal, ongoing costs and safe restore-test scope for his approval.

Shawn explicitly reaffirmed the existing documentation process: BRIEF.md is the
entry point; SESSION_HANDOFF.md is current truth; TASKS.md and the existing
decision/change logs retain their roles. Fold summaries into those files rather
than introducing a competing status/handoff file. Documentation correction is
local only; shared-branch publication still needs explicit authorization.

Approved by Shawn after visible independent AI-role review: close direct-browser
membership access; reversibly retire Hiram's unused first signup; correct only the
paid Stripe customer's billing email. Preserve shared Auth, paid site, contents,
subscription and price. Implemented and verified in release d4f97106. Shawn then
confirmed the duplicate-client issue seems fixed. This supersedes earlier
instructions to leave the first signup active, not the requirement to preserve
its history. No hard deletion, test misclassification or billing reassignment.

Earlier October 25 approvals implemented: retain the existing announcement's
headline/subtext/button with Page or Photo destination; Photo opens onsite, not
as a giant inline flyer. Hiram's Gallery is a continuous grid. Shared collection
controls and Jobs/Estimates-album research are deferred, not an all-site grouping
change. A photo still used on a page cannot be silently deleted elsewhere.

Owner-controlled backgrounds are live: explicit assignments only; unassigned
sections stay plain. Availability in the twelve-photo free security library is
not permission to auto-publish on every security client's site.

**Still pending, not approved by the account/security approval:** removal of the
visible stock paragraph (Shawn objected; team recommended removal and asked),
publication of the exact three AI candidate images, and changing the live theme
to the gold/Modern preview. Services/category restructuring remains paused.
Documentation saving is not new implementation or publication authorization.

Read SESSION_HANDOFF.md for the consolidated plan; older entries below retain
their original context and are superseded where a newer explicit decision exists.

**[2026-10-24] - Approve basic image safeguards; add Found-wide AI verification to the to-do list.**
Approved by Shawn: preserve unchanged originals, check image size and selected-placement suitability, and show accurate owner-controlled image/crop previews as part of the approved onboarding work. No silent artwork alteration, rejection of meaningful images, deletion or background assignment. AI image assessment remains separately reviewed. Shawn also explicitly requested a to-do item to ensure full AI is working for Found. Record an end-to-end AI inventory/verification audit and visible team findings before new repair scope; do not claim AI is currently verified or infer permission for a new provider, costs or automatic publication. Work tracked in TASKS.md; approval is not completion.

**[2026-10-24] - Approve clearer industry-aware onboarding and final review.**
Approved by Shawn: clearer homepage photo versus photo-free choice, gallery uploads separate from background selection, meaningful logo preview with keep/replace/business-name options, relevant industry questions, appropriate use of owner answers, and compact final review showing actual logo/photo choices/services/contact information. Improve existing questions rather than a long questionnaire. Implementation not yet performed. New automatic image-suitability assistance is a team discussion, not approval to silently alter originals, assign backdrops or introduce an unreviewed AI service. System-wide owner-controlled background proposal supersedes the guard-only discussion and requires its full implementation/release scope review; do not conflate permissions.

**[2026-10-23] - Approved final security system repairs and original-pixel logo cleanup.**
Approved by Shawn in this chat: preserve reviewed guard About narratives, neutral guard location/CTA/Gallery wording, remove unconfirmed guard response-time promise, fix shared Contact mobile overflow, and non-generative original-pixel background mask/crop. Security changes apply through shared Found rules, never hardcoded to Hiram. His logo remains account-specific. Preserve first signup, billing/access/contact/location. Test other industries before release. Normal pathway requires actual independent team discussion visible to Shawn, then his approval, then implementation. This one-time existing scope approval does not delegate new decisions; obstacles expanding scope return for approval.

**[2026-10-22] - Select Hiram's second signup for cleanup and the reusable security template.**
Approved by: Shawn. Use `intelligence-protection-security-llc-arizona` / company `626dc220-4152-4711-8862-a885534e1e0a`; clean its existing logo and saved content with team review, preserve the first signup and all billing/access fields, and finish security template integration rather than merely changing one customer's text. Design review recommends clearing rejected flyer/screenshot/stock assignments and using the existing text-led fallback while preserving original assets. AI logo candidates were rejected for artwork changes; explicit non-generative mask/crop permission requested separately, not assumed. New customer claims or unrelated architecture choices still require review.

**[2026-10-21] - Approve team follow-up repairs and guard subtype implementation.**
Approved by: Shawn ('Approved. Make it happen'). Implement first-invoice price wording, exact cached Stripe Price-ID reuse checks and Security Guard Services under Professional Services. Prepare the concrete new-subscriber 12-month transition plan without changing existing clients. Independent review and verification remain release requirements. No customer-site selection, record merge, logo processing, messages, charges or Ryan access changes implied. Stripe sign-in remains blocked; Shawn requested connection guidance.

**[2026-10-20] - Extend existing promo to November 15 and prepare Hiram security copy/photos.**
Approved by: Shawn. November 15, 2026 is inclusive in Arizona; do not alter price amounts or existing subscriber terms. Local implementation and independent review do not authorize unresolved new billing behavior, customer-record selection, category design, or publishing unsupported claims. Stripe verification/deployment remain incomplete. See `docs/november-promo-team-status-2026-10-20.md` for review findings and explicit pending approvals.

**[2026-10-15] - Approve staged billing operations repair; begin financial truth and safe observation.**
Approved by: Shawn following independent Found team reviews.
Scope: shared durable billing facts across Clients/detail, complete signed platform event coverage while preserving commerce, safe all-client baselines, scalable recovery/monitoring, billing action queues and reliable customer communications behind separate release gates. Follow `docs/billing-operations-team-plan-2026-10-13.md`. Messages and automatic holds stay disabled. Ryan's site access remains protected until explicit release. Unresolved policy, cost, credential or scope choices return to the team and Shawn. Existing day 0/3/6/7 direction is not permission to activate unverified automation.

**[2026-09-08] - Found Week 1 social production can include guided video, paid ads, 3-7 posts/day, and the Metricool workflow.**
Approved by: Shawn + Found Co. team direction
Why: Shawn answered the September 7 tactical questions: he can create video with guidance, wants to spend money on ads, accepts 3-7 posts/day, and confirmed the production workflow. Team default is still quality-first: 3 strong feed posts/day as the floor, extra Stories/Reels only when strong, small paid tests on top performers after 7 days of real data, and batch production through Codex -> Shawn redline -> Metricool scheduling -> post log. One item remains intentionally open: Shawn has not explicitly approved appearing on camera, so talking-head Reels should not be scheduled until he says yes. Use screen recordings, montage clips, carousels, and founder-note motion graphics as the default video path. See `docs/social-week-01-plan.md`.

**[2026-09-07] - Found social scheduling tool is Metricool.**
Approved by: Shawn
Why: Compared Metricool, Publer, Buffer, and Meta Business Suite against live pricing (Sep 7, 2026). Metricool wins on Found's actual path: it prices per "brand," so one flat rate (~`$20/month` annual on Starter) covers Facebook, Instagram, TikTok, YouTube, and Google Business Profile together, with analytics, CSV bulk upload, and scheduled recycling included at base. Publer charges per social account and gates analytics + recycling to its ~`$42/month` Business tier; Buffer is per-channel with Shorts-only YouTube; Meta Business Suite is free but Facebook/Instagram only and cannot carry the plan to add TikTok/YouTube/GBP. Now on the Metricool free plan (FB + IG connected, FB mirrors IG). Upgrade to Starter annual when the 20-post/month free cap bites (about a week at 3 posts/day). No custom auto-posting system yet — build the content production workflow first. See `docs/social-media-content-brief.md`.

**[2026-09-07] - Found social growth strategy framework (team meeting) approved as the working direction.**
Approved by: Shawn + Steve Jobs + Phil Schiller + Jony Ive + Angela Ahrendts
Why: The account has ~27 posts up with near-zero reach (view counts 1-7) and the pre-built asset library is spent — ~27 of ~28 concepts already posted, only `Turn interest into action` ready and unposted. Team meeting set the working framework: (1) static images alone will not grow a cold account in 2026 — reach rewards watch time/saves/shares, so Reels and carousels must be in every week's mix; (2) hook in the first caption line and first image frame; (3) one CTA per post matched to platform — Facebook drives clicks with the URL, Instagram feed builds audience via saves/follows/profile-visits; (4) Stories daily, engage-out 15 min/day, consistency over volume, `$5-10/day` boost on top performers after 7 days of data; (5) rotate seven design containers so the grid stops looking same-y, max one dark-photo-centered-text post per day; (6) weeks 1-2 content ratio ~60% relatable / ~30% product-in-context / ~10% direct ask; (7) every post says one specific concrete thing or it does not go up. A 21-post Week 1 slate exists in `docs/social-week-01-plan.md`. FIVE tactical decisions remain OPEN and unanswered by Shawn (video capability, Shawn on camera, paid boost, weekly volume, production workflow) — a timeout is not consent; production does not start until Shawn answers. Shawn is handing execution/design to Codex.

**[2026-09-06] - Found social content is team-led and positioned as business action, not website building.**
Approved by: Shawn + Found Co. team direction
Why: During the first Found social media push, Shawn repeatedly corrected copy and imagery that made Found sound like a Wix/Squarespace-style website builder or a generic marketing template. The approved direction is that Found social content must position the product as a business presence/action system from the phone: helping customers find, understand, trust, contact, book, order, request estimates, and choose the business. New social strategy, image direction, captions, hashtags, story text, scheduling recommendations, and positioning shifts must go through the team in `AGENTS.md` before final assets are produced. See `docs/social-media-content-brief.md`.

**[2026-09-06] - Found social assets must vary format and use platform-specific captions/hashtags.**
Approved by: Shawn + Found Co. team direction
Why: Shawn noticed the Instagram grid was becoming repetitive: similar dark overlays, similar phone/logo motifs, similar typography, and nearly identical hashtags. The approved content rule is to rotate visual formats across realistic business-owner/customer photos, solid-color typography posts, Nextdoor-style promise posts, founder notes, product education, and emotional small-business reality posts. Instagram captions should use "link in bio" and 5 relevant hashtags max, rotated by industry/problem. Facebook captions can use the direct `https://foundco.app` URL and should use only 1-2 hashtags. Story text should feel personal and human, not like a campaign headline. See `docs/social-media-content-brief.md`.

**[2026-08-25] - Job/project albums are private by default; website gallery requires explicit owner approval.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi + Priya Nair + Marcus Webb + Chris Lattner
Why: Jobs/projects are work records and shareable client galleries, not automatic public marketing albums. A customer job appearing on a business website without the owner's explicit choice is a trust and privacy failure. Decision: public `/gallery` shows only albums marked for website display. Job/project albums default private and stay accessible by direct shared link for the customer. Owners get a clear `Show on website gallery` toggle near the job share controls when they intentionally want to feature a project publicly.

**[2026-08-24] - Found owns the billing experience; Stripe only powers secure payment tasks.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi + Priya Nair + Phil Schiller
Why: Shawn reviewed a live customer's Plan & Billing page and rejected sending owners into a generic Stripe portal where the experience stops feeling like Found and cancellation can sit too casually beside card updates. Billing is a trust moment. Decision: the owner-facing Plan & Billing page must be the billing home: plan, price, status, card signal, next billing date, invoices, and cancellation/help context live inside Found. Stripe remains the source of truth and the secure processor for card entry, invoices, subscriptions, and compliance, but generic Stripe portal access is not the main product experience. Customer cancellation/plan-help should be a Found-controlled flow that explains what happens to the site, domain, leads, photos, and billing timing before anything turns off. Stripe-hosted pages may still open for focused secure tasks such as updating a card or viewing invoices, but portal configurations must disable subscription cancellation and plan changes unless a later team decision explicitly reopens that.

**[2026-08-24] - BRIEF.md documentation save process is mandatory after meaningful updates.**
Approved by: Shawn
Why: Shawn needs continuity across Codex, Claude Code, and any future AI handoff without restarting from memory after connection loss, credit limits, or model switches. Decision: every meaningful implementation, copy, design, data, billing, DNS/domain, analytics, dashboard, admin, process, or architecture update must end with the `BRIEF.md` save process. Work is not complete until the current truth is reflected in `SESSION_HANDOFF.md`, `CHANGELOG.md`, `TASKS.md` when next steps/priorities changed, and `DECISIONS.md` or `DESIGN_DECISIONS.md` when an approved decision changed.

**[2026-08-23] - Found HQ outreach automation stays manual/test-only until explicitly armed.**
Approved by: Shawn + Steve Jobs + Craig Federighi + Priya Nair + Angela Ahrendts
Why: Found needs a retention and growth engine, but real clients should not receive automated emails or texts just because a draft/rule exists. The approved direction is to build the intelligence first: audiences, outreach rules, personalized copy, follow-up memory, test accounts, and one-person manual sends. Arming real automation requires a separate team approval and QA pass. Test identities can be used freely for QA; real-client automation remains off.

**[2026-08-23] - Found HQ client activity means true customer-side activity only.**
Approved by: Shawn + Steve Jobs + Priya Nair + Craig Federighi
Why: Admin HQ usage and admin view-as sessions would make a stagnant client look healthy. Activity signals used for retention, outreach, reporting, and campaigns must come from true client-side behavior only, excluding admin and view-as activity. This protects the accuracy of lists such as inactive clients, trialing inactive, dashboard-only, no activity, and tool-adoption opportunities.

**[2026-08-16] - Public service-card copy and customer intake dropdown options are separate.**
Approved by: Shawn (team direction for MBJ/Richard live-form issue)
Why: MBJ exposed the problem clearly. A Services page can use polished copy such as "efficient installations" or "reliable repairs," but a customer filling out a contact/booking form needs plain action choices: Installation, Repair, Maintenance, Other. Decision: intake dropdowns normalize or fall back to industry-safe labels and never blindly mirror marketing service-card names. Broader follow-up remains open: onboarding should guide owners to choose/type at least three real service categories with industry-aware chips, so both the Services page and intake flows start from better raw data.

**[2026-08-16] - Domain automation resumes as Domain Connect feasibility proof, not direct registrar API.**
Approved by: Shawn (continuation of the domain-flow team direction)
Why: Richard/MBJ's GoDaddy setup showed the real business problem: manual DNS can work, but it does not scale if Found is promoted nationally. The team direction is to pursue a GoDaddy-first Domain Connect-style approval flow because it matches the needed owner experience: enter domain, sign into registrar, approve Found's DNS changes, then Found verifies both root and `www`. The previously reverted GoDaddy Personal Access Token path remains rejected for customer-facing use because it asks small business owners to create developer credentials. Namecheap direct API and Cloudflare are not primary customer paths for the same practical reason: they are either too technical for the owner or unfamiliar to the audience. Guardrails: no registrar passwords, no broad DNS credentials, no stored owner registrar API keys unless Shawn and the full team explicitly reopen that decision. Manual DNS remains the production fallback until a no-password approval flow is proven end to end.

**[2026-07-30] - False "Live" domain status fixed - check DNS config, not just ownership.**
Approved by: Shawn (team meeting convened by Shawn, Steve leading, full roster)
Why: Found's "Live" status only ever checked one Vercel signal (domain-ownership claim), never the separate signal for whether DNS is actually configured (Vercel's `/config` endpoint's `misconfigured` field). An untouched domain reads ownership-verified almost immediately, so Found said "Live" for domains not pointing at Found at all - reproduced by Shawn testing exactly as a real owner would, with a real domain (`mambostudio.app`) still on its registrar's parking page. Team review confirmed the actual site-serving path was never affected (Vercel's DNS is the real traffic gate, upstream of Found's code) - this was a dashboard trust bug, not a security or routing bug. Fix requires both signals to agree before reporting "live," fails closed on any error, and adds a grace window before telling an owner their records look wrong (to avoid false alarms during normal DNS propagation). Also logged honestly: the same-day "verified live" test earlier used `example.com`, which structurally cannot expose this gap - see `SESSION_HANDOFF.md` for the corrected record. No real customer was ever shown the false status - every company in the database is currently a test account.

**[2026-07-30] - GoDaddy scoped-token auto-setup REVERTED; manual DNS flow fixed instead; no new registrar automation for now.**
Approved by: Shawn (team meeting convened by Shawn, Steve leading, full roster: Jony, Angela, Craig, Priya, Marcus, Chris, Phil)
Why: The scoped-token auto-setup (see the entry below) shipped, then Shawn immediately rejected it - "My business owners are not developers." No amount of copy polish rescues asking a non-technical small business owner to generate a Developer Portal API token. Reverted in full. Shawn also corrected Claude's process: the prior research/build cycle had been run as an informal, Claude-initiated "team discussion" that excluded Angela (customer journey) and Jony (UX) - the two perspectives that would have caught this immediately - and Claude acted on its own synthesis as if it were settled team consensus. New standing rule: Claude never calls a team meeting; only Shawn does. Shawn then convened a real meeting himself. Team's honest conclusion, Steve's recommendation: hold all new registrar automation (Domain Connect's GoDaddy approval has no promised timeline; Entri Connect costs $3,000-9,000+/year against Found's small current real customer count - neither justified today, and there's no data yet showing domain connection is actually where owners get stuck). Instead, fix the real friction in the already-shipped manual flow: plain-English explanation, a replace-not-duplicate warning, direct registrar DNS-settings links, and an explicit confirmation step. Shawn also confirmed nameserver delegation (switching a domain's authoritative DNS entirely to Found/Vercel) is explicitly out of scope for this fix - simpler-looking on the surface but risks silently breaking any existing business email on the domain, a materially different and riskier architecture than the record-based approach kept here.

**[2026-07-30] - Recommend GoDaddy and Namecheap only, not a 3rd registrar; Squarespace explicitly excluded.**
Approved by: Shawn + Phil Schiller + Marcus Webb
Why: Shawn caught a real conflict in the team's first pass - Squarespace was proposed as a "familiar" 3rd option, but Squarespace is a direct website-builder competitor to Found, not a neutral registrar recommendation. Corrected direction: GoDaddy and Namecheap are the two registrars the team is confident recommending (dominant/familiar with small business owners, not competitors). No 3rd was added just to round out the list - Porkbun was considered (most legitimate non-competitor technical option from the research) but isn't a recognizable "buy a domain here" name for a first-time owner. Copy shipped in `DomainConnector.tsx`'s empty state.

---

**[2026-07-30] - Domain registrar auto-setup: pursue Domain Connect for GoDaddy as the target, scoped API token as the documented fallback - not direct credential storage.**
Approved by: Shawn + Craig Federighi + Priya Nair
Why: Team ruled out asking business owners to hand Found their registrar password/full-account API key outright - Priya's read: an owner's registrar account can transfer or delete their domain, too much blast radius for a UX convenience. Research found two real paths for GoDaddy specifically (chosen as the first target - dominant registrar among Found's likely owners): (1) Domain Connect protocol - GoDaddy co-created this standard and already has a template in the official repo, but becoming a registered service provider requires submitting a template PR and directly contacting GoDaddy's Domain Connect team, an external approval process with unknown timeline; (2) GoDaddy's Developer Platform now issues Personal Access Tokens scoped narrowly to DNS-only writes (opened up April 2026, previously required 50+ domains/reseller status) - available today, no external approval needed, and a real credential-scope improvement over anything previously possible. Decision: pursue Domain Connect registration as the long-term no-credential-storage path, but don't block a v1 build on its approval timeline - the scoped-PAT path is the documented fallback. Actual code for the scoped-PAT flow (credential handling) still needs explicit sign-off before being built, separate from this research decision. See `SESSION_HANDOFF.md` for full research detail.

**[2026-07-30] - Follow-up, same day: built the scoped-PAT path. Shawn approved after confirming the approval bottleneck only applies to Domain Connect, not the direct API.**
Approved by: Shawn
Why: Shawn pushed back on the research above ("how long would this take to get approved") - correctly caught that Claude had conflated Domain Connect's approval requirement with the whole feature being blocked. Re-verified directly against Domain Connect's own docs (approval genuinely required, no self-serve path, confirmed not just assumed) versus GoDaddy's direct v3 API (zero approval needed - any GoDaddy account holder can generate a `domains.dns:update`-scoped Personal Access Token today). With that distinction clear, Shawn approved building the direct-API path immediately ("go ahead approved. build it fast"). Shipped same session: `connectDomainViaGoDaddy()` never persists the token (used once, discarded), resolving Priya's standing credential-custody concern by simply not storing anything. See `SESSION_HANDOFF.md` [2026-07-30] for the technical build detail.

---

**[2026-07-29] - GO for open self-serve launch.**
Approved by: Shawn + Steve Jobs + Craig Federighi + Priya Nair
Why: The July 20 audit's "no-go" verdict was written before that same day's P0 fixes landed, and nobody recorded an updated verdict once the punch-list work finished shipping July 28. All 5 P0 launch blockers from July 20 (payment trust bug, post-activation login, false review-requests claim, sitemap exposure, catalog mobile keyboard bug) are confirmed fixed. Remaining P1 items (security headers, automated tests, hero image optimization, checkout webhook fallback, Stripe/RLS audits) are real but explicitly non-blocking - most were already deliberately deferred (security headers specifically, after an earlier attempt broke iPhone Safari Stripe checkout). Full detail: `LAUNCH_READINESS_AUDIT_2026-07-29.md`.

**Honest addendum, 2026-07-31, not a reversal:** this decision assumed custom domains (listed as free on every plan) were a working capability. Two bugs found 2026-07-30/31 (false "Live" dashboard status, then a separate query bug that made custom domains 404 for real) mean domain-connection had actually never worked end to end for the entire life of the feature, for anyone, once a second active company existed. Both are now fixed and verified live. Team's explicit read: this doesn't change the GO bar (no P0s blocking self-serve signup/checkout), but the record should say plainly that "GO" did not mean "custom domains were verified working" for this specific feature - they weren't, until the day after this entry. See `SESSION_HANDOFF.md` [2026-07-31] for full detail.

---

**[2026-07-15] - Plan card savings display resolved via the Stripe-portal plan upgrade flow.**
Approved by: Shawn
Why: The prior attempt (inline run-on sentences) broke mobile layout and used the wrong brand voice. Shawn had also explicitly rejected a "Founding rate" / "Founding member" label. The July 15 plan-upgrade rebuild (`Add Found plan upgrade sheet`, `Create Stripe portal config for plan upgrades`, `Route plan upgrades through Stripe portal`) shipped the savings display as part of routing upgrades through Stripe's own portal instead of a custom in-app sentence. Confirmed resolved by Shawn July 20, 2026 during a documentation backfill pass - this closes out the item that was previously logged "UNRESOLVED" in `TASKS.md`.

---
# Activation promo codes are Stripe-native first
**Approved:** July 9, 2026

Phase 1 promo codes are created in Stripe Dashboard and entered on Found's activation screen. Found validates the active Stripe promotion code, shows the discounted monthly price, stores the promotion-code metadata on the SetupIntent, and applies the promotion code when creating the subscription. Do not build a custom coupon engine or fake-dollar charge path for launch testing. A Found HQ promo manager can come later after the live payment path is proven.

---
# Found HQ is a business operating system
**Approved:** July 8, 2026

Found HQ's primary navigation is Today, Sales, Clients, and More. Found Co prospects use dedicated admin-only sales records and never share the tenant customer-leads workflow. Subscription status remains a billing fact; client state is a separate relationship fact. Test accounts are explicitly classified and excluded from operational client views.

---
**[2026-07-08] - Found operator tooling: build for the founder-led stage now, growth-stage tooling stays backlog.**
Approved by: Shawn + Steve Jobs + Craig Federighi + Priya Nair
Why: Shawn (as Found's operator, distinct from being a business owner himself) had zero visibility into a real customer's account (Nereida Lopez, Spa Mambo) - every dashboard is scoped strictly to whoever owns that company, with no operator override at all. Team scoped this deliberately in two tiers instead of building everything at once: **build now** - full "view as" for any business (genuine access, not read-only peeking), a comp/waive-billing toggle, and simple per-business notes, all inside the existing shared-admin-key `/admin` area. **Backlog, not built** - role-based permissions, an audit log of admin actions, billing/churn dashboards, support ticketing. The growth-stage items are real and will matter once there's a second person with admin access or real signup volume, but building them now for a single-operator platform with a handful of customers would be solving a problem that doesn't exist yet. Do not build the growth-stage tier without Steve reopening this decision.

**[2026-07-08] - Comp activation before the card prompt: build both link-based and in-flow options, not one.**
Approved by: Shawn + Steve Jobs + Craig Federighi
Why: The first version of this decision (comp *after* onboarding, from `/admin/businesses`) still let the business see a real card-entry screen before Shawn could intervene - a bad look for a live demo. Shawn asked for both options the team laid out rather than picking one, since they're complementary: a comp link (`?comp=<admin key>` on the onboarding URL) that skips the payment screen entirely when Shawn remembers to use it, and an in-flow "Activate as comp" button that appears on the real activation screen whenever Shawn's admin session is present in that browser, regardless of how onboarding started. Both funnel into the same underlying `is_comp` + `subscription_status: active` state and the same server-side `ADMIN_KEY` validation - the client never decides on its own whether comp applies. See `SESSION_HANDOFF.md` for exact usage.

**[2026-07-06] - Hours shows a weekly summary first; editing is deliberate.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi
Why: Working hours are business setup, not the main Schedule experience. Owners should see simple open/closed days first, then tap Edit when they actually need to change hours.
**[2026-07-06] - Schedule opens to Calendar; Hours is setup, not the main schedule.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi
Why: Owners tap Schedule to see what is booked first. Availability rules and time off are important, but they are setup controls, not the primary daily schedule surface.
**[2026-07-06] - Found will borrow Wix's grouped Manage structure, not Wix's admin design.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi + Priya Nair + Marcus Webb + Chris Lattner + Phil Schiller
Why: Wix shows useful breadth and grouped access to business tools, but the design feels like generic software. Found's Dock stays for daily work; More becomes an owner-focused operating map grouped by Website, Get Paid, Customers, Work & Schedule, Marketing, Insights, and Settings. See `WIX_COMPETITOR_REVIEW.md` and `MORE_MANAGE_IA_AUDIT.md`.

**[2026-07-06] - Quote-first intake is called Estimate Requests; priced documents remain Estimates.**
Approved by: Shawn + Steve Jobs + Jony Ive + Craig Federighi
Why: A customer asking for pricing is not the same object as a priced estimate document. Quote-first businesses need an intake queue for requests and a separate estimate workflow for line items, approval, deposits, payment links, invoices, and receipts. The owner path is: Estimate Request -> Create Estimate -> Send/Accept/Pay.
## Decision: Intake vocabulary and estimate workflow are separate systems
**Date:** July 5, 2026
**Status:** Locked principle before industry vocabulary audit
**Owner:** Steve leads; Jony, Angela, Craig, Priya, Marcus review

Shawn clarified that `Estimates` / `Quotes` are not the same thing as `Leads`, `Inquiries`, `Quote Requests`, `Bookings`, `Reservations`, `Orders`, or `Appointments`.

### Source-of-truth distinction
- `industry_category` and `sub_industry` describe what kind of business this is. Do not infer workflow from the business name or slug.
- `primary_intent` and `secondary_intent` describe the public website CTA, such as `quote`, `book`, `reserve`, `shop`, `contact`, `call`, or `visit`.
- `form_intent` / dashboard intake vocabulary describes what incoming customer activity is called inside Found.
- Paid tools/add-ons decide what workflows are available, such as `quote_payments`, `reservation_calendar`, `online_ordering`, `shopping_cart`, and `email_marketing`.

### Vocabulary meanings
- `Leads`: sales opportunities where the owner needs to follow up and convert the customer.
- `Inquiries`: general questions or info requests where the customer is not necessarily ready to buy/book yet.
- `Bookings`: requests to reserve a service, session, performer, provider, class, or appointment-style time.
- `Reservations`: restaurant/time-slot requests, primarily food/venue-style time holding.
- `Orders`: product, food, menu, cart, or purchase requests.
- `Appointments`: healthcare/professional scheduled visits where the expected mental model is a formal appointment.
- `Estimates` / `Quotes`: priced work documents with line items, totals, approval, deposits, payment links, invoices, and receipts. This is a separate tool/workflow, not just a label for intake.

### Product rule
A business can need both an intake pathway and an estimate pathway. Example: a balloon decor business may receive a lead, booking request, or quote request first, then send an estimate/quote with deposit payment. The dashboard must not collapse these into one tab or one data concept.

### Current repo conflict found
- `src/lib/industryManifests.ts` says the Events industry has `primaryIntent: "quote"` and includes sub-industries like `balloon decor` and `balloon garland`.
- `src/lib/featureAccess.ts` says `quote_payments` is relevant to `events`.
- `src/lib/dashboard/typography.ts` currently maps `events`, `event_planning`, and `balloon_decor` to dashboard `"inquiry"` language.

This does not mean the business name "Blue Luna Events" should drive the label. It means the industry/sub-industry vocabulary and tool routing need an audit so each business type gets the right intake label and the right separate tools. See `INDUSTRY_WORKFLOW_AUDIT.md` for the current team audit matrix.

---

## July 8, 2026 - Found HQ Is an Operator Workspace

**Status:** APPROVED by Shawn. Steve led product direction.

- Found HQ exists to help the Found operator identify and resolve work, not expose an equal-weight catalog of internal tools.
- Primary navigation is Overview, Businesses, Quality, and More.
- Overview leads with actionable operating signals and new-business status.
- Businesses is the primary support workspace.
- Copy, Photos, and Email previews are grouped under Quality.
- Sign out is secondary account behavior and does not occupy mobile primary navigation.
- Existing working backend behavior and routes remain intact.

---
# DECISIONS.md — Found Co. Product Decisions
### Every approved product decision lives here. Written the moment it's decided. Never deleted.
### New AI: read this before suggesting anything. These are locked unless Steve reopens them.

---

## How to use this file

- One entry per decision
- Format: **[Date] — [Decision] — Approved by: [Name]**
- Reason: one line explaining why
- Never delete entries — mark as REVISED if changed, add new entry below

---

**[2026-07-03] - Found's product app has one typeface: Inter. No per-page font drift, ever.**
Approved by: Shawn + Steve Jobs + Jony Ive
Why: `globals.css` had dead `create-next-app` boilerplate — a hardcoded `body { font-family: Arial, Helvetica, sans-serif }` and a `--font-sans` token pointed at an unloaded Geist font — silently overriding the real Inter font loaded in the root layout, sitewide. This is why the app read as inconsistent and "cheap" across pages, not just on the wordmark (which had independently drifted to hardcoded Arial in 12 places). Fixed at the root — one shared `FoundWordmark` component, dead CSS rules removed — instead of patching individual occurrences. Any new UI must inherit the body font; do not set a competing `fontFamily` unless it's an intentional per-client-website typography choice (see the industry font palette used on generated `/[slug]` sites, which is separate from the Found product chrome).

**[2026-07-02] - Estimator builder is a full-screen mobile work tool, not a database form.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi
Why: Business owners are trying to capture a customer decision on a job site. The builder must hide app chrome, guide the owner through Customer -> Job -> Work -> Price -> Review, and make work entry feel natural. Spreadsheet-like line-item entry is rejected for the primary mobile flow.

**[2026-07-02] - Customers never see owner payment setup problems.**
Approved by: Shawn + Steve Jobs + Angela Ahrendts + Priya Nair
Why: If Stripe/payment setup is missing, the public estimate still presents a clean accept path. Setup friction belongs in the owner dashboard, never on the customer's decision page.

## CONTENT ARCHITECTURE DECISIONS (APPROVED — June 10, 2026)

**[2026-06-10] — Website Job Framework: every Found industry has one primary website job.**
Approved by: Shawn + Steve Jobs + Jony Ive
The 7 jobs: Book me / Hire me / Quote me / Visit me / Order from me / Trust me / Find me.
Why: The website job determines layout, CTA, sections, copy tone, and onboarding questions. Two businesses in the same industry can have different jobs (food truck = Visit me, home baker = Order from me).

**[2026-06-10] — Found industry taxonomy expanded from 12 to 22 industries.**
Approved by: Shawn + Steve Jobs + Jony Ive
Full 22-industry list:
Tier 1 (already built): Home Services, Food, Beauty, Wellness, Fitness, Events, Retail, Cleaning, Landscaping, Automotive, Pet Services, Real Estate
Tier 2 — build now (4 priority): Creative Services, Home-Based Food, Education & Instruction, Music & Performance
Tier 2 — next sprint: Professional Services, Healthcare, Childcare & Family, Makers & Crafts
Tier 3 — later: Home & Property Specialists, Nonprofit & Community
Why: Found is for ALL small businesses. A musician, a home tortilla maker, a private tutor, a graphic designer — they all have the same problem. Found solves it for every one of them.

**[2026-06-10] — Sub-industry vocabulary table is the core of the copy architecture.**
Approved by: Shawn + Steve Jobs + Jony Ive + Craig Federighi
One entry per sub-industry (~120 rows). Each defines: appointmentWord, customerWord, workWord, galleryLabel, servicesLabel, aboutLabel, reviewsLabel, ctaVerb.
Examples: barber → {cut, client, fresh cuts, Fresh Cuts, Services & Pricing, About the Shop, What Clients Say, Book your cut}. food truck → {order, customer, food, The Food, What's Good, The Truck, What People Say, Place an order}.
Used everywhere: layout section labels, CTA buttons, nav links, Angela's affirmations, Claude prompt vocabulary. Write once, works everywhere.
Why: Structural copy (labels, buttons, nav) can be cross-referenced with vocabulary swaps. Emotional copy (hero subtitle, about text) cannot — that requires Claude or smart templates.

**[2026-06-10] — Fallback copy uses 7 job-family templates + vocabulary table. NOT 120 static entries.**
Approved by: Shawn + Steve Jobs + Angela Ahrendts + Craig Federighi
One template per website job. The vocabulary table makes each render sub-industry specific.
Why: 7 maintainable templates beat 120 static entries. If we update one template, it improves every industry in that job family. The static library would be expensive to write, expensive to maintain, and stale within months.

**[2026-06-10] — Claude API failure at onboarding is completely silent. Owner never sees an error.**
Approved by: Shawn + Steve Jobs + Craig Federighi
If Claude fails (outage, expired card, rate limit, bad response) → fallback templates run automatically → site still generates → owner sees the reveal screen → site goes live. No error state.
Why: The owner's experience cannot depend on a third-party API being healthy. Degrade gracefully, fix later, never show a broken state.

**[2026-06-10] — `copy_generated` flag added to website_config. Admin can see + fix fallback sites.**
Approved by: Shawn + Steve Jobs + Craig Federighi + Priya Nair
When fallback runs: `website_config.copy_generated = false`. Shawn's admin panel shows which sites used fallback. One-button Claude regeneration per site replaces fallback copy with custom copy after API is restored.
Why: Shawn's real concern — "what if my credit card expires?" This flag means nothing is lost. Every affected site gets upgraded the moment the API is back.

**[2026-06-10] — Photo wiring bug fixed. Homepage now uses getStockImages() — curated pools first.**
Approved by: Shawn + Craig Federighi + Marcus Webb
`[slug]/page.tsx` was calling Pexels directly, bypassing the curated industry photo pools entirely. Fixed: now calls `getStockImages(company)` which routes through curated pools → Pexels → gradient in correct priority. All 250+ curated photos are now actually used.
Why: We spent hours curating photo pools. They were being ignored by a direct Pexels call in the homepage.

**[2026-06-10] — Industry default copy approved at industry level (not sub-industry level) as a baseline.**
Approved by: Shawn + Angela Ahrendts + Jony Ive
12-industry baseline copy approved. Each industry has: heroSubtitle, aboutText template, ctaHeadline. Sub-industry vocabulary table makes these feel specific when rendered. Claude call at onboarding replaces all of this with truly custom copy 95%+ of the time.
The 12 industry baselines:
- Home Services: "Licensed, local, and honest. We show up, do the work, and back it up." / CTA: "Let's get started."
- Food: "Come hungry. Leave happy. Made fresh, right here in {city}." / CTA: "Come find us."
- Wellness: "A calm space to take care of yourself. Every session tailored to you." / CTA: "Book your first visit."
- Events: "We handle the details so you can be present for the moments that matter." / CTA: "Tell us about your event."
- Retail: "Everything here is chosen with care. Come in and find something you'll love." / CTA: "Come see what's new."
- Fitness: "Every body. Every level. Your first session starts here." / CTA: "Start your first session."
- Beauty: "Great work speaks for itself. Come see what we can do." / CTA: "Book your appointment."
- Automotive: "Straight answers, honest prices, quality work. Every time." / CTA: "Bring your car in."
- Pet Services: "Your pet deserves gentle hands and a familiar face." / CTA: "Book your pet's visit."
- Cleaning: "We handle it so you don't have to. Reliable, thorough, and on time." / CTA: "Get a free quote."
- Landscaping: "We turn outdoor space into something you're proud of." / CTA: "Get a free estimate."
- Real Estate: "The right agent makes all the difference. Let's talk." / CTA: "Let's connect."

**[2026-06-10] — Owner copy editing and Claude regeneration approved for Phase 3.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts
Phase 3 owner app includes: tap any section title to rename, tap any copy block to edit inline, "Regenerate" button per section triggers Claude using original onboarding answers + any updates. Cannot delete sections or break layout. Text editable, structure immutable.
Upgrade path: basic text editing free, Claude regeneration is a paid feature.
Why: When an owner can edit their own site, it stops being "a site Found made for me" and becomes "my site." Ownership drives retention.

---

## CORE PRODUCT DECISIONS

**[2026-05-28] — App name is "Found." Company is "Found Co." Domain is foundco.app. Tagline is "Get Found."**
Approved by: Steve Jobs
Why: Simple, clear, searchable. Tells the customer exactly what it does for them.

**[2026-06-06] — Found brand direction is Pure Studio with a Signal Green heartbeat.**
Approved by: Shawn + Jony Ive + Steve Jobs
Why: Found should be a quiet black/white product world so client websites can carry their own color. Signal Green is reserved for meaning: action, live state, reveal, success, and the "Found it" moment. Found should feel Apple-level, but not imitate Apple colors.

**[2026-06-06] — Found logo direction starts as a refined uppercase FOUND wordmark.**
Approved by: Shawn + Jony Ive + Steve Jobs
Why: The word itself is strong. Avoid generic discovery cliches like map pins, magnifying glasses, sparkles, or an overdesigned icon. Explore the O only if it stays subtle enough to work without explanation.

**[2026-05-28] — Found is for ALL small business types — not just contractors.**
Approved by: Steve Jobs
Why: Balloon artists, barbers, food carts, aestheticians, T-shirt sellers from home, restaurants, groomers — they all have the same problem. Found solves it for every single one of them. No vertical is excluded.

**[2026-05-28] — The core promise: answer questions → professional website generated automatically. Under 10 minutes. No tech skills required. Owner never sees the backend.**
Approved by: Steve Jobs
Why: This is the entire product in one sentence. Every feature must serve this promise or get cut.

**[2026-05-31] — Onboarding feels like talking to a best friend — not filling out a form.**
Approved by: Steve Jobs + Angela Ahrendts
Why: Shawn's exact words. The owner should answer with enthusiasm and excitement, as if telling someone who is genuinely interested about their business. If it feels like paperwork, we have failed.

**[2026-06-04] — Add a sub-industry question after "What do you do?" and save it as a real field.**
Approved by: Shawn + Jony Ive + Steve Jobs + Angela Ahrendts + Craig Federighi + Priya Nair
Why: This gives Found enough context to choose better sections, photos, copy, and CTAs without exposing complexity to the owner. The question stays human: "What kind of business is it?"

**[2026-06-04] — REVISED: All 12 industry section manifests are approved, including Real Estate.**
Approved by: Shawn + Jony Ive + Steve Jobs + Angela Ahrendts + Craig Federighi + Priya Nair + Marcus Webb
Why: Each industry now has its own homepage story, required onboarding fields, sub-industry choices, CTA intent, photo tag direction, and natural upgrade paths. Found should choose the right structure silently; the owner should never pick sections. Real Estate is scoped as personal brand, lead capture, contact memory, and simple follow-up without IDX/MLS in the first version.

**[2026-06-04] — Real Estate uses existing layouts first; no new visual template yet.**
Approved by: Shawn + Jony Ive + Steve Jobs + Craig Federighi + Marcus Webb
Why: Real Estate needs a distinct section manifest, not a fifth layout yet. Use Impact, Editorial, Portrait, or Cinematic first, then add a dedicated layout only if Coach John or future users prove it is needed.

**[2026-05-28] — Two-flag photo system: ❤️ Heart = website/gallery. ⭐ Star = social media prep. Independent flags — a photo can be both, one, or neither.**
Approved by: Steve Jobs
Why: One-tap decision. Owner curates their best work in seconds on a break. No complex workflow.

**[2026-05-28] — Worker role: upload only (photos + video). Admin/owner role: everything.**
Approved by: Steve Jobs + Craig Federighi
Why: Workers document. Owners decide. Field workers should never be able to touch the website, curate content, or access business settings.

**[2026-05-31] — The "5-minute break" view: a calm, simple screen showing top flagged photos from the week, ready to heart or star. One tap. Done. Back to work.**
Approved by: Steve Jobs + Angela Ahrendts
Why: These owners are exhausted. When they get a break, Found should be ready for them — not another thing to figure out.

**[2026-05-28] — Lead system: customer fills out form on website → owner gets email notification → email has a one-tap button to reply directly to the client.**
Approved by: Steve Jobs
Why: Speed of response wins jobs. Owner should be able to reply to a lead in one tap from their phone.

**[2026-06-04] — Found needs a lightweight contact database for leads, current clients, and previous clients.**
Approved by: Shawn + Steve Jobs + Angela Ahrendts + Priya Nair
Why: Every name, phone, email, lead, booking, estimate, invoice, and repeat customer should have a home. This is not a complicated CRM. It is the simple customer memory layer owners need to follow up, rebook, and stay connected.

**[2026-06-04] — Relationship automation is an upgrade path, not a CRM clone.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi + Priya Nair + Phil Schiller
Why: Real estate agents and many small businesses need simple automated email/text follow-up to stay in front of leads and clients. Found should make this feel as easy as using an iPhone, with consent, opt-out, and compliance handled by the system. It should not become GoHighLevel, Salesforce, or a complex automation builder.

**[2026-06-04] — Contact database foundation belongs in Phase 2; full contact dashboard belongs in Phase 3.**
Approved by: Shawn + Steve Jobs + Craig Federighi + Priya Nair
Why: Every lead should create or update a contact as soon as onboarding/leads are live, but a full CRM-style dashboard would delay the core product. Build the memory layer now; expand the management surface later.

**[2026-05-29] — Barrio Builders (Michael, Tucson AZ) is Instance #1. Every feature must work for Barrio Builders first before it ships.**
Approved by: Steve Jobs
Why: The Guinea Pig Rule. If it doesn't work for a real roofing business, it doesn't ship.

**[2026-05-29] — Hosting on Vercel, not Netlify.**
Approved by: Craig Federighi
Why: Better Next.js 16 support, cleaner wildcard subdomain configuration for *.foundco.app.

**[2026-05-31] — "Built with Found" badge in the footer is a growth engine, not fine print. It must feel like something the owner is proud to display — not a watermark they tolerate.**
Approved by: Steve Jobs + Phil Schiller
Why: Every client site is a billboard. The badge has to earn its place or it gets hidden.

**[2026-05-31] — The site reveal moment must be choreographed. Designed like an unboxing. Not a page load.**
Approved by: Steve Jobs + Angela Ahrendts + Jony Ive
Why: This is the moment that sells them forever. The owner finishes answering questions and sees their site for the first time. That moment cannot be accidental or generic.

**[2026-05-31] — The reveal message is personal: "[First name], [Business Name] is live." Not generic copy.**
Approved by: Jony Ive
Why: Personal. Direct. Like handing them the keys to their own business.

**[2026-05-31] — Gallery must feel like an editorial portfolio — NOT a uniform grid. Masonry layout. Full-bleed capability. Their work should look like it belongs in a magazine.**
Approved by: Jony Ive + Marcus Webb
Why: The gallery is the owner's resume. A roofer who just finished a beautiful job deserves a gallery that shows that pride.

**[2026-05-31] — Shopping cart upgrade is simplified and elegant — NOT Shopify. Add a product. Set a price. Done. Apple-quality UX only.**
Approved by: Steve Jobs
Why: Shopify is overwhelming. Found owners need simple. If it requires a tutorial, we've failed.

**[2026-05-31] — Dark mode per business: the vibe and layout system must support full-light sites AND full-dark sites. Not every brand lives in the dark.**
Approved by: Jony Ive
Why: A wellness spa and a nightclub should not feel the same. The template must disappear behind the brand.

**[2026-05-31] — Motion is subtle and intentional. Arrival animations only. Nothing dramatic. If it screams "developer added animations," it's wrong.**
Approved by: Jony Ive
Why: Premium products feel alive. But motion should feel inevitable, not decorative.

---

## IMAGE SYSTEM DECISIONS (APPROVED — May 31, 2026)

**[2026-05-31] — Three-tier image system. Priority order: owner photos first, stock second, gradient third. No tier is a failure — every tier produces something beautiful.**
Approved by: Steve Jobs + Jony Ive
Why: Owner photos are always best. But not every owner has photos on day one. The stock and gradient tiers ensure every generated site looks premium regardless.

**[2026-05-31] — Stock image library: Pexels API. Free, no attribution required, commercial use allowed.**
Approved by: Steve Jobs + Phil Schiller
Why: Pexels is free AND requires no attribution — cleaner client sites than Unsplash. When Shawn shoots his own industry photos eventually, we swap the source without changing anything else.

**[2026-05-31] — Stock images: 12–15 per industry category minimum. Organized by industry folder in Supabase assets bucket. Selection weighted by vibe.**
Approved by: Steve Jobs + Craig Federighi
Why: Enough variety that no two Found clients look alike even when using stock. The combination of industry + vibe weighting + layout type + color = thousands of distinguishable permutations.

**[2026-05-31] — Every Found client must look like they received a custom $1M website. The standard is Apple.com quality of look and feel — not necessarily volume of content, but precision of quality.**
Approved by: Steve Jobs + Jony Ive
Why: Shawn's exact vision. This is the bar against which every design decision is measured.

**[2026-05-31] — Photo upload question (Q7.5) added to onboarding between services and logo. Two targets: hero photo/video + gallery photos (up to 20). Skip is a first-class option.**
Approved by: Steve Jobs + Angela Ahrendts
Why: Owner's photos are the primary image source. We ask early so the site can be built around their best work from day one.

**[2026-05-31] — Color palette: 12 Jony-approved presets. Names and hex values locked.**
Approved by: Steve Jobs + Jony Ive

| Name | Hex | Feel |
|---|---|---|
| Forest | #2E7D32 | Strong, natural, trusted |
| Ocean | #1565C0 | Professional, calm, reliable |
| Slate | #455A64 | Modern, serious, premium |
| Crimson | #C62828 | Bold, energetic, confident |
| Amber | #E65100 | Warm, friendly, approachable |
| Gold | #F9A825 | Vibrant, optimistic, creative |
| Rose | #AD1457 | Elegant, feminine, refined |
| Plum | #6A1B9A | Luxurious, creative, distinctive |
| Teal | #6ECECE | Fresh, calm, elegant — works beautifully on white and dark backgrounds |
| Midnight | #212121 | Sophisticated, minimal, premium |
| Clay | #8D6E63 | Warm, earthy, approachable |
| Sky | #0277BD | Clean, open, professional |

Plus: "I have my own color" → hex input. Phase 2: extract from uploaded logo automatically.

**[2026-05-31] — Build order: Impact layout first (polish Barrio Builders to 100%), verify full pipeline, then Editorial → Portrait → Cinematic.**
Approved by: Steve Jobs + Jony Ive
Why: Design one thing perfectly before designing four. Impact is the baseline — everything else is a reinterpretation of the same design language.

**[2026-05-31] — Portrait layout confirmed for visual businesses (balloon artists, bakers, photographers). Impact confirmed for contractors and industrial businesses.**
Approved by: Steve Jobs + Jony Ive + Shawn
Why: Portrait leads with photography — the work is the proof. Impact leads with authority — the business commands attention immediately.

---

## BARRIO BUILDERS SEED DATA (CONFIRMED — May 31, 2026)

Run `scripts/seed-barrio.sql` in Supabase SQL Editor to insert.

| Field | Value |
|---|---|
| primary_color | #1EAB46 |
| accent_color_1 | #5F5F5F |
| accent_color_2 | #C0C0C0 |
| vibe | bold |
| layout | Impact |
| primary_intent | quote (Get a Free Estimate) |
| secondary_intent | call |
| hero_title | "Built for Tucson. Built to Last." |
| services | Remodeling, Renovations, Painting, Drywall, Framing, Flooring |
| testimonials | 3 (2 English, 1 Spanish) |

---

## INDUSTRY SECTION MANIFESTS (APPROVED — revised June 4, 2026)

**Concept approved by Steve + Jony on June 1. Full 12-industry manifest approved by Shawn + team on June 4.**

The insight: every Found client gets the same section order (Hero → Services → About → Testimonials → CTA). That's one story for every business type. It's not enough.

Different industries need different sections, different ordering, and different data fields:
- A restaurant needs hours + a menu preview
- A salon needs pricing visible on the services section
- A balloon artist needs a gallery-forward layout where the work sells itself
- A contractor needs a trust strip (licensed, insured, local)
- A spa needs a philosophy section, not just service cards

**Approved implementation direction:**
1. Found chooses the section manifest silently; the owner never picks sections.
2. Q2.5 asks the human sub-industry question: "What kind of business is it?"
3. `companies.sub_industry` stores the answer.
4. Craig and Marcus wire the approved manifest into onboarding and site generation.
5. Real Estate is the 12th industry, scoped to personal brand, lead capture, contact memory, and simple follow-up without IDX/MLS first.

---

## UPGRADE FEATURES (APPROVED)

**[2026-05-28] — Upgrade: Estimates & Quotes**
Approved by: Steve Jobs
Why: Contractors and service businesses live on quotes. This is their #1 admin task after getting a lead.

**[2026-06-04] — Estimates & Quotes upgrade includes deposits, conversion to invoice, final payment, and receipt.**
Approved by: Shawn + Steve Jobs + Craig Federighi + Priya Nair
Why: Service businesses do not just send estimates. They need the full flow: quote, client approval, deposit, work, final invoice, final payment, receipt. Stripe should handle payments; Found should make the workflow simple.


**[2026-07-02] - Estimator builder must be redesigned as a guided tool, not patched as a form.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi + Priya Nair
Why: Live testing showed the estimate builder feels like database entry. Found is supposed to make owners faster and more confident on a job site. The current builder exposes too much of the data model and does not guide the owner's eye or workflow.

Locked direction:
- `New Estimate` becomes a full-screen focused work surface, not a bottom sheet over Found branding.
- Workflow is Customer -> Job -> Work -> Price -> Review.
- Line items are built through an owner-friendly work composer, not spreadsheet-like rows.
- Units stay optional/contextual.
- Customer-facing pages never expose Stripe/setup/payment-configuration issues.
- Owner dashboard may show payment setup warnings; clients should only see clean accept/pay or accept flows.**[2026-07-02] - Payable estimates are the primary customer path; invoices are a fallback/sibling mode, not the default.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi + Priya Nair + Marcus Webb
Why: The customer's emotional decision happens when they read the estimate and decide "yes." Most estimating tools break that moment by sending a separate invoice later. Found should collapse that gap: the public estimate page must make the next step feel natural, immediate, and modern.

Locked product direction:
- The default customer CTA is **Accept & Pay** from the estimate page.
- If a deposit is configured, copy is **Accept & Pay Deposit**.
- If full payment is due, copy is **Accept & Pay Now**.
- Stripe Payment Element should stay embedded so Apple Pay, Google Pay, and cards can appear in the same organic flow where Stripe/account/domain settings allow.
- A quiet secondary text link, **Accept now, pay later**, exists for legitimate cases where the customer is ready to approve but cannot pay immediately.
- Pay-later must not become the default invoice detour. It marks the estimate accepted, keeps the same public page payable, and sends a payment-link email.
- Customer receives a clean receipt/payment confirmation after payment. Owner receives the "you got one" notification.

Implementation principle:
Build **payable estimates** first. Do not build a full invoice system before the estimate decision moment is solved.

**[2026-07-02] - Invoice mode belongs inside the same estimates/payments tool, after payable estimates are stable.**
Approved by: Shawn + Steve Jobs + Craig Federighi + Priya Nair
Why: Some owners do the work after a verbal on-site yes and only need to collect payment. That is real, but it should reuse the same client, line item, tax, payment, receipt, and email engine. A separate POS product would be too much too early.

Locked product direction:
- Add invoice mode as a sibling to estimates: **Estimates | Invoices** or **New Estimate / New Invoice**.
- Estimate means "approve this work."
- Invoice means "this was agreed/done; pay this amount."
- Invoice mode skips the accept step and sends or opens a payment page directly.
- Do not call this POS yet. Future simple language: **Send Invoice**, **Collect Payment**, **Take Payment Now**.
- POS-lite can come later for standing-at-the-counter payment, but the next product step is invoice mode sharing the estimate line-item/payment engine.
**[2026-05-28] — Upgrade: Shopping Cart (simplified, not Shopify)**
Approved by: Steve Jobs
Why: T-shirt sellers, product makers, food businesses need to sell. Keep it elegant and simple.

**[2026-06-04] — Online Menu is an upgrade path for restaurants and food businesses.**
Approved by: Shawn + Jony Ive + Phil Schiller
Why: Food businesses may need more than a static menu preview. The upgrade should support a clean online menu experience without turning Found into a complicated restaurant POS.

**[2026-06-04] — Real Estate is approved as the 12th Found industry.**
Approved by: Shawn + Steve Jobs + Jony Ive + Phil Schiller + Angela Ahrendts + Craig Federighi + Priya Nair + Marcus Webb
Why: Real estate agents and investors are network-heavy, referral-driven, and often stuck with overcomplicated systems like GoHighLevel. Found should give them a personal brand website, lead capture, contact memory, and simple follow-up automation without becoming an MLS/IDX or transaction-management platform. CoachJohnRealEstate.com is the reference customer.

**[2026-06-04] — Pricing questions are industry-specific, not global.**
Approved by: Shawn + Jony Ive + Steve Jobs + Angela Ahrendts
Why: Beauty and food often need visible pricing. Wellness and fitness may need optional starting prices. Home services, landscaping, cleaning, and automotive should not be forced into fixed prices because estimates depend on the job.

**[2026-06-04] — Wellness supports a multi-provider spa/studio branch.**
Approved by: Shawn + Jony Ive + Steve Jobs + Angela Ahrendts + Craig Federighi + Priya Nair
Why: Spa Mambo proves that some wellness businesses need visible pricing, provider/artist profiles, and booking with a specific person. Solo wellness providers should not be forced into that complexity.

**[2026-06-04] — Hours and location are required only for visit-based businesses.**
Approved by: Shawn + Jony Ive + Angela Ahrendts
Why: Food, retail, beauty, wellness, fitness, automotive, and pet services usually need hours/location. Home services, landscaping, cleaning, and events may be service-area or appointment-based, so forcing hours/location would feel like paperwork.

**[2026-06-04] — Testimonials stay optional for every industry.**
Approved by: Shawn + Steve Jobs + Angela Ahrendts
Why: A new business should never be blocked from launching because it lacks testimonials. Social proof helps, but it is not required for the magic moment.

**[2026-05-28] — Upgrade: Shared Gallery Link**
Approved by: Steve Jobs
Why: Show a client their project in progress. One shareable link. No login required for the client.

**[2026-05-28] — Upgrade: Custom Domain**
Approved by: Steve Jobs
Why: Owners who already have a domain deserve to use it. barriobuilders.com, not barriobuilders.foundco.app.

---

## PRICING (APPROVED)

**[2026-05-28] — Solo: $19/mo (1 admin). Owner: $39/mo (1 admin + 3 workers). Team: $59/mo (1 admin + 10 workers). Extra worker seat: $9/mo.**
Approved by: Steve Jobs + Phil Schiller
Why: Under $40/month for the Owner tier — accessible for a small business, profitable at scale. The goal is recurring revenue, not a one-time payment.

---

## PHASE DECISIONS

**[2026-05-28] — Phase 1: Build and perfect the Barrio Builders website. Prove the template works. This is the guinea pig phase.**
Approved by: Steve Jobs
Status: ✅ Complete as of May 29, 2026

**[2026-05-29] — Phase 2: Build the onboarding flow. Owner answers questions → site is generated automatically.**
Approved by: Steve Jobs
Status: 🔨 Current phase

**[2026-05-28] — Phase 3: PWA polish — in-app camera, two-flag curation UI, admin dashboard, worker app, gallery sync, social export.**
Approved by: Steve Jobs
Status: ⏳ Upcoming

**[2026-05-28] — Phase 4: Capacitor wrap → App Store (Apple) + Google Play.**
Approved by: Steve Jobs
Status: ⏳ Upcoming

**[2026-05-28] — Phase 5: Stripe billing, upgrade features, foundco.app marketing site.**
Approved by: Steve Jobs + Phil Schiller
Status: ⏳ Upcoming

---

## JUNE 12, 2026 DECISIONS

**[2026-06-12] — Slug strategy: preferred → preferred-city → preferred-4hex. No industry in slug. No -2 suffixes. CamelCase input is split at uppercase boundaries.**
Approved by: Shawn + Craig Federighi
Why: Industry segments create ugly URLs (barriobuilders-roofing). Numeric suffixes look auto-generated and cheap. CamelCase splitting (BarrioBuilders → barrio-builders) lets owners type naturally. The three-step fallback chain produces clean, human-readable URLs at every tier.
Implementation: `splitCamelCase()` normalizes input → preferred slug checked first → append `-{city}` → append `-{4 hex chars from nanoid}`.

**[2026-06-12] — Dark navbar flag: `navbar_dark boolean DEFAULT false` added to companies table (migration-028).**
Approved by: Shawn + Craig Federighi
Why: Some businesses (nightclubs, barbers, dark-vibe contractors) need a dark navbar on a light-bodied site without going full dark mode. The flag gives them that without building a separate vibe.
Implementation: `navbar_dark = true` → navbar background becomes `#111111`, logo always uses `logo_white_url`.

**[2026-06-12] — Two-logo system: `logo_url` for light backgrounds. `logo_white_url` for dark backgrounds. Owner uploads both during onboarding.**
Approved by: Shawn + Jony Ive
Why: A dark logo disappears on a dark navbar. Many owners already have a white version of their logo for merchandise or dark backgrounds. The system should use the right one automatically — the owner should never see their logo disappear.
Implementation: navbar dark → use `logo_white_url` (fallback to `logo_url` + drop-shadow). Footer always uses `logo_white_url`.

**[2026-06-12] — Custom domain: connect-domain page, Vercel API (not manual DNS instructions). No domain registrar — owner brings their own.**
Approved by: Shawn + Craig Federighi
Why: Telling an owner to log into their registrar and enter DNS records is too much friction. Found should handle the Vercel domain assignment automatically and tell the owner exactly which DNS record to add — one instruction, one field.
Implementation: `/connect-domain` page → owner types domain → Found calls Vercel API to add the domain to the project → instructions displayed.

**[2026-06-12] — Welcome email fires on site creation via Resend. Subject line: `[Name] is live.` (not a sentence, a statement). From: hello@foundco.app.**
Approved by: Shawn + Jony Ive + Angela Ahrendts
Why: The old subject (`Your site is live — [Name]`) sounded like a notification. `[Name] is live.` sounds like a headline. The email is a moment, not a system message. Period at the end — period. Not an exclamation mark.
Implementation: Server action in `onboarding/actions.ts` calls Resend after `createCompany()`. Fire-and-forget (does not block the reveal screen).

**[2026-06-12] — Pricing revised. Old tier structure ($19/$39/$59) is retired. New structure: Found $39/mo, Found Pro $69/mo, Found Business $99/mo. Founding Member rate: $29/mo locked forever for first 25 clients.**
Approved by: Shawn + Steve Jobs + Phil Schiller (Jony leads, Steve approves)
Why: The old $19 Solo tier left money on the table and undersold the product. $39 is still accessible for a small business owner and positions Found against Squarespace properly. Founding Member creates urgency and rewards early adopters without discounting the product permanently for the general market.
Billing model: 14-day free trial, card required at onboarding start, charged on day 15.

| Tier | Price | Workers | Custom Domain | Photo Pipeline | Notes |
|---|---|---|---|---|---|
| Found | $39/mo | None | ❌ | ✅ | Base plan |
| Found Pro | $69/mo | Unlimited upload-only | ✅ | ✅ | + contact DB, lead follow-up, copy regen |
| Found Business | $99/mo | Unlimited | ✅ | ✅ | + booking, quotes, reviews, social export |
| Founding Member | $29/mo | None | ❌ | ✅ | First 25 clients, locked forever |

**[2026-06-12] — Photo pipeline (❤️ heart + ⭐ star curation) is a base feature of ALL plans, not a Pro upgrade.**
Approved by: Shawn (decision made explicitly June 12)
Why (Shawn's words): "Even a single user will love to be able to mark photos for their website and for their social media." The photo pipeline is the daily habit that keeps owners subscribed. It is the differentiator that makes Found feel alive after launch — not just a website that sits there. SEO benefit: fresh photos on the website = Google sees active business = better local search ranking.
One photo → four uses: website gallery/hero sync + social exports (IG 1080×1350, FB 1080×1080) + quote/estimate attachments + shareable client gallery links.

**[2026-06-12] — Stripe for Found Co. is a separate account under the same login, not mixed with Say It Marketing.**
Approved by: Shawn
Why: Found Co. billing must be isolated — separate bank account, separate API keys, separate Stripe balance and payout schedule. Two businesses under one Stripe login is the correct approach; mixing keys would create a financial and operational mess.
Implementation: Stripe login → "New account" → named "Found Co." → own bank → sandbox API keys first → live keys after billing code is tested.
Vercel env vars: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (browser-safe, publishable key) + `STRIPE_SECRET_KEY` (server-only, secret key). Both added to Vercel project as of June 12, 2026.

---

## LEADS & INBOX SYSTEM (APPROVED — June 17, 2026)

**[2026-06-17] — Leads and Inbox are two views into one unified contact/conversation system.**
Approved by: Shawn
Why: They look like two separate features but they share one underlying data model. Leads = the list view (who, when, source, status). Inbox = the conversation view (the thread). Tapping any lead opens its conversation thread. Replying from either view writes to the same thread. Think iPhone Contacts + Messages — two entry points, one system.

**[2026-06-17] — Leads can enter the system from multiple sources. Each lead carries a source tag.**
Approved by: Shawn
Sources:
1. **Website form** — someone fills out the contact/estimate form on the client's Found site. Automatic. Always works.
2. **Manual entry** — owner is at a networking event, birthday party, family gathering. They open Found, tap "Add Lead", enter a name and number. That's it. Phone book simplicity. No required fields beyond name + one contact method.
3. **Business card scan** — owner takes a photo of a business card inside Found. System reads the card (OCR) and pre-fills name, phone, email. Owner confirms and saves. One tap to add to leads.
4. **Abandoned onboarding** — someone went through the Found onboarding flow, saw their site, but didn't activate (no credit card). These are warm leads for Found Co. itself, not for the client's business. They appear in the leads system with source = "onboarding" and status showing what's been sent and what hasn't.
5. **Future sources** — referral links, social DMs, QR code scans. Not in scope now but the source tag system must be extensible.

**[2026-06-17] — Lead temperature: Hot, Warm, Cold. Owner sets it manually. System suggests it based on recency and activity.**
Approved by: Shawn
Why: Owner needs a fast visual read of where to focus energy. Not a scoring algorithm — just a simple signal. Hot = act now. Warm = follow up soon. Cold = not urgent.

**[2026-06-17] — Each lead shows its communication status inline — what's been sent, when, and whether it's been opened or replied to.**
Approved by: Shawn
Examples: "Auto-reply sent · 2 hours ago", "Follow-up sent · Yesterday · No reply", "Replied · 3 days ago"
Why: Owner should never have to wonder "did they hear from me?" The status is right there on the lead card.

**[2026-06-17] — Tapping a lead opens its full conversation thread (Inbox view). The two tabs are UI organization, not separate systems.**
Approved by: Shawn
Why: Leads tab = organization and overview. Inbox tab = active working surface. Clean separation for UX, but one data model underneath. A lead without any messages still has a conversation thread — it's just empty, waiting for the owner to start it.

**[2026-06-17] — The lead system is a phone book, not a CRM. Name and one contact method is enough to create a lead.**
Approved by: Shawn
Why: Salesforce, HubSpot, GoHighLevel — all too heavy. A small business owner at a party should be able to save a lead in under 10 seconds. Required fields: name + (phone OR email). Everything else is optional. If it feels like paperwork, we've failed. This is the same standard as the onboarding flow — it should feel like talking to a friend, not filling out a form.

**[2026-06-17] — Abandoned onboarding leads (people who saw their site but didn't activate) are a special lead type for Found Co. internal use.**
Approved by: Shawn
These appear in the Found admin system (not the client dashboard). They show:
- What the site looks like
- What emails/messages have been sent to them
- A one-tap "Send them their site link again" action
- Their activation status
Why: These are warm leads who already saw the product. They need a gentle, automated nudge sequence — not a sales call. The system should handle the follow-up automatically with the owner's (Shawn's) approval.

**[2026-06-17] — Upgrade upsells appear contextually inside the dashboard based on industry.**
Approved by: Shawn
Examples:
- Restaurant owner → sees "Add Online Ordering" in the More/Upgrades section
- Service business → sees "Add Estimates & Quotes"
- Any owner → sees "Add Custom Domain", "Add Online Store"
Upgrades are surfaced based on `company.industry` and `company.sub_industry` — a tutor should never see "Add Online Menu." A food truck should never see "Add Estimates & Quotes."
Why: Relevant upgrades feel like helpful suggestions. Irrelevant ones feel like spam. The system should know who you are and show you only what makes sense for your business.

**[2026-06-17] — Approved upgrade paths (from prior decisions + this session):**
- Online Menu / To-Go Ordering (restaurants, food trucks, home bakers)
- Online Shopping Cart (retail, makers, product businesses)
- Estimates & Quotes with deposit → invoice → payment → receipt flow (contractors, home services, landscaping, cleaning, automotive)
- Custom Domain (all plans)
- Shared Gallery Link (show clients project progress)
- Booking / Appointments (wellness, beauty, fitness, tutors, pet services)
- Social Export (photo pipeline → formatted for IG/FB)
- Worker Seats (Pro and Business plans)
- Contact automation / follow-up sequences (Pro plan)


---

## DASHBOARD UX & NAVIGATION (APPROVED — June 17, 2026)

**[2026-06-17] — Mobile is the primary product. Desktop/tablet is the power view. Every feature ships mobile-first.**
Approved by: Shawn
Why: Small business owners are on their feet, in the truck, between jobs. The app must work perfectly in a 60-90 second session with one hand. Desktop is for when they have time — it gets more data density and a sidebar layout, but it is never the primary design target.

**[2026-06-17] — Bottom navigation: 5 items. Home · Leads · Camera · Contacts · More**
Approved by: Shawn
Why: Five is the Apple standard maximum for bottom nav. Each item represents a distinct daily intent. Site editing lives inside More because owners don't edit their site daily — they check leads, add photos, and talk to customers daily.

Nav item definitions:
- **Home** — pulse dashboard + quick action shortcuts
- **Leads** — all leads and conversations (list view + inbox view toggled at top of screen)
- **Camera** (center, prominent) — daily action button. Opens: Add Photo (→ staging area) or Scan Card (→ leads or contacts). The heartbeat of daily usage.
- **Contacts** — business phone book. Vendors, subs, suppliers. Tap to call/text/email.
- **More** — My Site (edit), Plan & Billing, Upgrades, Settings, Help

**[2026-06-17] — Leads and Inbox are one tab with a segmented control toggle, not two separate bottom nav items.**
Approved by: Shawn
Why: They are the same system. Splitting them into two nav items wastes a slot and confuses owners. A segmented control at the top of the Leads tab ("Leads · Inbox") gives clean access to both views. Tapping a lead from the list view opens its conversation (inbox view). One tab, two views, zero confusion.
Backup: If user research shows owners are confused by the toggle, split back into two nav items and move Camera into a floating action button. This is the documented fallback.

**[2026-06-17] — Home screen is a pulse dashboard + launchpad, not just a summary.**
Approved by: Shawn
Structure (top to bottom):
1. **Pulse number** — the one thing that matters most right now. New leads since last open, or site visitors this week if no new leads. One number. Large. Quiet.
2. **Top unactioned lead** — most recent lead that hasn't been replied to. Name, what they asked, two buttons: Reply and Call. If caught up: "You're caught up." in Signal Green.
3. **Quick action buttons** — Add Lead, Add Photo, Share My Site, View Site. These are shortcuts to actions, not navigation to tabs.
4. **Weekly snapshot** — site visitors, leads this week, photos approved. Small visible wins showing Found is working even when the owner isn't looking.

**[2026-06-17] — Camera button is center bottom nav, most prominent position.**
Approved by: Shawn
Why: Capturing photos and leads on the go is the daily habit that makes Found irreplaceable. Dead center = most important action. Tap it → two choices only: Add Photo or Scan Card. No other options at that moment.
Scan Card → one question: "Is this a customer lead or a business contact?" → routes to Leads or Contacts accordingly.

**[2026-06-17] — Three things drive daily habit. Every feature decision must serve at least one of these.**
Approved by: Shawn
1. **Notifications that feel personal** — not "You have a new lead" but "Sarah just asked about your pricing." Specificity pulls the owner back in.
2. **Something completable in under 3 taps** — reply to a lead, add a contact, approve a photo. The app rewards opening it because something always gets done fast.
3. **Visible progress** — pulse number going up, site visitors increasing, photos on the website updating. Small wins that prove Found is working for them.

**[2026-06-17] — Desktop/tablet layout is a sidebar nav with more data density. Not designed first.**
Approved by: Shawn
Desktop differences:
- Left sidebar replaces bottom nav
- Leads and Inbox become side-by-side columns (email client style)
- Home becomes a proper dashboard with more metrics visible
- Camera button becomes an "Add +" button in top right
- More whitespace, more information per screen
Built after mobile is complete and stable.

**[2026-06-17] — Site editing lives in More, not in the main nav.**
Approved by: Shawn
Why: Owners do not edit their site daily. It should be accessible but not prominent. More → My Site → tap to edit hero text, about text, services. Non-technical. No CSS, no design tools. Text and photos only. Structure is immutable.

**[2026-06-17] — Contacts tab: self-contained for launch. Tags/categories for filtering. Native OS for calls and texts.**
Approved by: Shawn
Features at launch:
- Name, phone, email, notes
- Tags: Vendor, Subcontractor, Laborer, Supplier — owner can add custom tags
- Filter by tag ("show me all my drywall guys")
- Tap phone → native OS dial
- Tap text → native OS Messages (pre-filled number)
- Tap email → native OS Mail (for contacts) / Found inbox (for leads)
- Business card scan → drops here or into Leads based on owner's one-tap choice at scan time
Not in launch: job assignment, payment tracking, referral partner tracking, subcontractor scheduling

**[2026-06-17] — Referral partners (realtors, insurance agents who send business) are sidelined for post-launch.**
Approved by: Shawn
Why: Important relationship type but adds complexity. For launch, owners can tag a contact as "Referral" using the custom tag system. A dedicated referral tracking feature (track who sent you which jobs, stay in front of them automatically) is a future Pro feature.


---

## PHOTO PIPELINE & REVISED NAVIGATION — INITIAL CONCEPT (June 17, 2026)
### ⚠️ STATUS: INITIAL CONCEPT — NOT FINAL. Document for discussion. Subject to change after testing.

**[2026-06-17] — CONCEPT: Photos is a core daily tab, not a secondary feature. Nav revised accordingly.**
Status: Initial concept — Shawn approved for exploration
Why: A business owner taking photos of their work and turning them into website and social content is a primary daily action equal to checking leads. It cannot live inside More or be a secondary action. It belongs in the main nav.

**[2026-06-17] — CONCEPT: Floating camera button replaces Camera as a bottom nav item.**
Status: Initial concept
Proposed: A floating action button (FAB) positioned above the center of the bottom nav — always visible on every screen. Tap it → two choices: Take Photo (→ Photos queue) or Scan Card (→ Leads or Contacts).
Why: Frees up a nav slot for Photos as a full tab while keeping camera capture always one tap away from anywhere in the app. Similar pattern to Instagram's camera.
Fallback if FAB feels cluttered: bring Camera back as center nav item and move Photos inside it.

**[2026-06-17] — CONCEPT: Revised bottom nav — Home · Leads · Photos · Contacts · More**
Status: Initial concept
Changes from previous nav decision:
- Camera removed as nav item → becomes floating action button
- Photos added as dedicated nav tab (was previously only accessible via Home quick action)
- Everything else unchanged

**[2026-06-17] — CONCEPT: Photos tab has three internal views toggled at top — Queue · Website · Social**
Status: Initial concept

**Queue view:**
- Every photo taken through Found's camera, unreviewed
- One photo at a time, card-style (think Tinder swipe or stacked cards)
- Three actions: ❤️ Heart (website), ⭐ Star (social), or dismiss
- Fast. Designed for a 60-second break between jobs.
- A photo can be both hearted AND starred — independent flags as per original decision

**Website view:**
- All hearted photos in one place
- Owner taps a photo → assigns it: Hero image, Gallery, About section, or "Let Found decide"
- Found auto-suggests placement based on photo composition (portrait vs landscape) and what sections need photos
- Changes queue to update the live site — owner sees it reflected immediately

**Social view:**
- All starred photos, already formatted with brand typography and colors
- Found auto-applies: business name, brand font, brand color overlay — matching their site vibe
- Owner sees a preview, edits caption if they want, then shares directly or saves to camera roll for posting
- Before & After: select two photos → Found creates a side-by-side branded graphic automatically. One tap. No design skills needed.

**[2026-06-17] — CONCEPT: Before & After is a one-tap social post type inside the Social view.**
Status: Initial concept
Why: Before/after is the highest-performing content type for service businesses (contractors, cleaners, landscapers, beauty, wellness). It would cost $50 on Canva and 30 minutes of work. Found does it in one tap because the owner already captured and starred the photos. This is a genuine differentiator — nothing in this market does this automatically with brand-matched typography.

**[2026-06-17] — CONCEPT: Photos stay inside Found, not in the device camera roll.**
Status: Initial concept — needs legal/privacy review before shipping
Why: Camera roll is chaos. Business photos mixed with personal photos. Found's camera captures directly to Found's staging area — the owner's creative content stays organized, branded, and ready to use without digging through hundreds of personal photos.
Open question: Should owners have the option to also save to camera roll? Probably yes as an opt-in. Needs Angela's input on the opt-in UX.
Privacy note: Photos stored in Supabase storage bucket per company. Owner owns their photos. Found does not use them for training or any purpose other than displaying on their site and social exports.

**[2026-06-17] — CONCEPT: Social export formats at launch — Instagram (1080×1350 portrait), Facebook (1080×1080 square).**
Status: Initial concept
Future formats: Instagram Story (1080×1920), LinkedIn (1200×628), Google Business post
Why: IG and FB cover the majority of small business social media. Ship those first, add formats based on what owners actually use.

---

### OPEN QUESTIONS FOR TEAM (Photos & Nav concept)
- Angela: What's the right opt-in UX for "also save to camera roll"?
- Jony: Does the FAB above the nav feel right or does it create visual clutter on the home screen?
- Craig/Marcus: Supabase storage bucket structure for per-company photo staging — what's the migration look like?
- Steve: Does Before & After belong at launch or Phase 2?
- Shawn: ✅ DECIDED — Found prepares the image and saves to camera roll. Owner posts manually. Direct social API integration (Instagram, Facebook OAuth) is a future Pro upgrade. Keeps launch clean and avoids API compliance overhead.

**[2026-06-18] — Leads never convert to a separate entity/table. Temperature (hot/warm/cold) is the permanent mechanism for tracking lead status, including closed/won customers.**
Approved by: Shawn
Why: Found has no invoicing/payments/job-tracking system, so there is no real event the system could ever detect automatically to know "this lead is now a paying customer" — it would always require manual input. Rather than build a conversion feature or a separate customers table, the simpler and more honest model: a lead record describes how someone found you, and that never changes. Temperature is already editable per-lead (via the Lead detail sheet built June 18) and is sufficient to represent where things stand — including marking someone effectively "closed" by setting them hot/however the owner wants to use it. No new status field, no customers table, no auto-detection logic. Revisit only if Found ever adds real invoicing/payments, which would create an actual signal worth automating against.

**[2026-06-18] — Avatar color in Leads/Contacts is identity-based (Apple Contacts style), never status-based.**
Approved by: Shawn
Why: Avatars were previously colored by lead temperature (hot/warm/cold). Since most leads default to "warm," nearly every avatar rendered the same orange — flagged by Shawn as a visual inconsistency, and also a design smell: status and identity were competing for the same visual slot. Apple's own system (Contacts, Messages) assigns avatar color by a deterministic hash of the person's name from a small fixed palette of muted/desaturated colors — same person, same color, everywhere, forever, with zero connection to any status field. Found now does the same via `avatarColorFor()` in `src/lib/dashboard/typography.ts`. Temperature keeps its own separate colored badge/pill — the two systems no longer overlap.

**[2026-06-18] — Typography/contrast fixes must preserve Found's existing light/heavy weight brand voice, never flatten it toward generic system-UI bolding.**
Approved by: Shawn
Why: An early draft of the shared typography system made all large page titles bold (700 weight) in the name of "matching Apple's contrast." Shawn caught this immediately — Found's large titles being light-weight (300) paired with heavy-weight (800-900) uppercase tracked-out labels is an already-approved, deliberate brand signature (see DESIGN_DECISIONS.md), not a readability bug. The actual problems were font SIZE (too small, e.g. 8-13px in places that should be 15-20px) and OPACITY (too faint, e.g. 0.2-0.45 on body text that should never go below ~0.55), not font weight. Going forward: any contrast/legibility pass should fix size and opacity floors while explicitly preserving Found's existing weight personality, never bolding things "for contrast" as a substitute.

**[2026-07-06] - Active Business accounts should not repeat included tools on More.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi
Why: Business owners do not need to be resold tools they already have. More should show usable business tools, missing add-ons when relevant, and quiet account status. `Included Business Tools` is only useful as upgrade/add-on education before the owner has the tools.

**[2026-07-06] - Schedule tabs stay available while scrolling; empty states define tab jobs.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi
Why: Calendar, Bookings, and Hours are separate jobs. Owners should understand that Calendar is this week, Bookings is history/detail, and Hours is setup. The tab switcher can stay sticky, but the title should not freeze or crowd the work.

**[2026-08-09] - Photos language is locked: Heart = Favorites, Gallery icon = public Gallery, Use on page = page placement.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi + Marcus Webb
Why: Heart psychologically means favorite. Using it for website publishing creates confusion. The four-square Gallery icon maps to the Gallery tab and public website gallery/New Arrivals. `Use on page` is the deliberate action for assigning a photo to a specific website section such as Home top, Home bottom, About, Services, Contact, or Products/Menu.

**[2026-08-09] - Featured Update must be managed from Edit Website, not Photos.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Marcus Webb
Why: Featured Update is a composed homepage promotion with headline, supporting line, button, destination, style, and optional image. Choosing it from Photos made owners think a picture alone controlled the whole promotion. The owner should edit that feature where the whole feature is visible.

**[2026-08-09] - For service industries, Photos uses Jobs instead of Albums.**
Approved by: Shawn + Steve Jobs + Jony Ive + Angela Ahrendts + Craig Federighi + Priya Nair
Why: HVAC, builders, plumbers, installers, photographers, and similar businesses think in jobs/projects at a customer location, not generic albums. The Jobs workspace should collect customer context, location context, and photos in one place while still keeping every photo in All Photos.

**[2026-08-09] - New Job starts with job name first.**
Approved by: Shawn + Steve Jobs + Angela Ahrendts
Why: On-site, the owner thinks "Bathroom Remodel" or "AC Install" before they think through a database form. Job name first also makes sharing and later estimate creation clearer.

**[2026-08-09] - Shared job pages hide street address by default.**
Approved by: Shawn + Steve Jobs + Angela Ahrendts + Priya Nair
Why: Job pages are meant to be shareable with clients and potentially social platforms. A street address can be private or sensitive. Until there is an explicit owner control for shared-link privacy, the public page should not expose the address by default.

**[2026-08-09] - Shared job page should not repeat the business name as an eyebrow above the title.**
Approved by: Shawn + Jony Ive + Steve Jobs
Why: The business logo/header already communicates brand identity. Repeating `Barrio Builders` above `Kitchen Remodel` creates visual redundancy and makes the page feel less premium.

**[2026-08-09] - Shared job OG image should be one strong photo plus business identity only.**
Approved by: Shawn + Jony Ive + Marcus Webb
Why: iMessage/Facebook already show the title and URL below the image. Repeating the job title, customer name, or address inside the OG image makes the card noisy and can leak private context. The preview image should make the business look good: one photo, logo/fallback identity, no collage clutter, no arbitrary accent strip.

**[2026-08-09] - Public shared job photos open in a black full-screen viewer.**
Approved by: Shawn + Jony Ive + Chris Lattner
Why: The shared job gallery is a client-facing showcase. Tapping a photo should feel modern and premium, not like a small modal card over a web page. The viewer should use a black stage, quiet controls, and no page bleed-through.

**[2026-08-09] - Dashboard loading states should use the Found skeleton/spinner pattern.**
Approved by: Shawn + Jony Ive + Craig Federighi
Why: Raw `Loading...` text and corrupted loading copy make the app feel broken, especially on mobile network transitions. Loading should feel intentional and branded while data arrives.

**[2026-08-09] - Jobs must become the bridge between Photos and Estimates.**
Approved by: Shawn + Steve Jobs + Craig Federighi + Priya Nair
Why: Service owners need one flow: create a job at a location, capture photos/notes, write an estimate, collect payment, and share progress/results. Found should beat CompanyCam for small businesses by being lighter, faster, and connected to estimates/payments.


## [2026-12-13] One inbox, fixed types, industry names
Every customer request is stored in `leads` with a saved `type` that never changes (inquiry, estimate_request, reservation_request, online_order, shopping_order, manual, ...). Internally (team, staff, any AI) we always call them leads. Owners see their industry's word, from one naming function used by both the dock and the page title. Owners cannot pick an inbox type; Found HQ can override it for an unusual business. When one inbox holds more than one kind, filter pills show. Approved by Shawn after a team round.
