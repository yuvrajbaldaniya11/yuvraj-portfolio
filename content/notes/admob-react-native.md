## Introduction

Adding AdMob to a React Native app looks like a one-afternoon job. The hard parts come later. Consent has to be collected before the SDK touches the network. iOS needs an App Tracking Transparency (ATT) story. Full-screen ads have a load/show lifecycle that fails in ways the happy path never shows. And one careless test click on a live ad can put the whole AdMob account at risk.

This article walks through a production-shaped integration with `react-native-google-mobile-ads` v17, the library maintained by Invertase.

## How the pieces fit together

The library bridges Google's native Mobile Ads SDKs and the User Messaging Platform (UMP) consent SDK. Version 17 sets a hard platform baseline: the New Architecture only, iOS 15.1 and Android `minSdk` 24, and from 17.1 onward React Native 0.86 or newer. Older apps should upgrade first or pin the previous major version and follow its docs.

Two kinds of identifier are involved, and mixing them up is a common cause of launch crashes:

- The **App ID** (`ca-app-pub-…~…`, with a tilde) identifies the app. It goes into native config, and the SDK crashes at startup without it.
- An **ad unit ID** (`ca-app-pub-…/…`, with a slash) identifies one placement. It goes into your JavaScript.

Because the package contains native code, it does not run in Expo Go. With Expo you use a development build, and the config plugin writes the App IDs into `Info.plist` and `AndroidManifest.xml` during prebuild:

```json
{
  "expo": {
    "plugins": [
      [
        "react-native-google-mobile-ads",
        {
          "androidAppId": "ca-app-pub-0000000000000000~1111111111",
          "iosAppId": "ca-app-pub-0000000000000000~2222222222",
          "delayAppMeasurementInit": true,
          "userTrackingUsageDescription": "Used to show more relevant ads."
        }
      ]
    ]
  }
}
```

In a React Native CLI project the same settings live under a root-level `react-native-google-mobile-ads` key in `app.json`, using snake_case names: `android_app_id`, `ios_app_id`, `delay_app_measurement_init` and `user_tracking_usage_description`. Don't add that root block in an Expo project; the docs say Expo apps should configure the plugin only. Changing any of these values needs a native rebuild.

`delayAppMeasurementInit` stops the SDK from starting app measurement before you call `initialize()`. Combined with the consent flow below, that keeps the SDK quiet until the user has made a choice.

## Implementation: consent, then initialize, then load

The order is not optional. Google's docs say the Mobile Ads SDK and mediation partners may start preloading ads as soon as `initialize()` runs, so the consent flow has to finish first. Request configuration, such as test device IDs, also has to be set before initialization.

```ts
import mobileAds, { AdsConsent } from 'react-native-google-mobile-ads';

let startup: Promise<boolean> | null = null;

async function gatherAndInit(): Promise<boolean> {
  try {
    // Updates consent info and shows the form only when required.
    await AdsConsent.gatherConsent();
  } catch (e) {
    // The SDK falls back to the previous session's consent state.
    console.warn('Consent update failed', e);
  }

  const { canRequestAds } = await AdsConsent.getConsentInfo();
  if (!canRequestAds) return false;

  await mobileAds().setRequestConfiguration({
    testDeviceIdentifiers: __DEV__ ? ['HASHED_DEVICE_ID'] : [],
  });
  await mobileAds().initialize();
  return true;
}

export function startAds(): Promise<boolean> {
  if (!startup) {
    startup = gatherAndInit().then((ok) => {
      if (!ok) startup = null; // allow a retry after consent changes
      return ok;
    });
  }
  return startup;
}
```

Memoising the promise means several screens can call `startAds()` at once while initialization still happens only once. Gate every ad load on its result.

Consent also needs a way back in. When `privacyOptionsRequirementStatus` is `AdsConsentPrivacyOptionsRequirementStatus.REQUIRED`, show a "Privacy options" entry in settings that calls `AdsConsent.showPrivacyOptionsForm()`.

### ATT on iOS

