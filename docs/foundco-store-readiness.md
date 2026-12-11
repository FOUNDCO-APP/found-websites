# FoundCo store readiness audit

December 11, 2026. FoundCo runs at **FoundCo.app**. App Store Connect shows the seller as **Found Co Apps LLC**. Mambo Studio is a separate app and repository. Match the legal name and address to the applicable organization records when setting up another storefront. [Apple organization enrollment](https://developer.apple.com/programs/enroll/)

## What works now

The web app, dashboard, and customer sites run on the existing FoundCo platform. The iPhone starter is a Capacitor project on `mobile/foundco-ios`. Codemagic builds it for internal TestFlight. Shawn installed and opened the first offline build on an iPhone. The second offline build adds Face ID and an on-device notification test. See the [current handoff](../SESSION_HANDOFF.md) for what still needs device verification and the [mobile runbook](../mobile/README.md) to start a build.

## Connected beta and client isolation

The first connected build should use the existing owner login and the existing Audio Pro and HVAC test businesses. Keep the first switcher read-only. Verify direct ownership, the two approved businesses, and their active test status whenever the endpoint serves a result. Keep client data, writes, and production credentials outside the beta. Keep the current web app available and prioritize shared reliability and security work over discretionary PWA features. Server-sent push, camera capture, private uploads, interrupted upload recovery, and playback need their own verification on an iPhone.

## Public release gates

- The approved public scope includes Starter, Pro, and Business, with one Found account and consistent access across the web and stores. Confirm storefront billing rules, exact offers, and how plan purchases differ from payments for customers' real-world jobs.
- Finish account deletion, privacy and security review, accessibility and device testing, and reviewer access. Prepare store screenshots, support details, and an isolated review account. [App Review guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Evaluate opt-in WhatsApp, email, and SMS preferences for appointment reminders separately from server-sent app push. The preferred direction is one customer-selected reminder channel, with separate marketing consent and visible delivery status. This is a product idea awaiting implementation. [Twilio Messaging Policy](https://www.twilio.com/en-us/legal/messaging-policy)

## Google Play organization enrollment

Use the Google account that will own company publishing and select **Organization**. Prepare the company's existing nine-digit D-U-N-S number, matching legal name and address, organization payments profile, FoundCo.app, a company email and phone, and a payment method. Google lists a one-time US$25 registration fee. The account owner handles sign-in, terms, and payment. Enrollment and an Android build remain separate milestones. [Play Console](https://play.google.com/console/signup) · [Google's organization requirements](https://support.google.com/googleplay/android-developer/answer/13628312)
