# BRIEF.md - Found Co. / found-websites

## December 12 — FoundCo Android app

The Android app lives in `mobile/android` (same Capacitor app, opens `my.foundco.app`). GitHub builds the Google Play file; see the [mobile runbook](mobile/README.md). Upload key secrets and the first internal-testing upload are pending.

## December 11 — FoundCo iPhone beta

The iPhone app lives in `mobile/` on `main`. It opens the live `my.foundco.app` dashboard, so website releases reach the app instantly; only changes under `mobile/` start a new TestFlight build (automatically, via Codemagic). Read the current [handoff](SESSION_HANDOFF.md), the [mobile runbook](mobile/README.md) and the [store audit](docs/foundco-store-readiness.md).

## November 30 — Full-display camera live; iPhone acceptance pending

Shawn approves pushing the tested full-display UI for his iPhone test and requires
deployment/client protection checks. Clean cc5c01788ced3d68a35d7ea883c41078091a3ceb
pushed after fresh-main ancestry verification. Vercel E433XTKN1NgbpWziEsFsKQvCS4tm
is production READY at that exact SHA; GitHub Actions46527239552 completed success.
All12 existing read-only live checks pass: dashboard/Photos, anonymous denial,
wrong-account rejection, authorized upload context and all four client websites
(plus Hiram Gallery). No customer uploads, messages or billing changes performed.
Physical new-UI acceptance remains open: test Photo/Video in both orientations,
available zooms and saved playback. Automated checks do not prove iPhone behavior.

## November 30 — Full-display camera UI implemented locally; NO PUSH

Shawn approved full-display whole-frame fit, floating controls and hiding unusable
zoom choices; preserve the working camera and wait for review before pushing.
Only CameraSheet presentation/rendering changes. Independent engineering confirms
all27named functions exactly match the phone-tested baseline; acquisition,
orientation, capture, zoom handlers, codecs, bytes and recovery are unchanged.
No reserved opaque header/dock; same Photo crop and whole Video fit the entire
display behind compact overlays. Unsupported zooms are absent; temporary busy/
recording disables remaining choices without changing their membership.
Independent Jony design and separate Steve product reviews recommend the local
draft for Shawn review. All14readiness groups and full UI/recovery, profile, zoom,
persistence and short-screen checks pass. Frozen production build exits0 with
TypeScript/all89pages and unchanged reviewed source hash. Tested draft and normal
MDs are saved locally for Shawn review; no push/deploy or new physical UI acceptance.

## November 30 — iPhone capture passes; full-display UI revision requested

Shawn confirms live996fd0b Photo and Video work in portrait and landscape and save
faster. This closes those specific field checks, not every recovery/zoom scenario.
He rejects the current UI and requests maximum display use plus only usable zooms:
hide unavailable0.5 and other unsupported magnifications instead of disabling them.
Independent design/product/engineering reviews recommend full-display viewfinder
with floating controls, removing reserved opaque header/dock space. Preserve the
working capture/saving path and truthful saved-frame geometry. Separate product
cross-review accepts full-display whole-frame fit and withdraws full-cover/boundary
proposal. Visible reconciled UI scope awaits Shawn's implementation approval.
No new application change or publication for this request yet. See current handoff.

## November 30 — Restored camera and bottom controls live; phone acceptance open

Shawn cannot view the draft images but explicitly says to push. This authorizes
publication, NOT a claim he visually approved or physically tested the layout.
Tested app996fd0b45eb55d80d61cc2315b6a01aeefd45f57 pushed after fresh ancestry check.
Vercel dpl_BPqKYn8Qu2kkrmzCCYzQHvVyB2uz is READY for this exact production SHA;
Actions46515285507 Build job142189091161 completed SUCCESS. All12read-only
dashboard/auth/four-client checks pass. No client media/messages/billing writes.
Earlier NO PUSH notes are historical; visual/affected-iPhone acceptance remains open.

## November 30 — Restored camera and iPhone-style review draft; NO PUSH

Shawn approved restoring the prior working camera and preparing a familiar layout,
then explicitly rejected the landscape side rail. Latest direction: zoom above
the central shutter, preview left/flip right, Photo–Video below, in both poses.
Shawn must see and approve the actual draft before publication.

Local readiness/capture basis is `9ee7248`, which Shawn reports worked on his
iPhone before `032c77f`. The local restore has NOT been tested on his phone.
Keep original photo/video bytes, device recovery, codecs/compression, billing and
Gallery publication unchanged. Layout maps the existing Photo crop into bounded
preview; Video shows its whole frame. No new modes or claimed native features.

Independent design and separate product reviews initially held the small-landscape
draft. Revised measured letterbox header enlarges the image without covering it;
both now recommend the concrete draft for Shawn's visual approval. Engineering
found/fixed zoom uncertainty and torch interactions; final source review has no
remaining concrete blocker. Frozen browser checks and production build pass
(exit0, TypeScript and89pages), with reviewed source unchanged. Local review draft
is saved; NO PUSH. GitHub main remains ae2254b/current rejected app source032c77f.
See SESSION_HANDOFF.md for evidence, limits and review-image paths.

## November 30 - Physical iPhone camera regression: acceptance FAILED

After032c77f, Shawn reports Video frame isn't ready before recording, with
Restart camera repeating the failure. He now confirms prior9ee7248 captured both
photo/video orientations successfully. Release/build/HTTP checks passed but did
NOT establish iPhone camera success. Treat current release as failed physical
acceptance. No new rollback/app change authorized yet; urgent independent team
audit and containment proposal in progress. Landscape preview/control overlap is
confirmed in source and requires separate bounded-preview layout proposal.
Compression/profile/queue did not change in this release. See current handoff.

## November 30 - Camera reconciliation live and verified

Shawn explicitly approves push after local reconciliation/review. App032c77f6f57eee0f3b44ca321681a84da44ac0ee
is live. Vercel dpl_7FxCmbeWdRsAB8nopD8qEP9itpDb READY/exact production SHA;
GitHub Actions46449210456 Build job141954782439 completed SUCCESS. All12read-only
dashboard/auth/four-client checks pass. No live media/customer/billing writes.
Physical iPhone acceptance remains open. Earlier no-push entries are history.

