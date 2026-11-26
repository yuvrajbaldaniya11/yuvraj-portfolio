## Introduction

Getting a React Native app onto the App Store has little to do with JavaScript. It means satisfying a chain of Apple systems: code signing, capabilities, App Store Connect metadata, privacy declarations, TestFlight and App Review. Each fails in its own way, often late: at upload time or during review.

This article walks through that chain, from a React Native project to TestFlight and the App Store.

## The pieces Apple checks

| Piece | What it is | Where it lives |
| --- | --- | --- |
| Bundle ID | Unique app identifier, such as `com.example.app` | Apple Developer portal and the Xcode target |
| Capabilities | Entitlements such as Push or Sign in with Apple | App ID and the `.entitlements` file |
| Distribution certificate | Proves the build comes from your team | Keychain, or managed by Xcode or EAS |
| Provisioning profile | Ties the bundle ID, certificate and entitlements together | Generated per bundle ID |
| Version and build | `CFBundleShortVersionString` and `CFBundleVersion` | `Info.plist`, via build settings |

**Automatic signing** lets Xcode create and renew certificates and profiles. **Manual signing** pins specific profiles, which suits CI and teams that share one distribution identity. With manual signing someone has to own renewal, and revoking a shared certificate breaks every machine that uses it. A middle path is automatic signing driven by an App Store Connect API key, so CI can provision without an Apple ID login.

Capabilities must match on both sides. Enabling Push Notifications in Xcode adds the `aps-environment` entitlement, and the provisioning profile must include it. For APNs, prefer a single `.p8` authentication key over per-app push certificates. It does not expire, and one key works for all your apps. If you use FCM, upload the key to Firebase. The full setup is covered in [Production Push Notifications with FCM and Notifee](/notes/fcm-notifee-push-notifications).

Apple also sets minimum toolchain rules. Since 28 April 2026, uploads must be built with Xcode 26 or later against the iOS 26 SDK. Check Apple's "Upcoming requirements" page before each release cycle.

## From project to TestFlight

### Versioning

The version (`1.4.0`) is what users see. The build number (`57`) must increase for every upload of that version, and App Store Connect rejects a duplicate. In React Native templates, `Info.plist` reads both values from the `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` build settings. That means CI can inject the build number without editing files.

### Archive and upload

Locally, select the **Any iOS Device** destination, then choose **Product > Archive**. In the Organizer, click **Distribute App** and choose **App Store Connect**. In CI, use the same steps from the command line:

```bash
cd ios && bundle exec pod install && cd ..

xcodebuild archive \
  -workspace ios/MyApp.xcworkspace \
  -scheme MyApp \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath build/MyApp.xcarchive \
  CURRENT_PROJECT_VERSION="$BUILD_NUMBER"

xcodebuild -exportArchive \
  -archivePath build/MyApp.xcarchive \
  -exportOptionsPlist ios/ExportOptions.plist \
  -exportPath build/export \
  -allowProvisioningUpdates \
  -authenticationKeyPath "$ASC_KEY_PATH" \
  -authenticationKeyID "$ASC_KEY_ID" \
  -authenticationKeyIssuerID "$ASC_ISSUER_ID"
```

With `destination` set to `upload`, the export step sends the build straight to App Store Connect:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
  <key>method</key>
  <string>app-store-connect</string>
  <key>destination</key>
  <string>upload</string>
  <key>signingStyle</key>
  <string>automatic</string>
  <key>teamID</key>
  <string>ABCDE12345</string>
</dict>
</plist>
```

The Release configuration bundles the JavaScript, strips the dev menu and compiles Hermes bytecode. If you use Crashlytics, upload the archive's dSYMs so stack traces are readable.

### Privacy manifests and required-reason APIs

Since May 2024, uploads must declare approved reasons for Apple's "required reason" APIs. These fall into five categories: file timestamps, system boot time, disk space, active keyboards and `UserDefaults`. The requirement covers third-party SDK code as well as your own. Recent React Native templates ship a `PrivacyInfo.xcprivacy`. This excerpt shows two of its entries:

```xml
<key>NSPrivacyAccessedAPITypes</key>
<array>
  <dict>
    <key>NSPrivacyAccessedAPIType</key>
    <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
    <key>NSPrivacyAccessedAPITypeReasons</key>
    <array><string>CA92.1</string></array>
  </dict>
  <dict>
    <key>NSPrivacyAccessedAPIType</key>
    <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
    <key>NSPrivacyAccessedAPITypeReasons</key>
    <array><string>C617.1</string></array>
  </dict>
