## Introduction

Adding "Meta ads" to a React Native app sounds like installing one more SDK. In practice there is no official Meta Audience Network SDK for React Native. Meta ships native Android and iOS SDKs, and since 2021 Audience Network has served app inventory through bidding only. So the real question is not "which package do I install?" It is "which bidding or mediation setup will carry Meta's demand into my app, and is it worth the cost?"

This article covers how Meta demand reaches a React Native app, the most common setup, and the trade-offs that decide whether it pays for itself.

## How Meta demand reaches a React Native app

Audience Network does not let you set manual CPMs or waterfall positions. An impression goes to Meta only when Meta wins an auction run by a supported bidding partner. Google's current AdMob mediation guides for Android and iOS list Meta Audience Network as **bidding only**, and the adapter dropped waterfall support years ago. Meta's own quick start says Audience Network "exclusively uses bidding" in Android and iOS apps.

That leaves three realistic architectures:

| Approach | What you integrate | Main trade-off |
| --- | --- | --- |
| AdMob mediation with the Meta adapter | AdMob SDK, plus Google's Meta adapter | Easiest if AdMob is already your primary network |
| Another mediation platform | That platform's RN SDK and its Meta adapter | Worth it only if you move all mediation there |
| Custom native module | Audience Network SDK behind your own bridge | You still need a bidding partner; rarely justified |

The third option is the trap. Wrapping the native SDK in a Turbo Module is easy, but a bidding-only placement with no auction behind it does not fill. Unless you run your own bidding infrastructure, a custom bridge adds maintenance without adding demand.

For an app that already uses `react-native-google-mobile-ads` (see [Integrating Google AdMob in React Native](/notes/admob-react-native)), AdMob mediation is the shortest path. The rest of this article assumes it.

## Implementation: AdMob mediation with the Meta adapter

The setup spans three places, and a mistake in any one of them shows up as "Meta never fills" with no error in your JavaScript.

### Meta side

Meta's quick start lists two prerequisites. First, the app must have a **live listing** on Google Play or the App Store, because Monetization Manager looks the app up by its store URL or bundle ID. Second, you need a Meta Business account; a personal Facebook account is not enough. Inside Monetization Manager, create a property for the app, then create one placement per ad format and copy each Placement ID. A brand-new app therefore cannot receive Meta demand until its first version is live, so plan Meta for a later update.

### AdMob side

In the AdMob console, open the mediation group for each format and platform. Add Meta Audience Network as a **bidding** ad source, accept the partnership agreement, and map the Placement IDs. Google's guide also asks you to add Meta to the EU and US state regulation ad-partner lists in AdMob's privacy settings. Meta is not registered on the IAB Global Vendor List, so EU consent for Meta goes through Google's Additional Consent mechanism instead of the TCF string. Publish an `app-ads.txt` file on your developer website as well; Google warns that skipping it can cost significant revenue.

### App side

Since v17, the library ships mediation adapters as optional scoped packages. The Meta package pins Google's adapter, and therefore the matching `FBAudienceNetwork` version, on both platforms. From 17.3 it also exposes Meta's privacy hooks:

```bash
npx expo install @react-native-google-mobile-ads/facebook
# Bare React Native: yarn add, then pod install
```

With Expo, add its config plugin alongside the core one. Its only option is `skAdNetworkItems`, the SKAdNetwork IDs that Meta publishes for iOS attribution. Copy them from Meta's current documentation, because the list changes:

```json
{
  "expo": {
    "plugins": [
      [
        "react-native-google-mobile-ads",
        {
          "androidAppId": "ca-app-pub-…~…",
          "iosAppId": "ca-app-pub-…~…"
        }
      ],
      [
        "@react-native-google-mobile-ads/facebook",
        { "skAdNetworkItems": ["<ids from Meta's docs>"] }
      ]
    ]
  }
}
```

The privacy hooks have to run **before** `mobileAds().initialize()`, because the values travel inside the bid request. In the consent flow from the AdMob article, they go after consent and ATT resolve and just before `initialize()`:

```ts
import { Platform } from 'react-native';
import mobileAds from 'react-native-google-mobile-ads';
import {
  setAdvertiserTrackingEnabled,
  setDataProcessingOptions,
} from '@react-native-google-mobile-ads/facebook';
import { getTrackingPermissionsAsync } from 'expo-tracking-transparency';

export async function initAdsWithMeta(): Promise<void> {
  if (Platform.OS === 'ios') {
    // Run after the ATT prompt has resolved.
    const { granted } = await getTrackingPermissionsAsync();
    setAdvertiserTrackingEnabled(granted);
  }
  // LDU with country 0 / state 0 lets Meta geolocate the user.
  // Pass [] to explicitly disable LDU. Confirm with your legal team.
  setDataProcessingOptions(['LDU'], 0, 0);

  await mobileAds().initialize();
}
```

