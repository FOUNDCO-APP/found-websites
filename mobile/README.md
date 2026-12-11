# FoundCo iPhone starter

This is a Capacitor iOS project for `app.foundco`, the FoundCo app registered in Apple Developer. It bundles offline device checks for Face ID and an on-device notification. The notification is scheduled by the iPhone. Both checks run without an account or a network connection.

## Build in Codemagic

1. In Codemagic, open **found-websites** and select **Start new build**. Use `mobile/foundco-ios` and **FoundCo iPhone to TestFlight**.
2. After Apple processes the upload, check **FoundCo** in TestFlight on your iPhone. The **FoundCo Testing** internal group has automatic distribution enabled and includes Shawn. The build from `f437e39` is the first check of this setup. Codemagic reported success. Automatic delivery on the iPhone still needs confirmation.
3. Update the app, open it, and try **Test Face ID** and **Schedule a test notification**. Allow notifications if iOS asks and check for the alert after about five seconds.

The existing Apple team connection (**Mambo Studio ASC**) and the App Store signing profile for `app.foundco` are already in Codemagic. The workflow uploads for internal testing only. The current offline app declares its encryption status in the build. Recheck the declaration before enabling connected features.

If the update is missing, check that the newest build finished processing in App Store Connect and is eligible for the automatic group. Avoid removing and re-inviting testers during routine updates.

## Run on a Mac (optional)

Use Node.js 24 or newer and Xcode 27 or newer. In a terminal opened to this `mobile` folder, run:

```sh
npm ci
npm run sync:ios
npm run open:ios
```

In Xcode, select an iPhone simulator and run the **App** scheme. The simulation passes when the FoundCo device checks appear, including with the network off. For a real iPhone, select the FoundCo Apple developer team under **Signing & Capabilities**. Retain the bundle identifier `app.foundco`.

## Protect live client accounts

For the first connected build, use the existing Audio Pro and HVAC test businesses through a read-only beta service. The service must verify the existing owner, allow only those two business IDs, and recheck their test status on every read. Keep live client records, uploads, notifications, payment flows, and production credentials outside the phone build.

Sign-in, camera, private save, upload recovery, and TestFlight distribution are separate steps.

See the [store readiness audit](../docs/foundco-store-readiness.md) and the [current handoff](../SESSION_HANDOFF.md).
