## Introduction

After version 1.0 ships, the platforms keep moving. Google Play raises its required target API level every year, Apple raises the minimum Xcode and SDK for uploads, React Native ships a new minor version every few months, and every native SDK you depend on deprecates something. An app nobody touches gradually loses the ability to ship an update, often exactly when a fix is urgent.

Maintenance is therefore a schedule, not a reaction. This article covers keeping a React Native app (CLI or Expo) upgradeable, compliant and observable, with a release process that catches regressions before most users see them.

## What changes underneath a shipped app

Four forces act on a published app:

1. **Store requirements.** Google Play requires new apps and updates to target a recent Android API level. The deadline is usually 31 August each year, with an extension available on request, and the target is roughly the Android version released the year before. Existing apps that fall further behind stop being offered to new users on newer Android versions. The exact levels and dates change each year, so read the [target API level requirements](https://developer.android.com/google/play/requirements/target-sdk) when you plan. Apple publishes its minimum Xcode and SDK for App Store Connect uploads on its [upcoming requirements](https://developer.apple.com/news/upcoming-requirements/) page. Since April 2026, uploads must be built with Xcode 26 against the iOS 26 SDK.
2. **Framework support windows.** React Native actively supports only the latest few minor releases, so an app a year behind is already outside the window; check the [release support policy](https://reactnative.dev/versions) for the current list. Each Expo SDK is tied to one React Native version.
3. **Native SDK churn.** Firebase, ad SDKs and payment SDKs raise their minimum OS, Gradle and Xcode versions, and change their APIs on their own schedules.
4. **Behavior changes that come with a new target.** Raising `targetSdkVersion` is not a number change. Targeting Android 15 enforced edge-to-edge layout, and targeting Android 16 removes the opt-out and, on large screens, starts ignoring orientation and resizability restrictions.

A project two years behind faces several breaking upgrades at once, under deadline.

## Upgrade strategy

### Upgrade on a cadence, one step at a time

Upgrading React Native or the Expo SDK roughly every release or two, rather than once a year, keeps each step a small, reviewable diff and keeps you inside the support window. For React Native CLI projects, the [Upgrade Helper](https://react-native-community.github.io/upgrade-helper/) shows the template diff between any two versions. Apply it by hand, file by file, rather than regenerating the native projects.

```bash
# Expo: move to the next SDK, then align dependencies
npx expo install expo@latest
npx expo install --fix
npx expo-doctor

# React Native CLI: inspect what drifted before changing anything
npm outdated
npx react-native info
```

Read the release notes for every version you skip; React Native 0.87, for example, removed `InteractionManager`. Upgrade one major dependency per pull request where possible, so a regression can be traced back to a single change.

### Meeting the target API level

In a React Native CLI project, the SDK levels live in the root Gradle file. Each Expo SDK release sets these for you, and `expo-build-properties` can override them.

```groovy
// android/build.gradle
buildscript {
  ext {
    minSdkVersion = 24
    compileSdkVersion = 36
    targetSdkVersion = 36 // check Play's current requirement
  }
}
```

Plan the target bump as its own release. Read the Android behavior changes for that API level, test edge-to-edge insets, permissions and background work on a device running that version, and only then raise the number. Play also enforces native requirements. For example, updates targeting Android 15 or later must support 16 KB memory page sizes, which depends on every bundled `.so` library being built for it.

### Dependency hygiene

- Keep the dependency list short. Every native module is a future upgrade blocker.
- Before adding a library, check that it supports the New Architecture, has a recent release and has an active issue tracker.
- Commit the lockfile and update deliberately.
- Patch blocking upstream bugs with `patch-package`, and record why each patch exists so you can remove it later.

## Shipping safely

### Release checklist

A checklist makes releases repeatable by anyone on the team:

1. Version name and build number incremented.
2. Release build tested on a low-end Android device and an older iPhone.
3. Crash reporting verified with a forced test crash on a release build.
4. R8 mapping, native symbols and JS source maps archived for this version.
5. Feature flags for new features default to off or to a safe value.
6. Store listing, privacy declarations and data safety form still accurate.

### Staged rollouts

Google Play's staged rollouts release a version to a percentage of users. You can raise the percentage or halt the rollout, but halting does not remove the version from users who already installed it. The App Store's phased release for automatic updates works over seven days and can be paused. Both work best with a written rule, such as "do not go past 20% until crash-free users and the ANR rate match the previous version". Pair them with Remote Config kill switches (see [Remote Config and Safe Feature Rollouts](/notes/remote-config-feature-rollouts)).

### OTA updates and their limits

Over-the-air updates such as EAS Update replace the JavaScript bundle and assets without a store release. They cannot change native code, permissions or SDK versions. Both stores limit what they can do: Google Play's Device and Network Abuse policy only allows code that runs in an interpreter, such as JavaScript, to be updated outside Play, and Apple's App Review Guideline 2.5.2 forbids downloaded code that changes the app's features or primary purpose. Use OTA for fixes; ship features through review.

```json
{
  "expo": {
    "runtimeVersion": { "policy": "fingerprint" },
    "updates": {
      "url": "https://u.expo.dev/your-project-id",
      "checkAutomatically": "ON_LOAD"
    }
  }
}
```

The `fingerprint` policy derives the runtime version from the native project. An update built against different native code can then never be delivered to an incompatible binary, which is the main way OTA updates crash apps. EAS Update also supports percentage rollouts (`eas update --rollout-percentage=10`) and reverting them.

## Common mistakes and pitfalls

- Waiting for the Play deadline email before starting a target API upgrade.
- Jumping several React Native versions in one step with no intermediate builds.
- Treating `targetSdkVersion` as a one-line change without testing the behavior changes.
- Using OTA updates to ship features that would not pass review.
- Letting abandoned native libraries accumulate until one blocks an upgrade.

## Reliability: monitoring a live app

Monitor at three levels:

- **Crashes and ANRs:** Crashlytics plus Play Console Android vitals and Xcode Organizer.
- **Product health:** key funnels in Analytics, such as sign-in and checkout completion. A broken flow that does not crash shows up only here.
- **Backend:** API error rates and latency per app version, so a client release that floods the API is visible.

Tag crashes and events with the app version and OTA update ID. For reading crash reports, see [Debugging Android Production Crashes](/notes/android-production-crashes).

## Testing and debugging

Treat each upgrade as a release candidate. Run unit and component tests, then a small end-to-end smoke suite covering sign-in, the main flow, push notifications, payments and ads (see [Testing React Native Applications Effectively](/notes/testing-react-native)). Build release variants on both platforms; many upgrade breakages appear only after minification or native linking. Test on the newest OS version and on your minimum supported one.

> **Illustrative example:** Consider an app that needs to raise its target API level. A focused plan: upgrade React Native one minor version at a time, bump `targetSdkVersion` in a separate release, test edge-to-edge screens and notification permissions on the new Android version, then roll out at 5%, 20%, 50% and 100%.

## Key takeaways

- Maintenance is scheduled work. Platform requirements change every year whether or not your app does.
- Check Play's target API page and Apple's upcoming requirements page each quarter; do not rely on memory for dates.
- Upgrade React Native or the Expo SDK in small steps with the Upgrade Helper, `expo install --fix` and release notes.
- Treat a target SDK bump as a behavior change and test it.
- Keep native dependencies few, maintained and New Architecture compatible.
- Release with a checklist, staged rollouts and explicit halt criteria.
- Use OTA updates for JS fixes within store policy, with a fingerprint runtime version.