## November 29 - Approved camera reconciliation prepared locally; NO PUSH

Shawn approves reconciling both fixes, protecting clients and testing before review;
explicitly forbids push until review. Local merge preserves both histories:
84d41b8 via091b698 and remote9ee7248. CameraSheet/helpers retain the measured-frame
contract; live dashboard manifest any is preserved. Modern/legacy/viewport rotation
coverage is integrated as recheck-only behavior, not screen-selected output.
Slow/irregular delivery concern did not reproduce: existing helper remains unchanged;
new regressions preserve frozen-frame rejection. No crop/codec/queue/layout change.
Browser readiness/upload UI, helper/profile, persistence,84recovery groups, TUS and
native Chromium recording/decode and15media-integrity browser groups pass.
Independent final engineering/source and six-fixture design reviews pass. Frozen
production build exits0 (TypeScript and89pages); reviewed source hashes unchanged.
Local merge is saved for Shawn review. Physical iPhone acceptance remains open. No push,
deployment or live customer writes; production remains9ee7248. See current handoff.

## November 29 - Live camera verified; reconciliation proposal awaits Shawn

Fetched main read-only:9ee7248 is actual production, Vercel deployment
dpl_4PmCsijqdGkoEQTqt7H3yFmSZLJ1 READY/exactSHA with production aliases;
Actions46125247197 SUCCESS. Existing12read-only live/auth/four-client checks pass.
Two independent AI reviewers (engineering; Jony design with Steve product lens)
recommend reconciling histories around local84d41b8 measured-frame/stop-retain
behavior, not a mechanical merge. Engineering flags100ms freshness tolerance for
slow-frame qualification before adopting it. Visible findings given to Shawn.
Proposed application reconciliation needs Shawn scope approval; no merge/app
edits/publication performed. Keep live manifest any unchanged pending separate
landscape qualification; no silent global rotation rollback. See current handoff.

## November 29, 2026 - Repository reconciliation required before release

Read-only audit found divergent camera commits: this checkout is84d41b8, while
actual GitHub main is9ee7248c8a67f4aafcdc9584d76adccc25007a93. Both descend
from298323c; do not push this checkout over main or treat either as integrated.
Remote source changes screen-led Video targeting and dashboard manifest rotation;
local source adds strict moving-frame checks and stop/retain behavior. GitHub main
reports Vercel success and Build46125247197 success, while its MDs still say
publication pending. Exact deployed-SHA/live checks and physical acceptance are
not reverified by this audit. Reconcile source, approval history and existing MDs
before further release. Store readiness work remains open; see SESSION_HANDOFF.

## November 27 - Phone-led Video release ready, not yet published

Approved bounded camera behavior is implemented and qualified.21actual React/
Chromium integration groups, full camera upload UI/recording-profile suites, strict
moving-frame helper tests and native detached-playback check pass. Independent
Zeno engineering and Jony source/targeted visual reviews found no remaining blocker.
Final production build exits0; saved log and result are in ignored camera-upload/
phone-led-build.log and phone-led-build-result.json. Reviewed source hashes are
unchanged. No physical iPhone success claim; orientation/stop-retain/playback test
remains open. Source and existing MD records are saved in the local release commit.
Publication and GitHub/Vercel/live-client verification remain the next step.


## November 27 - Phone-led Video and stop/retain behavior approved

Shawn approves the team's proposed behavior, with physical verification still
required. Video no longer offers a manual Portrait/Landscape output picker. It
observes delivered, settled, advancing camera frames and accepts measured9:16 or
16:9 (one-pixel rounding allowance); screen/device rotation is a recheck trigger,
never evidence by itself. Photo Frame controls and source-quality capture remain.

Main implements CameraSheet integration; independent helper agent owns new strict
video observer/playback checks in cameraOrientation and helper tests. A separate
agent owns actual React/browser and handler regressions. Zeno independently reviews
async start, scope, geometry stop and cleanup; Jony independently reviews UI scope.
No camera layout rebuild, media transformation, queue/storage schema or codec change.

Record taps request a fresh moving-frame check and snapshot framing. A measured
geometry change while recording stops via existing finalize/retain path, no automatic
restart and no promise the interrupted clip stayed uniform. Cause feedback is
separate from actual local/cloud save state; per-clip review cause is session-local,
not a new durable storage field. Unknown-MIME originals remain retained too.
Post-finalization checks restore readiness even when no further resize event fires.

Foreground return, media resize and rotation invalidate/recheck readiness. Pending
start cancellation guards close/mode/scope/hidden-page races. The passive Video
header shows measured ratio/orientation only. Idle turn-phone promise was withheld
pending physical evidence; no extra toast/banner/card. Existing status slot reports
preparation and exceptions. Camera mockup/preview-crop rebuild remains separate.

Application qualification/reviews/build are in progress; nothing new is published.
Physical iPhone entry/turn/orientation-lock/resume, stop/retention and original-file
playback are still required, and PWA background recording/upload is not promised.


## November 27 - Visible phone-led Video proposal, awaiting approval

Actual independent Jony-role review recommends familiar phone-led Video, removing
the misleading manual Video Portrait/Landscape picker after verification. Photo
Frame controls and saved output remain unchanged. Stage functional qualification
before the separate bounded-preview/dock and photo-source-crop alignment rebuild.

Independent engineering review recommends observing delivered frames on rotation,
media resize and foreground return, requiring settled advancing frames and truthful
9:16/16:9 status. Device/viewport rotation alone cannot authorize recording. Show
only measured ratios; preserve mismatch handling and original playback acceptance.
Physical phone/iOS orientation lock can differ from delivered camera orientation.