On iOS you need an ATT story as well as GDPR consent. The simplest route is to configure an IDFA explainer message in AdMob's Privacy & messaging section. UMP then shows the explainer and the system ATT prompt as part of `gatherConsent()`. If you would rather control the prompt yourself, call `requestTrackingPermissionsAsync()` from `expo-tracking-transparency` after the consent form and before `initialize()`.

Either way, the Info.plist needs `NSUserTrackingUsageDescription`, which the plugin's `userTrackingUsageDescription` option provides. Never make app features depend on the user allowing tracking. App Review treats that as a violation. Ads still serve when tracking is denied.

### Banners

A banner is a component, but it still makes a network request, so mount it only after `startAds()` resolves to `true`. `LARGE_ANCHORED_ADAPTIVE_BANNER` is the current recommendation for a persistent bar, and `ANCHORED_ADAPTIVE_BANNER` is deprecated. On iOS, the web view behind a banner can be killed while the app is suspended. The library therefore recommends reloading on foreground:

```tsx
import { useRef } from 'react';
import { Platform } from 'react-native';
import {
  BannerAd,
  BannerAdSize,
  TestIds,
  useForeground,
} from 'react-native-google-mobile-ads';

const unitId = __DEV__
  ? TestIds.ADAPTIVE_BANNER
  : 'ca-app-pub-0000000000000000/3333333333';

export function FooterBanner({ enabled }: { enabled: boolean }) {
  const ref = useRef<BannerAd>(null);

  useForeground(() => {
    if (Platform.OS === 'ios') ref.current?.load();
  });

  if (!enabled) return null;
  return (
    <BannerAd
      ref={ref}
      unitId={unitId}
      size={BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER}
      onAdFailedToLoad={(e) => console.warn('banner', e.reason)}
    />
  );
}
```

### Interstitials: preload, show, reload

A full-screen ad has a lifecycle: create, `load()`, wait for `LOADED`, `show()`, then wait for `CLOSED` and load the next one. Show only an ad that has already loaded, at a natural break.

```ts
import {
  AdEventType,
  InterstitialAd,
  TestIds,
} from 'react-native-google-mobile-ads';

const unitId = __DEV__
  ? TestIds.INTERSTITIAL
  : 'ca-app-pub-0000000000000000/4444444444';

export function createInterstitial() {
  const ad = InterstitialAd.createForAdRequest(unitId);
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const offs = [
    ad.addAdEventListener(AdEventType.LOADED, () => { attempt = 0; }),
    ad.addAdEventListener(AdEventType.ERROR, (e) => {
      // 'no-fill' is routine; back off instead of hammering.
      const delay = Math.min(5_000 * 2 ** attempt++, 300_000);
      timer = setTimeout(() => ad.load(), delay);
      if (e.phase === 'show') console.warn('show failed', e.reason);
    }),
    ad.addAdEventListener(AdEventType.CLOSED, () => ad.load()),
  ];

  ad.load();

  return {
    showIfReady(): Promise<boolean> {
      if (!ad.loaded) return Promise.resolve(false);
      // Since v17.2 a failed show rejects instead of throwing.
      return ad.show().then(() => true, () => false);
    },
    dispose() {
      clearTimeout(timer);
      offs.forEach((off) => off());
      ad.destroy();
    },
  };
}
```

Since v17.2, calling `show()` on an ad that is not loaded rejects the returned promise instead of throwing synchronously. Handle the rejection, as above. Errors now carry a `reason` (for example `no-fill` or `network-error`) and a `phase` (`load` or `show`), so branch on those instead of the legacy `code` strings. Google's guidance is to show a loaded ad within about an hour, or four hours for app open ads. A long-lived preloaded instance should therefore be refreshed rather than kept forever.

### Rewarded ads

Rewarded ads add one event that matters: `RewardedAdEventType.EARNED_REWARD`. Grant the reward on that event, not on `CLOSED`. A user who dismisses the ad early has not earned anything.

