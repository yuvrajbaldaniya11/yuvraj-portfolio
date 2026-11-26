## Introduction

Every ad impression is a trade. It earns a little revenue now, and it may cost a little of the user's patience, which shows up later as shorter sessions, lower retention and worse reviews. The impression's revenue appears in the AdMob dashboard the next day. The cost appears weeks later in a retention curve, and nobody connects it to the extra interstitial that shipped in the last release.

This article treats ad placement as an engineering problem. Placement rules live in one policy layer. Their parameters are tuned remotely, every impression is measured, and changes are validated with experiments that watch retention as well as revenue.

## Where ads belong

Each format has a natural moment, and most UX damage comes from using a format outside its moment.

| Format | Natural moment | Avoid |
| --- | --- | --- |
| Interstitial | A completed unit: level end, finished article, saved form | App launch, app exit, mid-task, back-to-back |
| Rewarded | A moment the user chooses: extra life, hint, unlock | Forcing it or hiding the "no" option |
| Banner | Persistent, outside scrolling content | Next to buttons, tab bars or tap-heavy areas |
| App open | Cold start or return from background | Combining it with an interstitial at the same moment |

These are not just UX preferences. Google's AdMob guidance on interstitials disallows showing them on app load or exit, after every user action, or immediately after another interstitial has closed. It also asks for no more than one interstitial for every two user actions. Rewarded ads, other than the rewarded interstitial format, must be shown only after the user "affirmatively and unambiguously" opts in, with the reward disclosed up front. Google's banner guidance discourages placing banners next to interactive elements, because the accidental clicks they cause count as invalid activity and can put the account at risk. Read the current versions of these pages in the AdMob help center, because they change.

Rewarded ads deserve special attention, because they are the one format where the user's interests and yours can align. A well-designed rewarded offer is a feature: the user trades a short video for something they actually want. If the opt-in rate is low, the reward is probably not worth the time, and placing the offer more aggressively won't fix that.

## Architecture: a policy layer driven by Remote Config

Scattering `if (count % 3 === 0) showAd()` across screens makes placement impossible to reason about or tune. Instead, put every decision behind one gate, and feed it parameters from Firebase Remote Config. That way caps and cooldowns can change without a release. The parameter-design and rollout side of Remote Config is covered in [Remote Config and Safe Feature Rollouts](/notes/remote-config-feature-rollouts).

The example uses the React Native Firebase modular API (v27):

```ts
import {
  fetchAndActivate,
  getBoolean,
  getNumber,
  getRemoteConfig,
} from '@react-native-firebase/remote-config';

export type AdPolicy = {
  cooldownMs: number;
  maxPerSession: number;
  minActions: number;
  adFreeFirstSession: boolean;
};

const rc = getRemoteConfig();
// Placeholder values, not recommendations. Used until a fetch succeeds.
rc.defaultConfig = {
  ad_inter_cooldown_sec: 180,
  ad_inter_max_per_session: 3,
  ad_inter_min_actions: 3,
  ad_free_first_session: true,
};

export async function loadAdPolicy(): Promise<AdPolicy> {
  await fetchAndActivate(rc).catch(() => false);
  // Non-numeric values fall back to the lower bound.
  const clamp = (v: number, lo: number, hi: number) =>
    Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
  const cooldownSec = getNumber(rc, 'ad_inter_cooldown_sec');
  return Object.freeze({
    cooldownMs: clamp(cooldownSec, 60, 3600) * 1000,
    maxPerSession: clamp(getNumber(rc, 'ad_inter_max_per_session'), 0, 10),
    // Never below 2, to stay within AdMob's interstitial guidance.
    minActions: clamp(getNumber(rc, 'ad_inter_min_actions'), 2, 20),
    adFreeFirstSession: getBoolean(rc, 'ad_free_first_session'),
  });
}
```

Assigning `defaultConfig` replaces any defaults set earlier, so in a real app merge these keys into the single defaults object described in the Remote Config article. The clamps are the important part. A typo in the Remote Config console, such as a cooldown of `0`, a cap of `100` or a non-numeric string, should never turn into a policy violation in production. Read the policy once per session and freeze it, so that values don't change halfway through a session.

The gate itself is plain, testable TypeScript, with an injectable clock:

```ts
import type { AdPolicy } from './adPolicy';

export class InterstitialGate {
  private lastShownAt = 0;
  private shown = 0;
  private actions = 0;

  constructor(
    private readonly policy: AdPolicy,
    private readonly firstSession: boolean,
    private readonly now: () => number = Date.now,
  ) {}

  recordAction(): void {
    this.actions += 1;
  }

  canShow(): boolean {
    const p = this.policy;
    if (this.firstSession && p.adFreeFirstSession) return false;
    if (this.shown >= p.maxPerSession) return false;
    if (this.actions < p.minActions) return false;
    return this.now() - this.lastShownAt >= p.cooldownMs;
  }

  recordShown(): void {
    this.lastShownAt = this.now();
    this.shown += 1;
    this.actions = 0;
  }
}
```