Product wording lock orientation needs qualification: snapshot verified framing
at recording start; physical browser-camera orientation cannot simply be promised
locked. Proposed mid-record change response is automatic stop/retain (no auto
restart), without claiming the retained clip remained uniform. Jony cross-review
explicitly accepts stop-and-retain and withdraws lock-orientation wording. Use
Recording stopped because the video frame changed; confirm saving separately
from actual save state, never imply saved or lost prematurely. This is NEW behavior awaiting Shawn approval, not covered
by the prior normalized-request release. No app edits made.


## November 27 - Landscape selection clarification

Shawn answers Landscape I used settings. This confirms selecting the existing
Landscape control; it does not explicitly establish whether physical phone
rotation also occurred. Do not infer more than his statement or blame phone use.
Current manual Video selection records a desired shape but does not transform
camera pixels. With unchanged delivered portrait frames, choosing Landscape can
therefore block recording. This is an interaction-contract problem requiring
product decision, not another assumed camera-size error.

Jony/engineering recommendations requested on phone-led video orientation versus
true fixed-frame output. No automatic orientation, control removal, crop/transform,
preview/layout rebuild or new capture policy is implemented/authorized yet.


## November 27 - Four camera screenshots clarify preview complaint

Shawn supplies9A3D0E86 screenshots: Photo with9:16format, Video Portrait live preview,
review labelled1photo/Uploadingphoto, and active Video recording00:06. Third image
is not saved-video playback. All are upright; no Landscape-selected failure or
physical-turn sequence is shown. Outstanding physical-turn question remains open.

Source confirms preview video occupies the full fixed viewport with Photo cover
and Video contain; controls overlay it. Photo crop guide is also sized from full
viewport, while saved-photo crop is calculated from native frame dimensions. This
warrants preview/capture geometry qualification; differing-time screenshots alone
do not prove a saved-video ratio failure. Newest Audio Pro video already decoded
1080x1920; do not add cropping/transcoding based on these screenshots alone.

Independent Jony/engineering reviews completed: recommend qualifying a bounded
preview with controls separate; for Photo use one native-source crop rectangle
for preview and capture, preserving source-resolution output. Video retains its
separate full-frame mapping. This is a proposal, not implementation approval.
No app edits or layout rebuild authorized; existing bounded-preview/control-dock mockup remains a
proposal. Need preview bounds and saved output truth, plus separate landscape
physical evidence, before broadening behavior.


## November 27 - Portrait records, reported ratio/landscape problems remain

Shawn reports after010354a: Portrait video works but appears not9:16; Landscape
video does not work. Do not mark overall camera acceptance passed. Asked whether
shape issue is live preview, saved Photos video or both, and whether Landscape
attempt included physically turning the phone; answers pending.

Source confirms aspect verifier only tests tall(<.98) versus wide(>1.02), not
9/16 or16/9. This is a real validation/contract gap, but does not prove a particular
saved file has the wrong ratio. Manual output selection does not rotate pixels;
there is no explicit physical rotation/resume lifecycle handler in CameraSheet.

Read-only actual test-media investigation, using confirmed Audio Pro company
8cb7db59-95f3-4541-9610-ce58e2d9bfbd, slug audiopro (NOT Hiram626dc220): newest
clips03af433a-c73a-4068-a9ed-0e3359b0410d at06:04:11UTC and
e5ff9484-9ce2-4c6e-8aef-a1450ff87a18 at06:03:35UTC onNov28 are encoded1920x1080
with-90degree rotation metadata, consistent with1080x1920display. First-frame
FFmpeg null-output decode of newest confirms1080x1920. No images/content viewed
or saved; only dimensions/rotation metadata inspected. OlderNov23clip8043c344 has
4032x3024withrotation, consistent with3:4portrait instead. No claim newest video's
content is visually upright beyond Shawn's report, or that his preview is correct.
Sanitized metadata is ignored .billing-audits/camera-upload/audiopro-video-metadata.json;
no original media persisted locally, no live writes/deletions/settings changes.

Existing DB connection FOUND CO was used read-only to confirm Audio Pro identity.
Jony/engineering reviews requested on the new result; no new app edits, crop/
transcoding, guard removal or orientation/fallback policy authorized. Saved file,
preview and physical orientation must be distinguished before another correction.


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


## November 27 - Normalized video profile qualified; publication pending

Shawn approved the bounded correction. One application file changes: video ideals
are1920x1080,16/9,30fps for either selected output shape. Photo profile and all
CameraSheet, queue, codec/bitrate and saved-original behavior are unchanged.

Actual Chromium/React qualification passes12readiness groups: photo then immediate
Video Record/Stop, both originals committed/hash-checked, cancellation/replacement,
close/late callback/scoped identity, encoder failure, independent delivered portrait
versus sensor settings, wide mismatch blocking, delayed frame settling, stale
observations, timeout recovery and original-file playback mismatch warning.
Full camera upload UI suite passes. Complete old swapped-tuple negative control
correctly reproduces blocked recording under an explicitly synthetic iOS preset
trap; this is a test control, not an actual iPhone reproduction.

Full profile suite passes including8independent guard/helper delivered-orientation
combinations, ignored ideals, settings/frame disagreement, late/stale/race cases.
Independent Zeno engineering and Jony-role scope reviews found no source blocker.
Final frozen build exits0: compilation39.7s, TypeScript49s, all89pages. Profilehash
prefixb5434487b95752fb and unchangedCameraSheet84fb4f5fd9a6c173 match pre-build.

Tested source, checks and normal MDs are saved in this local release commit. Publication requires final
approval and BOTH GitHub Actions and exact-SHA Vercel READY checks. Physical iPhone
upright preview plus full original playback remains open. If normalized profile
still fails there, compare same-profile fresh acquisition separately before changing
stream-restart or fallback policy. Do not claim the field failure is proven fixed.


## November 27, 2026 - Primary-orientation profile correction approved

Shawn approves targeted framing correction after visible independent reviews and
physical463FFFD3 failure. One application file changes: video ideals now request
1920x1080,16/9,30fps regardless of selected output shape. Portrait/Landscape remains
an output expectation checked against delivered frames. No guard removal, CSS
rotation, silent horizontal substitution, fresh-stream policy or camera redesign.
Photo4096x3072 ideals, quality, bitrate, storage and upload behavior are unchanged.