```ts
import {
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';

export function loadHintAd(userId: string, onEarned: () => void) {
  const ad = RewardedAd.createForAdRequest(
    __DEV__ ? TestIds.REWARDED : 'ca-app-pub-0000000000000000/5555555555',
    { serverSideVerificationOptions: { userId } },
  );
  const off = ad.addAdEventListener(
    RewardedAdEventType.EARNED_REWARD,
    () => onEarned(),
  );
  ad.load();
  return { ad, off };
}
```

If the reward has real value, such as currency or premium content, enable server-side verification in AdMob. Then grant the reward from your backend's SSV callback, not from the client event. The client can be tampered with; the signed callback cannot. The `useInterstitialAd` and `useRewardedAd` hooks wrap this lifecycle for simple screens. Use their options form (`{ adUnitId, requestOptions, autoLoad }`), because the positional form is deprecated in v17. Let the hook manage that ad's lifetime instead of destroying it yourself.

## Common mistakes and pitfalls

- **Initializing before consent.** Ad requests go out before the user has chosen.
- **A wrong or missing App ID.** It crashes at launch, often before JavaScript runs.
- **Showing on demand.** Calling `load()` and then `show()` in the same tap leaves the user staring at nothing on slow networks.
- **Retrying no-fill in a tight loop.** No-fill is normal, so back off.
- **Leaking listeners.** Imperative ads are yours to `destroy()`.
- **Placing ads where users tap.** A banner glued to a navigation bar or a game's tap area produces accidental clicks. Google's banner guidance specifically discourages this.

## Reliability and policy: avoiding invalid traffic

AdMob's policies forbid clicking your own ads, and interaction with live ads during development can be treated as invalid traffic. The defence is structural, not a matter of being careful:

- Use `TestIds` for every unit whenever `__DEV__` is true, as in the examples above.
- Register physical QA devices through `testDeviceIdentifiers`. Emulators and simulators are test devices automatically.
- Keep release builds away from internal testers who might tap ads, or register their devices too.
- Never reward users for clicking ads or for viewing anything other than an opted-in rewarded ad.
- Publish an `app-ads.txt` file on your developer website, so buyers can verify your inventory.

Watch the click-through rate per ad unit after each release; a sudden spike is a red flag.

## Testing and debugging

- **Confirm test mode visually.** Google-served test creatives carry a "Test Ad" or "Test mode" label. If a real-looking ad appears on a debug build, stop and check the unit IDs.
- **Find a device's hashed ID.** The SDK logs a ready-to-paste snippet: in logcat on Android, and in the Xcode console on iOS.
- **Test the EEA consent flow from anywhere.** Pass `debugGeography: AdsConsentDebugGeography.EEA` and your `testDeviceIdentifiers` to `gatherConsent()` or `requestInfoUpdate()`. Call `AdsConsent.reset()` to see the form again. ATT state only resets when you reinstall the app.
- **Inspect a request.** `mobileAds().openAdInspector()` opens Google's Ad Inspector, which shows each request, how each ad source responded and why a request did not fill.
- **Check the release build.** Test one on a real device before submitting, since R8 and config problems often appear only there.

For mediation partners such as Meta Audience Network, see [Meta Ads Integration and Monetization Patterns](/notes/meta-ads-monetization). For where and how often to show these ads, see [Ad Placement, User Experience and Revenue Optimization](/notes/ad-placement-ux-revenue).

## Key takeaways

- `react-native-google-mobile-ads` v17 requires the New Architecture, iOS 15.1 and Android `minSdk` 24; 17.1+ also needs React Native 0.86+.
- Collect consent with `AdsConsent.gatherConsent()`, check `canRequestAds`, then call `mobileAds().initialize()` exactly once.
- Handle ATT through UMP's IDFA message or `expo-tracking-transparency`, and never make features depend on the user allowing tracking.
- Preload full-screen ads, show them only when they have loaded, reload on `CLOSED`, and back off on no-fill.
- Grant rewards on `EARNED_REWARD`, and use server-side verification for anything valuable.
- Use test IDs and registered test devices so that live ads are never tapped during development.
