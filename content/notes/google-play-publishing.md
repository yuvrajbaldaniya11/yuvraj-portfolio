## Introduction

Shipping a React Native app on Google Play takes more than an upload. You need a reproducible signed build, keys you cannot afford to lose, version numbers that only ever increase, and testing tracks that catch release-only bugs before real users do. You also need a rollout you can stop, and a set of Play Console declarations that will block the release if they do not match what the binary actually does.

This article walks through that pipeline for a React Native CLI project, with EAS Submit as an option. Store policy changes often, so where a rule depends on current policy, it links to the official page.

## Bundles, signing and the two keys

Google Play requires new apps to be published as Android App Bundles (`.aab`). An AAB is not installable by itself. Play generates optimized APKs from it for each device configuration, and signs them. That signing step is what Play App Signing means, and it splits signing into two keys.

| Key | Who holds it | Used for | If lost |
| --- | --- | --- | --- |
| Upload key | You | Signing the AAB you upload | Request an upload key reset in Play Console |
| App signing key | Google | Signing the APKs users install | Not recoverable if you manage it yourself |

New apps are enrolled in Play App Signing by default, with a key that Google generates. So the certificate users' devices see is the **app signing** certificate, not your upload certificate. Any service that pins your app's SHA-1 or SHA-256 fingerprint needs the fingerprint from **Play Console → App integrity**. That includes Google Sign-In and phone auth in Firebase, and Android API keys restricted for Google Maps. Register both certificates, the upload key's for local release builds and the app signing key's for builds installed from Play.

### Generating and protecting the upload key

```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore my-upload-key.keystore -alias my-key-alias \
  -keyalg RSA -keysize 2048 -validity 10000

# Build the bundle (output: app/build/outputs/bundle/release/)
cd android && ./gradlew bundleRelease
```

Keep the keystore and its passwords out of the repository. Store the passwords in `~/.gradle/gradle.properties` on your machine, and as encrypted secrets in CI. Back up the keystore and its passwords together in a secrets vault. An upload key reset is possible, but it blocks releases while it is pending.

### Gradle signing and versioning

```groovy
android {
    defaultConfig {
        // CI passes a monotonically increasing build number
        versionCode((System.getenv("VERSION_CODE") ?: "1").toInteger())
        versionName "2.4.0"
    }
    signingConfigs {
        release {
            if (project.hasProperty("MYAPP_UPLOAD_STORE_FILE")) {
                storeFile file(MYAPP_UPLOAD_STORE_FILE)
                storePassword MYAPP_UPLOAD_STORE_PASSWORD
                keyAlias MYAPP_UPLOAD_KEY_ALIAS
                keyPassword MYAPP_UPLOAD_KEY_PASSWORD
            }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release // template uses debug
            minifyEnabled true
            proguardFiles getDefaultProguardFile(
                "proguard-android-optimize.txt"), "proguard-rules.pro"
        }
    }
}
```

`versionCode` is the integer Play compares. Every upload needs a code that has never been used before, on any track, and devices only update to a higher code than the one installed, so in practice it must always increase. `versionName` is the string users see, and Play does not compare it. Derive `versionCode` from your CI build number. Its maximum is 2,100,000,000, which rules out schemes that encode the full date and time.

## Testing tracks and staged rollouts

Play gives you four tracks, and a sensible release moves through them in order.

- **Internal testing.** Up to 100 testers, available within minutes, and may skip the standard reviews. Use it for every release candidate.
- **Closed testing.** Testers you invite by email list or Google Group. Use it for QA and beta groups.
- **Open testing.** Anyone can join from the store listing. Use it for wider betas.
- **Production.** Usually released as a staged rollout.