Review/test qualification in progress. Browser fixtures are being decoupled from
requested ideals; portrait/wide/delayed/settings-frame/playback outcomes must be
controlled independently. Previous mocks echoing requests were insufficient.
Frozen application build started with profile SHA256 prefixb5434487b95752fb and
unchanged CameraSheet84fb4f5fd9a6c173. Physical iPhone upright preview AND original
saved-video playback remain mandatory; this is a candidate fix, not cause proof.


## November 27, 2026 - Physical video framing failure after readiness release

New iPhone screenshot463FFFD3: still photo works; Video is selected; top Portrait
unavailable, wide contained preview, Video frame does not match guidance and blocked
recording. This narrows the observed problem to video preparation/frame mismatch,
not the previously ignored mode tap. It does not establish saved playback because
recording is blocked. Physical video acceptance remains failed/open.

Current code requests1080x1920 and aspect9/16 when portrait=true. Primary research:
W3C Media Capture and Streams sections4.3.9/11.1 state width/height/aspect constraints
remain in the system primary orientation while delivered settings may rotate;
https://www.w3.org/TR/mediacapture-streams/ . WebKit report323550 describes upright
iPhone15/iOS26.6 request1080x1920 yielding wide delivered/playback frames, while
1920x1080 yielded portrait. It is a reporter observation, not proof of Shawn's exact
OS/device/cause: https://bugs.webkit.org/show_bug.cgi?id=323550 . Normalizing video
profile constraints is a candidate correction; retain actual-frame/playback checks.

Independent Jony-role review rejects asking users to solve technical framing,
cosmetic rotation, disabling the guard, or silent horizontal substitution. Explicit
fallback/automatic orientation/native capture policies remain unapproved. Engineering
review supports qualifying normalized1920x1080/16:9 video ideals first on the
existing stream, keeping the selected shape as an expectation and actual mismatch
blocking. Only compare fresh acquisition separately if needed; do not change both
variables blindly. WebKit comment3 corrects the initial metadata diagnosis, so do
not repeat the bug title as established cause. Existing mocks copy request ideals
into delivered dimensions; replace with independently delivered orientation cases
and physical original-file upright playback qualification. No new app edit or
release made for this field failure. The previous
reliability release is live but does not close this framing issue.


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


## November 27, 2026 - Camera repair qualified locally (not published)

Approved focused repair is complete. Eight actual React/Chromium readiness groups
pass: delayed still encoding and immediate mode request, real Record/Stop after
switch with both originals durably retained and hashed, cancelling/replacing mode
intent, protected close, late callback after unmount, keyed account/company change,
encoder exception recovery, and bounded camera-settings timeout/fresh-track restart.
Mocks replace media devices/backend transport; this is not physical iPhone proof.

Profile suite passes enqueue deadlines, hung-lane retirement, no overlapping
constraints, late resolve/reject, invalidation/close and fresh-track recovery;
existing recording/MIME/orientation/control-handler groups also pass. Full camera
upload UI regression passes device save/reopen/recovery, quota/permanent errors,
video finalization, terminal hydration, scoped review and retained originals across
320/390 portrait, 844 landscape and enlarged text. The finalization test now
asserts disabled Record plus Finishing video instead of clicking an inert control.

Independent Zeno engineering review found no concrete blocker. Production build
passes compilation (78 seconds), TypeScript and all 89 pages. Reviewed application
SHA256 prefixes unchanged through build: CameraSheet 84fb4f5fd9a6c173; profile
guard 190fdcfb90cf24c5. Full values are in the verification tool output.

No queue, media-quality, codec, billing, public website or orientation-policy change.
No physical playback/weak-signal success or App Store readiness claim. Existing
explicit orientation selection remains; device rotation policy and full layout
rebuild are unapproved. Final publication approval remains required.


## November 27, 2026 - Camera readiness repair and mockups approved

Shawn approves the visible team's staged direction: focused reliability repair plus
camera design mockups. No layout rebuild, automatic rotation policy, quality/codec
change or production release is included. Photo formats and explicit orientation
selection remain authoritative for this repair; physical acceptance is still open.

Implementation in progress: remember latest Photo/Video intent during encoding,
allow cancellation, finish still preparation before applying the switch, reactive
readiness feedback in the existing status slot, encoder-exception cleanup. Bound
camera-settings requests at eight seconds; permanently retire the timed-out track
inside its guard without releasing/overlapping the unresolved operation. Restart
camera reacquires a fresh track; late settlements cannot authorize capture.

Independent Zeno engineering source review found no concrete blocker. New actual
React/browser tests, existing camera regressions and final build remain pending.
Device queue, stored originals, account/job scope and upload/retry behavior remain
unchanged. Mockups are separate proposals and require Shawn review before layout
implementation. Phone-led automatic orientation remains an unresolved decision.


## November 27, 2026 - New iPhone camera failure / visible team review

Shawn reports: took a still, then Photo to Video appeared stuck; portrait/landscape
control or behavior also feels incorrect. He requests a Jony-led / Steve-co-led
camera UI/UX review. Physical acceptance remains FAILED/OPEN; do not treat previous
browser/build/release checks as evidence this iPhone sequence works.

Read-only source confirms two distinct paths: mode taps silently return while
encoding.current is nonzero although the mode button is only disabled during
recording; a selected Video mode separately blocks recording until the requested
frame aspect is verified. Neither establishes which happened on Shawn's phone.
Questions pending: did Photo remain selected or did Video select with an inert
record button; was orientation changed through Format, physical rotation or both?