On iOS 17 and later, recent Audience Network SDKs ignore the advertiser-tracking setter and read the ATT status directly, so the call matters mostly on older versions. On Android it is a no-op. Limited Data Use (LDU) is Meta's mechanism for US state privacy laws. Whether you enable it is a compliance decision, not an engineering default.

## Common mistakes and pitfalls

- **Expecting Meta to fill a pre-release build.** Without a live store listing there is no property, and so no Meta demand.
- **Adding Meta as a waterfall source.** The current adapter is bidding-only. Configure it in the bidding section.
- **Forgetting the AdMob privacy lists.** If Meta is missing from the EU and US state ad-partner lists, Meta may not be eligible for those requests.
- **Pinning adapters by hand.** Mismatched Google Mobile Ads SDK and adapter versions cause build failures or silent no-fill. Prefer the scoped package's pins.
- **Shipping with Meta test mode on.** Google's adapter guide says to disable it before release; test ads earn nothing.

## Reliability, privacy and cost

Every mediation adapter is a closed-source native SDK running in your process. The library's docs describe a reported iOS launch crash inside Meta's framework, which happens before any JavaScript runs and which no JS-side guard can catch. Treat each adapter upgrade like a dependency upgrade: a staged rollout, crash-free-session monitoring, and a quick path to remove the adapter if it misbehaves. Also account for binary size and startup cost, and for the App Privacy and Data safety declarations that a new ad SDK changes. See [iOS App Store Release and Deployment Workflow](/notes/ios-app-store-release).

When is Meta demand worth it? It depends on your traffic, so measure it rather than assume it. AdMob supports **A/B tests on mediation groups**: variant B can add or remove an ad source, and AdMob reports scaled earnings for each variant. A reasonable process looks like this:

1. Ship the adapter in a release, so that it is present but inactive.
2. Run a mediation-group A/B test with Meta added in variant B.
3. Compare estimated earnings alongside crash rate, startup time and retention for the same period.
4. Keep Meta only if the incremental revenue survives the operational cost.

> **Illustrative example:** Consider a utility app with mostly Tier-2 traffic and a single banner. If the A/B test shows Meta rarely wins auctions, keeping its SDK adds crash surface and app size for little gain. In that case the right decision is to remove it.

## Testing and debugging

Meta and Google each have their own test mode, and a Google "Test Ad" label does not prove that a mediated network is in test mode. Following Google's Meta adapter guide:

- Register the device as a test device in AdMob, and enable test mode for it in Meta's Monetization Manager.
- On that device, install the Facebook app and log in, as Google's guide requires.
- Open Ad Inspector with `mobileAds().openAdInspector()` and use single ad source testing with "Meta Audience Network (Bidding)".
- Turn off test mode in both consoles before release.

To confirm in code that the adapter initialized and which source won a request, log the adapter statuses and the response info in debug builds:

```ts
import mobileAds, {
  InitializationState,
  type ResponseInfo,
} from 'react-native-google-mobile-ads';

export async function initAndLogAdapters(): Promise<void> {
  const statuses = await mobileAds().initialize();
  for (const s of statuses) {
    const ready =
      s.state === InitializationState.AdapterInitializationStateReady;
    console.log(s.name, ready ? 'ready' : 'not ready', s.description);
  }
}

export function logWinner(info: ResponseInfo | null): void {
  const winner = info?.loadedAdapterResponse;
  console.log('served by', winner?.adSourceName ?? 'unknown');
}
```

Call `logWinner(ad.responseInfo)` after an ad's `LOADED` event. If Meta's adapter reports "not ready", suspect the native side: a missing dependency or a version mismatch. If it is ready but never wins, suspect configuration or demand.

## Key takeaways

- Meta does not offer an official React Native SDK, and Audience Network serves apps through bidding only.
- For apps already on AdMob, mediation with Google's Meta adapter via `@react-native-google-mobile-ads/facebook` is the shortest path.
- Meta demand needs a live store listing, a Business account, mapped placements and Meta on AdMob's privacy partner lists.
- Call `setAdvertiserTrackingEnabled` and `setDataProcessingOptions` before `mobileAds().initialize()`.
- Test with both Google and Meta test modes, and verify with Ad Inspector's single-source testing.
- Decide whether to keep Meta with a mediation A/B test that also weighs crash rate, app size and retention.
