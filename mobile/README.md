# FoundCo iPhone starter

This is a Capacitor iOS project for `app.foundco`, the FoundCo app registered in Apple Developer. It bundles a local launch check. The first build can open without a connection and never connects to a customer site or service.

## Build in Codemagic

In Codemagic, start **FoundCo iPhone build check** manually on the `mobile/foundco-ios` branch. The workflow compiles the offline starter for an iPhone simulator without Apple credentials. This check does not install on a phone or upload to TestFlight.

To install the offline build on an iPhone, add the App Store provisioning profile for `app.foundco` to **Code signing identities**. Start **FoundCo iPhone to TestFlight** manually on the same branch. It uses the Apple team connection named **Mambo Studio ASC** and the profile for FoundCo's bundle ID. It uploads the build to App Store Connect. Choose internal testers in App Store Connect after processing.

## Run on a Mac (optional)

Use Node.js 24 or newer and Xcode 27 or newer. In a terminal opened to this `mobile` folder, run:

```sh
npm ci
npm run sync:ios
npm run open:ios
```

In Xcode, select an iPhone simulator and run the **App** scheme. The simulation passes when the FoundCo launch check appears, including with the network off. For a real iPhone, select the FoundCo Apple developer team under **Signing & Capabilities**. Retain the bundle identifier `app.foundco`.

## Protect live client accounts

Keep this starter offline until a separate test backend is ready. For connected testing, use only Shawn-owned test accounts in that environment. If those accounts exist only in production, create equivalent test accounts with fixture data. Keep live client records, uploads, notifications, and billing outside the test environment. Before distributing a connected build, verify that its server rejects real customer accounts and that its credentials cannot reach production.

Sign-in, camera, private save, upload recovery, and TestFlight distribution are separate steps.
