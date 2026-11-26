## Introduction

A crash that never happens on your device but appears across many sessions in production is the normal case, not the exception. Production builds are minified by R8, run precompiled Hermes bytecode, use stripped native libraries and run on hardware you do not own. The work splits into three parts: make every report readable, collect enough context to understand it, and reproduce it in a build that behaves like the one users have.

This article assumes React Native 0.82+ with Hermes, the React Native Firebase modular API for Crashlytics, and the Android Gradle Plugin with R8 enabled for release.

## Three kinds of stack trace

A React Native app on Android can fail in three layers, and each one needs its own key to decode:

| Layer | Typical failure | What makes it readable |
| --- | --- | --- |
| Java/Kotlin | Exception in a native module or SDK | R8 `mapping.txt` |
| Native (C/C++) | `SIGSEGV` in a `.so` library | Unstripped native symbols |
| JavaScript | Unhandled JS error | Hermes source map |

An *ANR* (Application Not Responding) is a separate category. It is not a crash. Android reports it when the **main** thread is blocked, for example when input is not handled within about five seconds. A stalled JavaScript thread makes the app feel frozen, but because touches still reach the main thread, it often does not register as an ANR. The two problems look different in the data and have different causes.

Crashlytics and the Play Console's Android vitals overlap but are not the same. Crashlytics sees only sessions where its SDK initialized and the user allowed collection, but it adds custom keys, logs and non-fatal errors. Play vitals sees every opted-in device, including crashes before your code runs, and it is the data Google uses for its bad-behavior thresholds. Use both.

## Making reports readable

### Java and native symbols

Enable R8 for release and let the Crashlytics Gradle plugin upload the mapping file. The plugin uploads mappings for obfuscated builds unless you disable it. Native symbols need an explicit flag and an upload task.

```groovy
// android/app/build.gradle
apply plugin: "com.google.firebase.crashlytics"

android {
  buildTypes {
    release {
      minifyEnabled true
      proguardFiles getDefaultProguardFile("proguard-android-optimize.txt"),
        "proguard-rules.pro"
      ndk { debugSymbolLevel "FULL" } // symbols packaged in the AAB for Play
      firebaseCrashlytics {
        nativeSymbolUploadEnabled true
      }
    }
  }
}
```

The native symbol upload is a separate task. Run it after each release build, for example `./gradlew app:bundleRelease app:uploadCrashlyticsSymbolFileRelease` from the `android` directory.

When you upload an AAB, Play Console gets the `mapping.txt` from the bundle, and with `debugSymbolLevel` set, it also gets the native symbols. Copy the mapping file from `app/build/outputs/mapping/release/` into your release archive anyway. It is overwritten on every build, and `retrace` needs the exact file for a given release. Prebuilt native libraries from Maven are often already stripped, so frames inside them may stay as raw addresses.

### JavaScript and Hermes source maps

A Hermes release stack shows frames like `p@1:132161`: a minified name and a bytecode offset. The React Native Gradle plugin writes a source map during release builds. Archive it for every version you ship, because a map from a different commit gives wrong results without any error.

```bash
VERSION=$(git describe --tags --always)
MAP=android/app/build/generated/sourcemaps/react/release
mkdir -p "release-artifacts/$VERSION"
cp "$MAP/index.android.bundle.map" "release-artifacts/$VERSION/"

# Later, with a stack trace copied from a crash report:
npx metro-symbolicate \
  "release-artifacts/$VERSION/index.android.bundle.map" < stack.txt
```

Check the build output for the actual map path in your version. The React Native docs also show the Hermes flags that make the map generation explicit. React Native Firebase sends JavaScript stack traces to Crashlytics but documents no source-map upload, so plan to symbolicate JS frames offline with archived maps. Tools such as Sentry do this server-side, if that trade-off is worth an extra SDK.

## Adding context with Crashlytics

A readable stack trace tells you *where* the app failed. You also need *what state* it was in. Use custom keys for state, logs for breadcrumbs, and `recordError` for failures you caught.