At a break point, call `recordAction()`. Then, if `canShow()` is true and an ad has already loaded, show it and call `recordShown()`. Continue navigation after the ad's `CLOSED` event, not before. The load/show lifecycle itself is covered in [Integrating Google AdMob in React Native](/notes/admob-react-native). If restarting the app should not reset the cooldown, persist `lastShownAt`. As a server-side backstop, use AdMob's per-ad-unit frequency capping.

### Banners without layout shift

A banner that appears a moment after the screen renders pushes content down. Users then tap what moved under their finger, which is bad UX and a source of accidental clicks. Keep anchored banners outside scrolling content, reserve their slot, and keep the slot's height after the first load, even across refreshes:

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

export function ReservedBanner({ unitId }: { unitId: string }) {
  // 50 is the smallest standard banner height. Adaptive sizes are taller.
  const [height, setHeight] = useState(50);
  return (
    <View style={{ height, alignItems: 'center' }}>
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={(d) => setHeight(d.height)}
        onSizeChange={(d) => setHeight(d.height)}
      />
    </View>
  );
}
```

## Common mistakes and pitfalls

- **Optimizing on revenue alone.** A change that raises ad revenue per user today and lowers retention next month can lose money overall.
- **Treating impressions as free.** Every interstitial competes with the user's actual goal in the app.
- **Showing an interstitial on a slow load.** If the ad is not already loaded, skip it. Don't make the user wait for it.
- **Stacking formats.** An app open ad followed by an interstitial at launch runs straight into Google's guidance against interstitials on app load.
- **No guardrails on remote values.** Remote Config makes mistakes instant and global, so clamp every number.
- **Hiding the reward's cost.** Rewarded ads must disclose what the user gets and let them decline.

## Performance: measuring the retention impact

Ad revenue per daily active user is easy to see. The cost in retention is not, so every placement change should ship as an experiment, not a release. Firebase A/B Testing runs experiments on Remote Config parameters. Its built-in goals include estimated ad revenue, estimated total revenue, retention windows (1 day, 2–3 days, 4–7 days, and longer), and crash-free users.

A sensible setup looks like this:

1. **Primary metric:** estimated total revenue, so that ad-driven churn that reduces in-app purchases still counts.
2. **Guardrails:** 1-day and 7-day retention, plus crash-free users.
3. **Activation event:** a custom event that fires after the policy is read, such as `ad_policy_ready`. This ensures users who never reached the gate don't dilute the results.
4. **Duration:** long enough to cover the retention windows you care about. A test that looks good after three days has not measured week-two churn.

Instrument the gate itself, so that you can tell which placement produced which impression:

```ts
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';

type Format = 'interstitial' | 'rewarded' | 'banner';

export function logPlacement(
  step: 'eligible' | 'shown' | 'skipped_not_loaded',
  placement: string,
  format: Format,
): void {
  logEvent(getAnalytics(), 'ad_placement', { step, placement, format });
}
```

For rewarded ads, log the full funnel: offer seen, offer accepted, and reward granted. A falling acceptance rate is an early warning that the reward has lost its value. For event naming and parameter limits, see [Firebase Analytics and Event Tracking Strategy](/notes/firebase-analytics-event-tracking).

> **Illustrative example:** Consider a puzzle app testing a 90-second cooldown against the 180-second baseline. Variant B shows higher estimated ad revenue in the first week, while its 4–7 day retention is lower with a confidence interval that excludes zero. The right call is to keep the baseline. It is not to ship variant B and "watch retention."

## Testing and debugging

- **Unit-test the gate.** Inject a fake clock and assert the first-session, cap, action and cooldown branches. It is plain TypeScript, so this is cheap.
- **Shorten the fetch interval in development.** Set `rc.settings` with `minimumFetchIntervalMillis: 0` in `__DEV__` builds only, so you can iterate on parameters. Production should keep a sensible interval to avoid throttling.
- **Watch events live.** Use Analytics DebugView. On Android, run `adb shell setprop debug.firebase.analytics.app <package>`. On iOS, pass `-FIRDebugEnabled` as a launch argument.
- **Check experiment assignment.** Firebase A/B Testing lets you assign a test device to a specific variant, so you can verify each one before rollout.
- **Confirm policy compliance manually.** Walk the critical flows as a user would, and count how many interstitials you see per session and where they appear.

## Key takeaways

- Match each format to its natural moment: interstitials at completed units, rewarded ads on opt-in, banners away from tap targets.
- Centralize placement decisions in one gate with cooldowns, session caps and minimum actions.
- Drive the gate from Remote Config, but clamp every remote value to policy-safe bounds.
- Reserve banner space and keep its height stable to avoid layout shift and accidental clicks.
- Ship placement changes as A/B tests, with total revenue as the primary metric and retention as a guardrail.
- Never judge a placement by next-day revenue alone. Let the experiment run past the retention windows that matter.