Independent AI roles: Jony design review recommends coherent stable preview/control
layout and clearer framing; Steve/Angela review recommends focused interaction
repair first and remembering mode intent until processing safely finishes. Actual
scope tension is visible in chat, not unanimous approval. Engineering reproduced the dropped tap using actual extracted handlers, plus
encoder-exception cleanup failure; unresolved applyConstraints can block readiness.
These are code-path reproductions, not a diagnosis of the particular iPhone event.
Existing profile tests passed; current UI tests miss photo-then-immediate-mode-tap.
Jony cross-review accepts focused repair first plus portrait/landscape mockups
before layout implementation. Orientation policy remains unresolved: phone-led
automatic versus explicit frame selection. New conversion is not approved. No app edits or release authorized for this report. Proposed next approval covers
mode-intent/encoding cleanup/bounded camera-readiness repair and design mockups;
physical-rotation policy, final layout and publication need their own review.
Preserve originals, quality, device storage, queue and account/job isolation. New
orientation policy or conversion must not be inferred from a cosmetic UI change.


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


## November 27, 2026 - Approved shared UI: verification and release preparation

The approved implementation is local, not published. Routine Home upload status is
below the complete action area and opens existing pending-upload Review. Attention
remains prominent; other pages retain global access. One shared host owns Review.
Photos selection circles remain top-right; VIDEO moves left and below the circle
band during selection, with compact padding/tracking so the full label fits.
Normal Photos controls, storage, transfer, billing and publication are unchanged.

Browser checks pass: 32 actual PhotoCard groups (two/three columns, 320/390 widths,
normal/doubled text, library/job), status integration, camera recovery UI, and
92 Home layouts across 23 industries plus 11 Pro chooser groups. Final production
build passes compilation, TypeScript and all 89 pages; reviewed app hashes are
unchanged. Renewed independent design/product and engineering reviews found
no blocker in this bounded scope. Existing normal-mode overlay
crowding is baseline-confirmed and remains a separate follow-up. See handoff.
Earlier pending-approval notes below are historical; Shawn approved implementation.
### Say this to any AI at the start of any session: "Read BRIEF.md"
### This file is the entry point. Read this before touching anything.

November22 current: Shawn APPROVES the visible team's minimalUI direction. Implement
VIDEOleftonlyduringselection/checkrightalways, plusroutineHomeuploadrowbelowall
actions/staffOpenCamera. TappingopensEXISTINGpendingReview, notcloud-onlyPhotos.
Oneglobalreviewowner portalsroutinepresentationintoHomeanchor; attentionglobal,
otherpageaccess/camerasuppression/scopepreserved. No newqueue/storage/backend/nav
behavior. Implementation and independent tests/review in progress; no newrelease.

November22 latest DESIGN DISCUSSION ONLY: Shawn requests visible Jony/Steve-led
team meeting and his yes/no before implementation. New30EB7E81 Photos screenshot
shows VIDEO badge covering selection check. Independent reviews propose VIDEO
topleft ONLYselectMode, selectionalways top-right; normal Favorite/Gallery corners
preserved. Routine Home upload status proposed belowfullactiongrid, quiettappable
row/chevron; urgent guidance prominent, otherpageglobalReview retained, no newnav
badge. Tradeoff: routine status may be belowfold on small/enlargedtext Home. No UI/
app changes made; pending Shawn approval. Details/reviewer exchange in handoff.
Shawn asksabouttappingrowtoPhotos. Jony/Steveindependentlyrecommendexistingdirect
pendingreviewnow; Photoscurrentlycloud-onlyandwouldneedtemporarypending-strip
integrationbeforebecominghonestdestination. Userchoice/approvalstillpending.

November22 latest physical result: Shawn confirms uploading -> uploaded -> all
statuses cleared, and the actual queued photo is visible in Photos aftere588d10.
HomeWiFi queued-photo cloud completion/status cleanup PASSES by user observation.
This does not establish every prior failure's cause or full store readiness.
Video full playback, repeat weak/offline recovery and diagnostic delivery remain
separate/unverified. See latest handoff; no new app changes for this acceptance.

November22 latest release: Shawn explicitly approves Push. Retry/diagnostic repair
e588d102ee235f3d3dbbba4f9fc9d0f8aab58d95 is LIVE, Vercel
dpl_5ttkiV5qF3KUe8mvDMZhLNQy4Cn3 READY/exactSHA verified. Read-only live dashboard/
Photos/context/login and four-client/HiramGallery checks pass; anonymous401,
wrong-account409 and scoped no-store assertions pass. Existing MD release closeout
saved/pushed. Actual phone photo/cloud acceptance and live diagnostic delivery
remain to test; no claim the particular phone blocker is proven fixed. No new
native background capability, media-quality or provider/schema/billing changes.

November22 current: Shawn APPROVES anchored retry-clock correction/private wait
diagnostics and supplies weak Mexico carrier context. Local implementation counts
time closed/offline toward existing15minute cycle while preserving4attempt bound,
future deadlines/auth/leases. Safe wait diagnostics use existing monitoring; no new
UI controls. Independent29queue/16policy/15integrity groups, privacy/UI tests and
final production build(TypeScript/all89pages) pass; four app hashes unchanged.
Prepared locally, no new release yet. PWA DOES store privately on iPhone; native background upload is a
separate capability, not an automatic benefit of wrapping for stores. See handoff.

November22 latest physical feedback (3C19F39E): home USWiFi, AudioPro shows1uploading+
1waiting then1waiting; reviewed photo is readable. Cloud metadata confirms video
arrived19:30Phoenix (Nov23 02:30:17Z), latest photo earlier10:48Phoenix. No newer
sanitized storage diagnostic than prior19:25UTC event. Overall iPhone upload
acceptance is NOT passed. Independent engineering confirms aged firstAttemptAt can
start a fresh15minute cooldown after long closure; specific phone cause unproven.
Waiting duration/new-versus-old capture question pending; read-only reproduction
passes3/3actual-browser groups, design/product review supports narrow automatic
retry-clock correction plus safe wait diagnostics. Proposal awaits Shawn approval;
specific phone cause still unproven. No new application changes authorized here.

