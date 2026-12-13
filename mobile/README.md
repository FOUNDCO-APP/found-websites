# FoundCo iPhone and Android apps

The iPhone app (`ios/`) and the Android app (`android/`) are the same Capacitor app. The Android section is at the end.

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

## Android app (Google Play)

`android/` is the Android version: package `app.foundco`, seller Found Co Apps LLC. Like the iPhone app it opens
`https://my.foundco.app`, so website releases reach it right away. Only changes under `mobile/` need a new Android build.

What it has:

- Launch screen: Found Black with the white FOUND wordmark, then the animated opening screen (drifting Signal Green
  light, wordmark breathing) that fades out (0.45 s) as soon as the first page has loaded; never longer than 8 s.
  With Android's "Remove animations" setting nothing moves. Code: `MainActivity.java`, `FoundOpeningView.java`.
- Offline page with Try again (`www/offline.html`, same as iPhone).
- Camera: FoundCo's own camera, the Android twin of the iPhone camera (`FoundCameraPlugin.java`,
  `FoundCameraView.java`, `ShutterView.java`, on Google's CameraX). Same plugin name (`FoundCamera`), methods and
  events as iPhone, so the dashboard uses it without changes. Same layout: flash (flashlight in video), 16:9 / 4:3 /
  1:1 (opens at 16:9; HD / 4K in video where supported), job name, Done; zoom stops above the shutter (.5 only when
  the phone lets apps use its ultra-wide lens, 1, 2 on the back camera); black dock with thumbnail, VIDEO | PHOTO,
  flip. Tap to focus, hold for AE/AF lock, pinch to zoom, swipe for modes, volume buttons take the picture,
  vibration, Back works like Done. Photos ~12 MP JPEG (other shapes are a centered crop, EXIF orientation kept),
  selfies unmirrored. Videos 1080p MP4 (H.264), sound when the microphone is allowed, stop just under 48 MB.
  The camera sits on top of the dashboard in the same screen, so the dashboard keeps saving captures while it's
  open. Android asks for the camera the first time, and for the microphone the first time Video is chosen.
  If the camera can't start, the dashboard falls back to the website camera.
- Vibration in Organize Dock (Capacitor Haptics, same as iPhone).
- Android's Back button goes back inside the dashboard; on the first page it leaves the app.
- Phone portrait only, white status bar icons, the same `FoundCoApp/1` user agent (hides Add to Home Screen).
- Plan and payment screens are unchanged (in-app payment for plans is still being decided).

### Getting the Google Play file (.aab)

GitHub builds it (`.github/workflows/android.yml`) whenever `mobile/` changes, or by hand:
GitHub > Actions > **Android app** > Run workflow. Each build also starts the app on an Android emulator and
checks the opening screen, the dashboard, the offline page and the camera (a test copy opens the camera directly
on the emulator's simulated camera, takes a photo and a short video, and closes; screenshots are attached to the run).
The test switch exists only in that test copy, never in the Google Play file.
When the emulator check passes, that test copy is also attached as `FoundCo-android-test-<number>` (an .apk) for
browser phones such as Appetize.io or BrowserStack. It is debug-signed: never upload it to Google Play.

1. Open the finished run in GitHub > Actions > Android app.
2. Under **Artifacts**, download `FoundCo-android-<number>` and unzip it: `FoundCo-android-<number>.aab`.
3. Play Console > FoundCo > Test and release > Testing > Internal testing > Create new release > upload the .aab.

The build number (`versionCode`) is the GitHub run number, so every build can be uploaded.

### Upload key (one time)

Google Play only accepts files signed with FoundCo's upload key. It lives in four GitHub repository secrets
(Settings > Secrets and variables > Actions): `FOUND_UPLOAD_KEYSTORE_BASE64`, `FOUND_UPLOAD_STORE_PASSWORD`,
`FOUND_UPLOAD_KEY_PASSWORD`, `FOUND_UPLOAD_KEY_ALIAS`. Without them the build still runs but the .aab is unsigned
and Play refuses it. Keep a private copy of the key file; if it is lost, Play Console can reset the upload key
(Test and release > App integrity). Google signs the app for customers with its own key (Play App Signing).

### Build on a computer (optional)

Node.js 24+, JDK 21 and Android Studio (Android SDK). In this `mobile` folder: `npm ci`, `npm run sync:android`,
`npm run open:android`. The Play listing icon (512 x 512) is `android/store/play-icon-512.png`.
