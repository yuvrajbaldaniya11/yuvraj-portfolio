## Introduction

"Expo or React Native CLI?" used to be a question about limits. Expo meant a managed sandbox where you could not add your own native code, and the CLI meant full control at the cost of maintaining Xcode and Gradle projects by hand. That trade-off no longer holds. Current Expo (this article assumes SDK 54 or later) runs any native library through development builds and generates native projects from configuration.

So the real question is narrower: who owns the `android/` and `ios/` directories, and which build and release tooling do you want?

## What each setup gives you

A **React Native CLI** project, created with `npx @react-native-community/cli@latest init`, is a JavaScript app plus two committed native projects. You edit `AndroidManifest.xml`, `Info.plist`, Gradle files and the Podfile directly. Upgrades mean applying the template diff from the React Native Upgrade Helper by hand.

An **Expo** project adds three layers on top of React Native:

- **The Expo SDK and CLI.** Maintained native modules tested together for each SDK release, plus `npx expo` for dev servers, bundling and native runs.
- **Continuous Native Generation (CNG).** `npx expo prebuild` generates `android/` and `ios/` from `app.json` or `app.config.ts` plus config plugins. The native directories become git-ignored build artifacts.
- **EAS**, a set of optional hosted services: EAS Build (cloud builds and signing), EAS Submit (store uploads) and EAS Update (over-the-air JavaScript and asset updates). EAS works with bare projects too.

### Expo Go is not your app

Expo Go is a prebuilt store app with a fixed set of native modules for one SDK version. It cannot load a native library it does not already include, and Expo itself describes it as primarily an educational tool. Its store builds support a single SDK version and can lag behind new releases. Use it for learning and prototypes, not as the base of a production app.

A **development build** is your app compiled with `expo-dev-client`. It contains exactly your native dependencies and config, plus a launcher that connects to the Metro dev server. You rebuild it only when native dependencies or config change.

```bash
npx expo install expo-dev-client

# Local native build (needs Android Studio / Xcode)
npx expo run:android
npx expo run:ios --device

# Or a cloud build installable by the team
eas build --profile development --platform android

# Then start Metro for the dev build
npx expo start
```

## Implementation: native changes, builds and releases

### Config plugins instead of hand edits

With CNG, any native change you make by hand is lost the next time you run `npx expo prebuild --clean`. Native configuration therefore lives in config plugins: functions that modify the generated manifest, plist, Gradle files or Podfile during prebuild. Most libraries with native setup ship one. For your own changes you write a local plugin, which Expo recommends writing in TypeScript and loading through `tsx`.

```ts
// plugins/withVendorKey.ts
import {
  AndroidConfig,
  ConfigPlugin,
  withAndroidManifest,
  withInfoPlist,
} from 'expo/config-plugins';

const withVendorKey: ConfigPlugin<{ apiKey: string }> = (
  config,
  { apiKey },
) => {
  config = withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
      cfg.modResults,
    );
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      app,
      'com.vendor.sdk.API_KEY',
      apiKey,
    );
    return cfg;
  });
  return withInfoPlist(config, (cfg) => {
    cfg.modResults.VendorApiKey = apiKey;
    return cfg;
  });
};

export default withVendorKey;
```

```ts
// app.config.ts
import 'tsx/cjs';
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    ['./plugins/withVendorKey.ts', { apiKey: process.env.VENDOR_KEY }],
  ],
});
```

Run `npx expo prebuild --clean` and inspect the generated files. Plugins should be idempotent, because without `--clean` prebuild applies them on top of existing output.

### EAS Build, Submit and Update

`eas.json` defines build profiles: typically a dev client, an internal QA build and a store build, each tied to an update channel.

```json
{
  "cli": { "appVersionSource": "remote" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": { "distribution": "internal", "channel": "preview" },
    "production": { "channel": "production", "autoIncrement": true }
  },
  "submit": {
    "production": { "android": { "track": "internal" } }
  }
}
```

EAS Update publishes a JavaScript bundle and assets to a channel, and builds on that channel download it. The constraint that matters is the **runtime version**: an update may only run on a binary whose native code matches what the JavaScript expects. The `fingerprint` policy hashes the native project inputs, so adding a native module produces a new runtime and old binaries never receive the incompatible update. The `appVersion` policy is simpler, but relies on you bumping the version whenever native code changes.