```ts
import {
  getCrashlytics,
  log,
  recordError,
  setAttributes,
  setUserId,
} from "@react-native-firebase/crashlytics";

const crashlytics = getCrashlytics();

export async function setCrashContext(userId: string, plan: string) {
  await setUserId(crashlytics, userId); // opaque ID, never email/phone
  await setAttributes(crashlytics, { plan, ota_channel: "production" });
}

export function breadcrumb(message: string) {
  log(crashlytics, message); // e.g. "checkout: payment sheet opened"
}

export function reportHandled(error: unknown, where: string) {
  const err = error instanceof Error ? error : new Error(String(error));
  log(crashlytics, `handled in ${where}`);
  recordError(crashlytics, err);
}
```

React Native Firebase installs a global handler that records unhandled JS exceptions as crashes. Errors thrown during render need an error boundary, or the user sees a blank screen with no non-fatal report:

```tsx
import { Component, type ErrorInfo, type ReactNode } from "react";
import { getCrashlytics, log, recordError } from
  "@react-native-firebase/crashlytics";

type Props = { fallback: ReactNode; children: ReactNode };

export class CrashBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    const crashlytics = getCrashlytics();
    log(crashlytics, info.componentStack ?? "no component stack");
    recordError(crashlytics, error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
```

If Google Analytics for Firebase is enabled, Crashlytics also attaches recent Analytics events as breadcrumbs, which is often enough to see the user's path. Crashlytics limits the number of custom keys and the size of logs; check the Firebase docs for current limits.

## Common mistakes and pitfalls

- Building with R8 but never archiving `mapping.txt`, so older releases cannot be retraced.
- Leaving `nativeSymbolUploadEnabled` off and treating native crashes as unreadable.
- Symbolicating a JS stack with the map from a different build.
- Putting emails, phone numbers or tokens in custom keys or logs. Crash data is still user data.
- Recording every caught network error as a non-fatal, which buries real defects.
- Missing R8 keep rules for classes loaded by reflection. The result is a `ClassNotFoundException` that only happens in release builds.
- Initializing several SDKs synchronously in `Application.onCreate`, which is a common source of startup ANRs.

## Reliability: Android vitals and release gates

Play Console shows the user-perceived crash rate and the user-perceived ANR rate over a rolling 28 days. The current bad-behavior thresholds are 1.09% and 0.47% overall, and 8% for any single phone model. Above them, Play may reduce your app's visibility or show a warning on its store listing. Check the [Android vitals documentation](https://developer.android.com/topic/performance/vitals) for current values.

ANR clusters in Play Console include the main thread's stack. That stack usually points to disk or database I/O, `SharedPreferences` writes waiting during lifecycle changes, synchronous SDK initialization or a lock shared with a background thread. Use staged rollouts as a gate: watch crash-free users and ANR rate for the new version before increasing the percentage, and halt the rollout if they regress (see [Building and Maintaining Production Mobile Apps](/notes/maintaining-production-mobile-apps)).

## Testing and debugging

Reproduce on a release build, not a debug one. Debug builds skip R8, load JavaScript from Metro and enable cleartext HTTP in the React Native template, so a release-only bug may simply not exist there.

```bash
npx react-native run-android --mode release
adb logcat -c
adb logcat --pid="$(adb shell pidof -s com.example.app)" \
  'ReactNativeJS:V' 'AndroidRuntime:E' '*:S'
adb logcat -b crash -d   # recent crashes from the crash buffer
```

Quote the filter specs; zsh treats a bare `*:S` as a glob. To test exactly what Play delivers, including Play App Signing, use the internal testing track or internal app sharing. A common release-only failure is Google Sign-In or another Firebase feature failing because the Play app-signing certificate's SHA fingerprint was never added to the Firebase project.

> **Illustrative example:** Consider a crash that appears only on Android 9 devices from one manufacturer. Filter Crashlytics by OS version and device, read the custom keys for the screen and feature flags, then reproduce on a matching emulator image with the same flags set through Remote Config.

Also force a test crash before each major release with `crash(getCrashlytics())` on a release build. This confirms that reports arrive and that symbols resolve.

## Key takeaways

- Java, native and JavaScript stack traces each need their own artifact: `mapping.txt`, native symbols and the Hermes source map.
- Archive all three for every release; retrace and symbolication need the exact build.
- Use custom keys for state, logs for breadcrumbs and `recordError` for meaningful handled failures, with no personal data.
- ANRs mean the main thread was blocked; a stalled JS thread usually shows up as poor responsiveness instead.
- Watch Android vitals thresholds during staged rollouts and halt early.
- Reproduce on release builds from the Play testing tracks, and check with `adb logcat`.
