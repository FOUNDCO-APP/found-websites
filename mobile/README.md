# FoundCo iPhone app

A Capacitor app for `app.foundco` (seller: Found Co Apps LLC). It opens the live dashboard at `https://my.foundco.app`, the same way Mambo Studio works.

## How updates work

- **Website updates (most changes):** publish FoundCo as usual. The app shows the live site, so changes appear in the app right away. No new build, no TestFlight step.
- **App updates (rare):** anything under `mobile/` or `codemagic.yaml` (permissions, native features, icon). When that reaches `main`, Codemagic builds automatically and uploads to TestFlight. The **FoundCo Testing** internal group has automatic distribution, so the update shows up in TestFlight on its own after Apple processes it.

If an app change does not start a build, check in Codemagic that the `found-websites` app has a GitHub webhook (app settings, **Webhooks**).

## Accounts

The app uses the same login, business switcher and protections as the website. All of Shawn's test businesses work as they do on the web. Paying clients are unaffected, and the internal TestFlight build can only be installed by invited testers. Use password login in the app for now: email links open Safari instead of the app.

## What is in the app

- Opens `my.foundco.app`; branded offline screen (`www/offline.html`) with Try again.
- Camera, microphone, photo library and Face ID permission text in `ios/App/App/Info.plist`.
- `@capgo/capacitor-native-biometric` for the upcoming Face ID / Touch ID sign-in.
- iPhone only, portrait only.
- The app adds `FoundCoApp/1` to its user agent; the dashboard uses it (`src/lib/nativeApp.ts`) to hide the Add to Home Screen prompt.

## Run on a Mac (optional)

Use Node.js 24+ and a current Xcode. In this `mobile` folder:

```sh
npm ci
npm run sync:ios
npm run open:ios
```

Run the **App** scheme. Keep the bundle identifier `app.foundco`.

See the [store readiness audit](../docs/foundco-store-readiness.md) and the [current handoff](../SESSION_HANDOFF.md).

## Xcode Cloud (Apple's builder)

`ios/App/ci_scripts/ci_post_clone.sh` installs Node 24 and runs `npm ci` + `cap sync ios`
so Xcode Cloud can build the app. One-time setup on a Mac with Xcode (about 15 minutes):

1. Open `mobile/ios/App/App.xcodeproj` in Xcode (after `npm ci` and `npx cap sync ios` in `mobile/`).
2. Report navigator (the speech-bubble tab) > Cloud > Create Workflow > choose the App target.
3. Grant Xcode Cloud access to the `FOUNDCO-APP/found-websites` GitHub repository when asked.
4. Start condition: branch changes on `main`, only when files in `mobile/` change.
5. Action: Archive for iOS, distribution: TestFlight (internal testing only). Post-action: TestFlight internal, group "FoundCo Testing".
6. Signing: let Xcode Cloud manage it automatically.

Codemagic stays as a backup until Xcode Cloud has built successfully a few times.