New personal developer accounts have an extra gate. If your personal account was created after 13 November 2023, Google requires a closed test with at least 12 testers who have stayed opted in for at least 14 consecutive days before you can apply for production access. Organisation accounts are not subject to this rule. Plan the two weeks into the launch, and confirm the [current requirements](https://support.google.com/googleplay/android-developer/answer/14151465) first.

A staged rollout releases to a percentage of users, such as 5%, then 20%, 50% and 100%. Between steps, watch crash-free users and ANRs in Crashlytics and Android vitals. If something is wrong, **halt** the rollout. New users stop receiving the update, but anyone who already installed it keeps it, because Play cannot downgrade an installed app. The fix is a new build with a higher `versionCode`, which may simply be the previous code rebuilt. A server-side kill switch through [Remote Config](/notes/remote-config-feature-rollouts) is often faster than either.

### EAS Submit as an option

If you build with EAS, or simply want uploads scripted, EAS Submit uploads an AAB to a chosen track with a Google Cloud service account key that you grant access in Play Console. It also works for an AAB built locally, through `eas submit -p android --path ./app-release.aab`.

```json
{
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./secrets/play-service-account.json",
        "track": "production",
        "releaseStatus": "inProgress",
        "rollout": 0.05
      }
    }
  }
}
```

`rollout` only applies when `releaseStatus` is `inProgress`. Keep the service account key out of git, like the keystore. Fastlane's `supply` is the equivalent outside Expo tooling, and [Expo vs React Native CLI](/notes/expo-vs-react-native-cli) covers the wider trade-off.

## Common mistakes and pitfalls

- **Shipping the debug signing config.** The React Native template's release build type points at `signingConfigs.debug`. Play rejects debug-signed uploads, and a local "release" build signed with the debug key hides the problem.
- **Wrong SHA fingerprints.** Google Sign-In fails, or Maps renders blank, only in Play-installed builds, because only the upload key's fingerprint was registered.
- **Reusing a `versionCode`.** The upload is rejected, even when the earlier build with that code was an abandoned internal test.
- **R8 stripping classes used through reflection.** With `minifyEnabled true`, some native SDKs need keep rules. Test the minified build, not just debug.
- **`org.gradle.configureondemand=true` in `gradle.properties`.** It can make the release build skip bundling the JS, which produces an app that cannot start without Metro.

## Policy checks that block a release

Many blocked releases come from declarations, not code.

- **Data safety form.** Declare what data the app and its SDKs collect and share. Firebase Analytics, Crashlytics and the Google Mobile Ads SDK all collect data that belongs in this form, and each documents what to declare. Update the form whenever you add or upgrade an SDK.
- **Advertising ID.** The Play Console declaration must match whether the merged manifest contains the `AD_ID` permission. Ad SDKs may add it for you.
- **Target API level.** Play requires new apps and updates to target a recent Android API level, and the threshold moves every year. Check the [target API level requirements](https://developer.android.com/google/play/requirements/target-sdk) when planning each release, because raising `targetSdkVersion` changes runtime behavior and needs testing of its own. See [Building and Maintaining Production Mobile Apps](/notes/maintaining-production-mobile-apps).
- **Sensitive permissions.** Permissions such as background location or exact alarms need a declaration and a justification that matches the visible feature.
- **Privacy policy, content rating and app access.** Give reviewers working credentials for anything behind a login.

## Testing and debugging

Install the exact AAB you will upload. `bundletool` generates and installs device-specific APKs as Play does.

```bash
bundletool build-apks --bundle=app-release.aab \
  --output=app.apks --ks=my-upload-key.keystore \
  --ks-key-alias=my-key-alias --ks-pass=pass:"$KS_PASS" \
  --connected-device
bundletool install-apks --apks=app.apks
```

Then install from the internal track, the only way to exercise the app-signing certificate and catch fingerprint problems. Review the pre-launch report that Play generates for testing builds. An AAB carries its R8 mapping file, so Android vitals can deobfuscate stack traces, but Crashlytics needs its own mapping upload through its Gradle plugin. Reading those reports is covered in [Debugging Android Production Crashes](/notes/android-production-crashes), and the iOS counterpart of this process is in [iOS App Store Release and Deployment Workflow](/notes/ios-app-store-release).

## Key takeaways

- Ship AABs signed with an upload key, and let Play App Signing hold the app signing key.
- Back up the keystore and passwords together, outside the repository.
- Register both the upload and the app-signing SHA fingerprints with Firebase, Maps and any other service that checks them.
- Derive `versionCode` from CI and never reuse one, because every upload on every track counts.
- Promote builds through internal, closed and open testing, and budget for the 12-tester, 14-day closed test on new personal accounts.
- Release to production with a staged rollout you are ready to halt, and remember that the only rollback is a new build.
- Keep the Data safety, Advertising ID and permission declarations in sync with your SDKs, and check the official target API page before each release.
