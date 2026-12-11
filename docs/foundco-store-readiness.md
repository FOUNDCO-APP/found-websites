# FoundCo store readiness audit

December 11, 2026. FoundCo runs at **FoundCo.app**. App Store Connect shows the seller as **Found Co Apps LLC**. Mambo Studio is a separate app and repository. Match the legal name and address to the applicable organization records when setting up another storefront. [Apple organization enrollment](https://developer.apple.com/programs/enroll/)

## What works now

The web app, dashboard, and customer sites run on the existing FoundCo platform. The iPhone app in `mobile/` opens the live dashboard at my.foundco.app, so website releases reach it instantly. Codemagic builds and uploads to internal TestFlight automatically when app code changes on `main`. See the [mobile runbook](../mobile/README.md) and the [current handoff](../SESSION_HANDOFF.md).

## Accounts and client safety

The app uses the existing login, business switcher and server-side protections, so Shawn's test businesses work as on the web and the four paying clients are unaffected. The earlier read-only Audio Pro/HVAC beta plan is cancelled. Face ID / Touch ID sign-in, the native-quality camera, and server-sent push each get team review and iPhone verification before release.

## Apple review note

Apple rejects apps that are only a website in a wrapper (guideline 4.2). FoundCo's public submission should lead with real phone features: the camera for photos and video, Face ID / Touch ID sign-in, and push notifications. [App Review guidelines](https://developer.apple.com/app-store/review/guidelines/)

## Public release gates

- The approved public scope includes Starter, Pro, and Business, with one Found account and consistent access across the web and stores. Confirm storefront billing rules, exact offers, and how plan purchases differ from payments for customers' real-world jobs.
- Finish account deletion, privacy and security review, accessibility and device testing, and reviewer access. Prepare store screenshots, support details, and an isolated review account. [App Review guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Evaluate opt-in WhatsApp, email, and SMS preferences for appointment reminders separately from server-sent app push. The preferred direction is one customer-selected reminder channel, with separate marketing consent and visible delivery status. This is a product idea awaiting implementation. [Twilio Messaging Policy](https://www.twilio.com/en-us/legal/messaging-policy)

## Google Play organization enrollment

Use the Google account that will own company publishing and select **Organization**. Prepare the company's existing nine-digit D-U-N-S number, matching legal name and address, organization payments profile, FoundCo.app, a company email and phone, and a payment method. Google lists a one-time US$25 registration fee. The account owner handles sign-in, terms, and payment. Enrollment and an Android build remain separate milestones. [Play Console](https://play.google.com/console/signup) · [Google's organization requirements](https://support.google.com/googleplay/android-developer/answer/13628312)