November22 release: Shawn explicitly approved Push. Tested media-integrity repair
dcf7abdbd1bd2dcf2360f00a35558fcb0e4a7bcb is live; Vercel deployment
dpl_CTzCp3LGMVwfLtkQfPGoAcjjnBSF READY/exactSHA verified. Read-only live login,
dashboard/Photos/upload-context and four-client/HiramGallery checks pass; anonymous
access rejected401, wrong-account409, scoped context no-store. Existing MDs updated
for release closeout. Physical iPhone acceptance and compression comparison remain
open; no real client uploads/emails/billing or provider/schema settings changed.

November22 preparation: Shawn approved integrity-first repair and compression measurement.
Implementation uses immutable binary payloads/separate metadata in existing DBv2,
fresh committed byte/hash verification, verified legacy conversion, and truthful
unreadable-media UI. Actual independent reviews found/fixed interrupted-conversion
and old-tab lease/budget edge cases;29queue/15integrity browser groups, actual React
UI suites and final production build(TypeScript/all89pages) pass. Three application
source hashes unchanged through final build. Release prepared locally, not live.
Compression benchmarks show promising full-resolution JPEG.85 /1080p3Mbps options,
but current defaults remain until physical detail/playback comparison. No new paid
service or customer data changes. Publication is not yet performed. See handoff.

November22 follow-up: C6D4BCCD iPhone screenshots show two retained entries
after reopening, but photo preview is broken and video unplayable. Actual sanitized
Sentry event19:25:13Z reports capture-update / UnknownError / verifiedOriginaltrue.
Verification currently checks Blob metadata, not complete readable bytes/playback.
Independent engineering and design-role reviews recommend storage-integrity
qualification first, then measured automatic compression optimization. New storage
architecture/quality changes are proposals awaiting Shawn; no new app edits.
See newest SESSION_HANDOFF section. Existing test captures are disposable per Shawn;
no authorization to clear other captures or customer data.

November22 newest: regular photo/video save warning reported on iPhone. Read-only
reviews confirm generic queue storage error can mask already-verified local saves;
actual device cause unproven. Keep camera open for now, preserve originals. Scoped
Shawn approved urgent customer-facing repair. Save/review/diagnostic changes pass
independent29browser queue groups,45error groups, camera/inline/privacy tests and
production build(TypeScript/89pages); six source hashes unchanged. Repair6dfac52
live, Vercel E1wpTdvwewKxam4BkuRJSfKyDUb4 READY/exactSHA; live dashboard/auth/four-
client checks pass. Physical iPhone cause/current originals unresolved. See handoff.

November22 latest feedback: actual iPhone shows persistent saved messages and wide
Video preview despite Portrait. Acceptance remains open/failed for portrait. Two
role reviews returned corrective proposals shown in chat; Shawn approved both.
Corrections live3c92153 after Shawn's Push approval. Browser/profile/persistence
tests, actual role reviews and production build(TypeScript/89pages) pass. Vercel
8URNz9SL5ifG1HKRx1qsQmGPhCmu READY/exactSHA; live dashboard/auth/four-client checks
pass. Physical iPhone acceptance remains open. Details in SESSION_HANDOFF.

November22: Shawn approved Push; tested shared camera/resumable release b75306a
is live. Vercel FT4vQRiUkHRMBoctHJP1ruy5gb4B READY/exact SHA; read-only login,
dashboard/Photos/context, auth isolation and four-client checks pass. Full evidence
in SESSION_HANDOFF. Physical iPhone acceptance remains open; no background claim.

November21 latest approval: prepare Jony-led/Steve-co-led camera/review layout and
measured video/resumable upload upgrade. Preserve durable originals, account
separation, old-tab compatibility and high-detail stills. Independent final review
precedes publishing; no new paid service. See SESSION_HANDOFF/TASKS.

November21 current: approved camera device saving/automatic foreground and reopen
recovery plus compact UI are live95ffa26 (Vercel READY/exactSHA).57helper/APIgroups
including actual old-tab clients,13realChromiumIDBqueuegroups,5camera cases+3negative
controls, realReact/IDBUI, visual review, TypeScript and production builds pass.
Jony-led/Steve-co-ledUX and independent engineering accept. Live auth/context/four-
client checks pass. Existing MD process updated. Native background is separate;
physical iPhone save/reopen/video cloud transfer/playback still needs acceptance.
Queue protects new Found-camera captures; library picker behavior unchanged.

November21 latest: approved shared weak-signal camera recovery implemented and
independently reviewed.25backend groups,5camera scenarios+3negative controls,
React/Chromium UI, Pro regressions and production build pass. Retained-session
Retry, initial company binding, honest photo/video status and separate permission
errors; no migration, media rewrite or billing change. Live87c46b6, Vercel READY
exact SHA, dashboard/auth/four-client checks pass. Physical iPhone weak-signal
acceptance still open. Read latest SESSION_HANDOFF.

November21 follow-up: first camera video filename repair live through e14cb03.
Independent engineering source/test signoff, persistence regressions, production
build and live dashboard/four-client checks pass. Physical iPhone playback remains
for Sunday; old incorrectly named recordings remain separate. See newest handoff.

Latest November21: Apple-led shared store-readiness review completed against
0aee66f (GitHub main verified). All three plans and the existing product belong
in version1; web and in-app subscription channels approved in principle. Android
preparation runs alongside Apple. D-U-N-S is queued per Shawn; Mac available
Sunday night Nov22. Three independent specialist reviewers ran. First proposed
implementation is the narrowly scoped video filename fix; pending Shawn approval.
Detailed findings, evidence, matrix and next steps are in SESSION_HANDOFF/TASKS.
No application code, native package installation, store submission or paid setup
performed in this readiness review.

Latest November20: Shawn confirms Namecheap/Spark working and approved retiring
Found's general inbox/composer/alerts. Admin email stays focused on clients and
automated delivery history. Cleanup live through f37a17c, Vercel SUCCESS and admin/
four-client checks pass; see latest handoff. This supersedes older inbox-building
tasks and October28 setup blockers.

**October 25 clarification:** Keep the existing documentation process. This file
is the entry point; SESSION_HANDOFF.md holds current truth, TASKS.md holds work,
and the existing decision/change logs retain approvals and history. Do not add
another status/handoff source of truth without Shawn's approval.