</array>
<key>NSPrivacyTracking</key>
<false/>
```

Expo's documentation notes that Apple does not reliably read the manifests inside static CocoaPods dependencies. Check each native dependency's own `PrivacyInfo.xcprivacy`, and merge any reasons it declares into the app's manifest. In Expo, you do this with `ios.privacyManifests` in `app.json`. If you miss one, Apple emails the missing reasons after upload.

### App Privacy labels and ATT

The App Privacy section in App Store Connect describes what data the app and its SDKs collect, and whether it is used for tracking. Ad, analytics and crash-reporting SDKs all count, and the labels, the manifest and runtime behavior must agree.

If you track users as Apple defines tracking (for example, personalized ads that use the IDFA), you must request permission through App Tracking Transparency. That requires the `NSUserTrackingUsageDescription` purpose string. Don't show the prompt if you don't track, and never make app features conditional on the user's answer.

### TestFlight

Internal testing is for up to 100 App Store Connect users on your team, and builds are available to them as soon as processing finishes. External testing reaches up to 10,000 people by email or public link. The first build you add to an external group goes through Beta App Review. Every TestFlight build expires after 90 days.

Set `ITSAppUsesNonExemptEncryption` to `false` in `Info.plist` if your app only uses exempt encryption, such as HTTPS. That answers the export-compliance question once, instead of on every build.

### EAS Build and Submit

With Expo, or a React Native project that adopts EAS, the cloud manages credentials and versioning:

```json
{
  "cli": { "appVersionSource": "remote" },
  "build": {
    "production": { "autoIncrement": true }
  },
  "submit": {
    "production": { "ios": { "ascAppId": "1234567890" } }
  }
}
```

Then run `eas build --platform ios --profile production --auto-submit`. EAS can generate and store the distribution certificate and profile, increment the build number remotely, and upload to TestFlight. The trade-off is that EAS becomes the source of truth for credentials and build numbers, so run `eas build:version:sync` before any local Xcode build. For how this fits the wider tooling choice, see [Expo vs React Native CLI: Choosing the Right Setup](/notes/expo-vs-react-native-cli).

## Common mistakes and pitfalls

- **Reusing a build number.** The upload fails, so CI must own the number.
- **Missing purpose strings.** Accessing the camera, photos or location without an `NS…UsageDescription` crashes the app and fails review.
- **Entitlement drift.** Turning on a capability in the portal but not in Xcode, or the reverse, causes signing errors at export.
- **Testing only Debug builds.** Problems with Hermes, minification or a missing JS bundle appear only in Release.

## Reliability: designing for App Review

App Review rejections are predictable enough to design against. These guidelines come up most often:

- **2.1, App Completeness.** Crashes, broken links, placeholder content and missing demo credentials. If the app needs a login, give reviewers a working account in the review notes.
- **4.x, Design.** Guideline 4.2 rejects apps with minimal functionality, such as a thin website wrapper. Guideline 4.3 rejects spam: many near-identical apps. That matters for any developer account that publishes several similar consumer apps, so give each one distinct functionality.
- **5.1.1, Data Collection and Storage.** Ask only for the permissions you need, and write purpose strings that explain why. If users can create an account, they must be able to delete it from inside the app.

Re-read the current App Review Guidelines before major releases, as details change. When a rejection arrives, reply to App Review with specifics; a clear explanation sometimes resolves it without a new build.

## Testing and debugging

- **Run Release locally.** Use `npx react-native run-ios --mode Release`, or `npx expo run:ios --configuration Release`, on a physical device.
- **Validate before uploading.** Organizer's **Validate App** catches signing and entitlement errors before the upload does.
- **Generate a privacy report.** In Organizer, right-click the archive and choose **Generate Privacy Report** to see the manifests it aggregates.
- **Use TestFlight crash data.** Crashes from testers appear in Xcode's Organizer, and Crashlytics needs dSYMs to symbolicate them.
- **Test the update path.** Install the App Store version, then update to the TestFlight build to catch migration bugs.

For the Android side of the same release, see [Publishing React Native Apps to Google Play Store](/notes/google-play-publishing).

## Key takeaways

- Choose automatic signing by default, with an App Store Connect API key for CI. Use manual signing only when someone owns renewal.
- Keep capabilities, entitlements and profiles in sync, and use a `.p8` APNs key for push.
- Let CI or EAS own build numbers. Every upload needs a higher one.
- Declare required-reason APIs for your code and your SDKs, and keep the App Privacy labels consistent with them.
- Request ATT only if you track, and never gate features on the answer.
- Design against guidelines 2.1, 4.2/4.3 and 5.1.1 before submitting, not after a rejection.