```json
{
  "expo": {
    "runtimeVersion": { "policy": "fingerprint" },
    "updates": { "url": "https://u.expo.dev/<project-id>" }
  }
}
```

### When the bare CLI still makes sense

A plain CLI project is still reasonable when:

- **Brownfield integration.** React Native lives inside an existing native app, and CNG is not designed to own that project.
- **Heavy custom native code.** Large native modules, custom build flavours or vendor SDKs that would need many fragile plugins.
- **Existing native pipelines.** Stable Fastlane, Gradle and Xcode pipelines with native engineers who own them.
- **Hard constraints.** Policy or contracts rule out a hosted build service, although local builds and `eas build --local` remain options.

Even then, a bare project can use Expo modules and EAS: "bare" describes who owns the native folders, not whether Expo is present.

### Migrating in either direction

From CLI to Expo, go incrementally: run `npx install-expo-modules@latest` and verify the build, move bundling to Expo CLI, then optionally adopt CNG by moving every native customization into config or plugins and deleting the native folders once a regenerated build matches.

To go the other way, run `npx expo prebuild`, commit `android/` and `ios/`, and stop running prebuild. EAS Build sees committed native directories and skips prebuild, so hand edits survive. This step is easy to take and hard to undo.

## Common mistakes and pitfalls

- **Shipping on Expo Go assumptions.** Testing only in Expo Go hides missing native config until the first real build. Move to a development build early.
- **Editing generated native files.** With CNG, a hand edit in `android/` or `ios/` is silently lost on the next clean prebuild. Put the change in a plugin.
- **Half-committed native folders.** Committing `ios/` "just once" quietly turns off prebuild on EAS. Decide on CNG or committed native code and document the choice.
- **Mismatched runtime versions.** Pushing an update that needs a new native module to old binaries can crash the app at startup. Use the `fingerprint` policy, or treat native changes as store releases only.
- **Upgrading many SDKs at once.** Move one Expo SDK at a time, use `npx expo install --fix` to align dependency versions, and read each SDK's changelog for breaking changes.

## Release safety with over-the-air updates

OTA updates fix JavaScript bugs without waiting for review, and can break every installed copy of an app at once. Treat them like releases: publish to a preview channel that a QA build reads from, promote to production, keep updates small, and use EAS Update's rollback when one misbehaves. `expo-updates` falls back to the bundle embedded in the binary when an update cannot be loaded, so that bundle must always be one you are happy to ship.

Store rules apply as well. Apple and Google both restrict what downloaded code may change about an app's purpose and functionality. Read the current App Review Guidelines and Google Play policies rather than assuming a change is allowed because it is "only JavaScript". Signing credentials also need an owner: whether EAS or you manage the keystore and certificates, back them up and restrict access. [Publishing React Native Apps to Google Play Store](/notes/google-play-publishing) and [iOS App Store Release and Deployment Workflow](/notes/ios-app-store-release) cover the store side.

## Testing and debugging

Test release-like binaries, not just development builds. An internal `preview` build runs the same bundling and minification as production, where many release-only failures appear. For native issues, run `npx expo prebuild --clean` and open the generated project in Android Studio or Xcode for full native logs and debuggers. `npx expo-doctor` checks for dependency version mismatches and config problems. Jest with the `jest-expo` preset covers the JavaScript side (see [Testing React Native Applications Effectively](/notes/testing-react-native)). For crash triage in release builds, see [Debugging Android Production Crashes](/notes/android-production-crashes).

## Key takeaways

- Expo today is a framework plus optional services, not a sandbox. Any native library works through development builds.
- Use Expo Go only for learning and prototypes. Build apps on a development build.
- With CNG, native folders are generated, and every native change belongs in config or a config plugin.
- EAS Build, Submit and Update are optional and also work with bare projects.
- Tie OTA updates to a runtime version policy, and stage them through channels.
- Choose a bare CLI project for brownfield apps or heavy custom native code, and migrate incrementally in either direction.