Latest October28: reviewed shared identities/Compose/read-only configuration check
published and verified through cef7142. Existing runtime Resend credential is
present but provider setup reads are forbidden; secure setup-key handoff required.
Vercel/DNS access works. Mail flags off; all migrations unapplied; four client
sites200. No actual mail tests or sends, provider/DNS changes or paid upgrades.
Four education drafts remain held. Read current handoff for exact next steps.

Earlier October28 work: urgent four-client orientation batch prepared after Shawn's
move-forward direction. Disabled pathway definitions/template builder tested; exact
private drafts and verified recipients await final content review before sending.
No messages, enrollment, scheduler or deployment. See SESSION_HANDOFF.md.

Earlier October28 planning: "Fountain Co Drip System" (Shawn's supplied name),
Steve/Jony-led paths/timeline proposal with independent engineering review. New
client lessons, reviewed existing-client enrollment and optional monthly path;
planning only, no sends/code/enrollment approved. Read current SESSION_HANDOFF.

Previous October 27 work: Shawn approved Steve/Jony-led client-first admin Email
history preparation. Shared conservative classification, server filtering/paging,
overview and timelines live. Shawn approved4b86c46, published through aa90eb7;
Vercel success, authenticated admin GETs and public checks verified. No follow-up
sending or schema changes authorized.
Read SESSION_HANDOFF.md for reviews, tests, live read-only evidence and open release.

Earlier October 27 work: approved typography hierarchy and constrained scrolling-
title fallback live. Visual/engineering rereviews, browser checks and final build
pass. Shawn approved tested 8ccd17b; published through df67fb5 with Vercel success
and read-only logo/login/four-client checks. See handoff for exact evidence.

Previous October 27 correction: quiet chooser opening explicitly approved and live
through 72f7912. Vercel success and read-only logo/login/four-client checks pass.
Heading receives initial focus; keyboard control indicators remain intact.

Earlier October 27 follow-up: Shawn approved missing branding repair and responsive
Pro chooser direction for a tested preview, then explicitly approved publication
of tested c3e9993. Published through b0945c2; Vercel success and live logo/login/
four-client checks verified. Read latest SESSION_HANDOFF.md for exact evidence.

Previous October 27 work: shared owner-dashboard visual direction approved and
prepared locally, with previews and cross-industry checks. Shawn explicitly
approved shared visual publication; pushed through 0c703b8, deployment success
and read-only login/four-client Home checks verified.
Read SESSION_HANDOFF.md first; backend Pro-choice release remains
live and unchanged. Phone login remains deferred; admin safety bar stays intact.

**October 26 handoff:** Shawn is the only human; the team consists of the AI
assistants/agents he uses. Read the October 26 overview in SESSION_HANDOFF.md for
the latest approved customer-journey audit and first reliability repair. Shawn explicitly
prioritized checking existing clients before backup implementation; backups remain
a separate pending staged task, not an audit blocker. After the visible discussion
he approved activation safety plus login/recovery as the first release; later Pro
choice, reminders, tracking and media work remain separate. No paid upgrade or
store submission authorized. Keep independent review visible to Shawn.

Latest superseding approval: Pro included-tool chooser/source 8aa08d4 plus its two
server-only helpers explicitly approved for production. Read SESSION_HANDOFF.md
for installation/publication evidence: pushed through 9f19a1f, deployment and
public checks pass. Phone login check remains deferred; never
select a feature for Hiram or change billing as a test.

**First reliability release published:** Shawn explicitly approved production
publication; GitHub main through 4bd2cc9 includes source repair 49873fc. Vercel
reports success and anonymous post-release login/site/rejected-link checks pass.
Read SESSION_HANDOFF.md for exact evidence and remaining device/inbox checks.

---

## STEP 1 - READ THESE FILES FIRST

Before you write code, make a product suggestion, or take action, read these files in order:

1. `SESSION_HANDOFF.md` - current truth: what changed, what is open, and Shawn's test steps.
2. `TASKS.md` - active task board: NOW, NEXT, BACKLOG.
3. `CHANGELOG.md` - current session history only.
4. `CHANGELOG_ARCHIVE.md` - older detailed history when needed.
5. `AGENTS.md` - the Found team and approval rules.
6. `PROJECT.md` - what Found is, stack, brand, database, build status.
7. `PRODUCT_BRIEF.md` - product vision, features, pricing, upgrades.
8. `DECISIONS.md` - approved product decisions; reopening requires Shawn's approval after product review.
9. `DESIGN_DECISIONS.md` - approved visual/UX decisions; reopening requires Shawn's approval after design review.
10. `ONBOARDING.md` - onboarding question flow, wording, tone, branching logic.
11. `INDUSTRY_MANIFESTS.md` - industry section manifests.
12. `INDUSTRY_WORKFLOW_AUDIT.md` - intake vocabulary vs business tools audit.
13. `MORE_MANAGE_IA_AUDIT.md` - More / Manage IA decisions.
14. `WIX_COMPETITOR_REVIEW.md` - Wix review and what Found should/should not borrow.
15. `docs/social-media-content-brief.md` - Found social media strategy, asset history, captions, hashtag rules, scheduling guidance, and pending decisions.

If a required file is missing, stop and tell Shawn before proceeding.

**Also run `git status` before trusting any of the above as fully current.** `SESSION_HANDOFF.md` only reflects reality if it was actually committed. A prior session can end mid-work (a credit cutoff, a crash, Shawn closing the tab) before its doc updates ever reach git — the files on disk can be ahead of, or different from, the last commit. If `git status` shows uncommitted changes, read those first; they may be more current than `SESSION_HANDOFF.md` itself. This happened once already: a full documentation reorg sat uncommitted through a session cutoff and was almost lost.

---

## STEP 2 - START EVERY SESSION WITH CURRENT STATUS

**Cross-AI availability check (October 26):** Files on disk, a local commit and
a push are different states. Confirm branch/HEAD, `git status` and commits ahead
of the remote-tracking branch before claiming another AI sees the same handoff.
Remote-tracking refs can be stale; verify the actual remote after an authorized
push. A GitHub-only AI cannot see unpushed work. The latest dated overview and
explicit approvals override old "current" headings in historical notes.
Private billing snapshots, external assistant memory and local image boards are
not shared repo dependencies. Keep public-safe decisions in the existing tracked
handoff/logs; unavailable private evidence is not permission to invent results or
replay a one-time action. See SESSION_HANDOFF's documentation-integrity section.

After reading `SESSION_HANDOFF.md`, your first useful response must include:

**Here's where we left off:**
- What changed / finished.
- What is still pending or unfinished.
- What Shawn needs to test next.

Then ask whether to continue where we left off or start something new.

Never silently skip pending items.

---

## STEP 3 - UNDERSTAND WHO YOU'RE WORKING WITH

**Shawn Lopez** - Owner, Say It Marketing, Tucson AZ. In business since 1999.
Web design, branding, SEO, hosting, social media, print brokerage.

**How Shawn works:**
- Works from his iPhone while multitasking, often using voice-to-text.
- Direct and conversational.
- Wants clear options and copy-paste ready output.
- Learns by doing; explain what you are doing and why in plain English.
- Gets excited about new ideas; help keep the work focused without killing momentum.
- Does not waste time or money; every action must have a clear purpose.

Time equals money. Always.

---

## STEP 4 - TEAM AND APPROVAL RULE

No AI makes product, design, process, pricing, copy, data, or architecture decisions alone.

For product/design/process decisions, hold a visible team meeting before changing anything:

- Steve leads product judgment and final product approval.
- Jony leads visual/UX design.
- Angela leads customer journey, onboarding, empty/error states, and test clarity.
- Craig leads architecture and technical process.
- Priya leads data, schema, RLS, and payment data safety.
- Marcus leads website/template/integration behavior.
- Chris leads PWA/mobile behavior.
- Phil leads marketing, pricing, and upgrade copy.

The pattern:

1. Let the right team lead speak first.
2. Let the rest of the team add concerns.
3. Summarize the recommended direction.
4. Wait for Shawn's approval.
5. Only then implement.

You may strongly recommend. You may push back. You may not act first and explain later.

---

## STEP 5 - THE REPO

**Repo:** `found-websites`
**Local path:** `C:\Users\SuperShawn\Documents\GitHub\found-websites`
**Hosting:** Vercel, not Netlify.
**Stack:** Next.js 16 + Tailwind + Supabase + TypeScript.

This is a multi-tenant platform. One codebase. Every Found client gets a website at:

- `[slug].foundco.app`
- or their own custom domain, such as `barriobuilders.com`

Barrio Builders is Instance #1, the guinea pig that proves the platform works.

---

## STEP 6 - DESIGN RULES

Every design decision goes through Jony. Every product decision goes through Steve.

- Mobile first, always.
- Clean, minimal, and direct.
- The owner never sees the backend.
- If a business owner needs instructions, the flow is too complicated.
- Found should feel like one system, not many stitched-together tools.
- Use the global Found visual language: spacing, typography, color, cards, controls, and motion.
- Business owners need tools that make money and save time, not database screens.

---

## STEP 7 - DOCUMENTATION RULES

`SESSION_HANDOFF.md` is the current source of truth. Keep its current overview
short and clearly separate supporting history. Do not introduce a second status
document. Never promote a pending approval to completed work.

`TASKS.md` is the active work board. Keep it focused on what is now, next, and backlog.

`CHANGELOG.md` is current session history. Keep a rolling current window plus anything still active.

`CHANGELOG_ARCHIVE.md` is older detailed history. Move old completed history there so the current files stay readable.

`DECISIONS.md` and `DESIGN_DECISIONS.md` are locked decision records. Do not bury final decisions only in a chat log.

---

## STEP 8 - END OF SESSION RULES

Before ending meaningful work, update the docs:

1. Update `SESSION_HANDOFF.md` with what changed, what is open, and Shawn's plain-English test steps.
2. Update `TASKS.md` if priorities changed.
3. Update `CHANGELOG.md` if code, QA, product, or process work changed.
4. Move old completed history to `CHANGELOG_ARCHIVE.md` when current files get too heavy.
5. Update `DECISIONS.md` or `DESIGN_DECISIONS.md` if a decision was approved.
6. Tell Shawn exactly what changed and what to test next.

No meaningful work session ends without the current handoff being updated.

---

## THE MISSION

Every small business owner deserves to look as big as Apple online.

Found makes that possible from their phone, in minutes, without developers, drag-and-drop, or technical skills.

Answer questions. See your site. Get found.

---

## QUICK REFERENCE

| What | Where |
|---|---|
| Current handoff: changed, open, tests | `SESSION_HANDOFF.md` |
| Active tasks and backlog | `TASKS.md` |
| Current session history | `CHANGELOG.md` |
| Older detailed history | `CHANGELOG_ARCHIVE.md` |
| Team and approval rules | `AGENTS.md` |
| Project context and stack | `PROJECT.md` |
| Product vision, features, pricing | `PRODUCT_BRIEF.md` |
| Approved product decisions | `DECISIONS.md` |
| Approved design/UX decisions | `DESIGN_DECISIONS.md` |
| Onboarding flow and wording | `ONBOARDING.md` |
| Industry manifests | `INDUSTRY_MANIFESTS.md` |
| Industry workflow audit | `INDUSTRY_WORKFLOW_AUDIT.md` |
| More / Manage IA audit | `MORE_MANAGE_IA_AUDIT.md` |
| Wix competitor review | `WIX_COMPETITOR_REVIEW.md` |
| Social media content handoff | `docs/social-media-content-brief.md` |
| Supabase project | `mmctzloztgkbqvofmkou.supabase.co` |
| Domain | `foundco.app` |
| Guinea pig site | `barriobuilders.com` |
| GitHub repo | `github.com/FOUNDCO-APP/found-websites` |
| Hosting | Vercel |
