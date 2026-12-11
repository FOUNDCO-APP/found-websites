# FoundCo iPhone starter

This is a Capacitor iOS project for `app.foundco`, the FoundCo app registered in Apple Developer. It bundles offline device checks for Face ID and an on-device notification. The notification is scheduled by the iPhone. Both checks run without an account or a network connection.

## Build in Codemagic

Add the App Store provisioning profile for `app.foundco` to **Code signing identities**. In Codemagic, start **FoundCo iPhone to TestFlight** manually on the `mobile/foundco-ios` branch. It uses the Apple team connection named **Mambo Studio ASC** and the profile for FoundCo's bundle ID. It uploads the build to App Store Connect. Choose internal testers in App Store Connect after processing.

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
