## Introduction

Adding Firebase Analytics takes an afternoon. Getting analytics that answer questions takes design. Without a plan, apps end up with events named `ButtonClick`, `button_click` and `btnClicked` for the same action, parameters that change shape between releases, and screen reports that show one entry, `MainActivity`, for the whole app. Six months later nobody trusts the numbers, and the data cannot be fixed afterwards because Analytics does not rewrite history.

This article treats event tracking as a schema, with a defined vocabulary, enforced limits, privacy rules and validation. It uses the React Native Firebase v27 modular API (`@react-native-firebase/analytics`) and React Navigation 7.

## Designing the event taxonomy

Start from the questions, not the buttons. "Where do users drop out of onboarding?" needs a small set of step events. "Which paywall entry point converts?" needs the entry point as a parameter on one event, not ten separate events. A practical taxonomy has three layers:

- **Events** record that something meaningful happened. Name them `object_action` in past tense, such as `paywall_viewed`, `trial_started` and `search_performed`.
- **Parameters** add context to an event: `source`, `plan_id`, `results_count`. A parameter should take a small set of values. Free text and IDs make reports unreadable and can leak personal data.
- **User properties** describe the user rather than one action: `plan_tier`, `app_theme`. They segment every report.

Prefer Google's [recommended events](https://developers.google.com/analytics/devguides/collection/ga4/reference/events) where one fits, such as `sign_up`, `login`, `search`, `share` and `purchase`. They come with standard parameters and feed built-in reports. React Native Firebase exposes many of them as typed helpers, such as `logSignUp` and `logPurchase`. Use custom events for product-specific actions.

### Naming rules and limits

Event names are case-sensitive, must start with a letter, and may contain only letters, numbers and underscores. The prefixes `firebase_`, `google_` and `ga_` are reserved, and so are automatically collected names such as `first_open`, `session_start` and `app_update`. Analytics rejects events or parameters that break a rule or a limit. The limits that matter most for app streams, from Google's [collection limits](https://support.google.com/firebase/answer/9237506) page at the time of writing:

| Item | Limit |
| --- | --- |
| Distinctly named events | 500 per app user |
| Event name length | 40 characters |
| Parameters per event | 25 |
| Parameter name length | 40 characters |
| Parameter value length | 100 characters |
| User properties | 25 per Analytics property |
| User property name length | 24 characters |
| User property value length | 36 characters |

These limits change rarely but they do change, so check the linked page when you design a plan. Custom parameters also need to be registered as custom dimensions or metrics in Google Analytics before they appear in standard reports, and the number of those is limited per property.

## Implementation

### A typed tracking plan

Put the tracking plan in code, as a type. Then an event name or parameter that is not in the plan is a compile error, and the plan is reviewed in pull requests like any other schema change.

```ts
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';

// The tracking plan, as types: object_action names, and only
// low-cardinality, non-identifying parameters.
export type EventMap = {
  onboarding_completed: { steps_skipped: number };
  paywall_viewed: { source: 'onboarding' | 'settings' | 'limit_hit' };
  trial_started: { plan_id: 'monthly' | 'yearly' };
  search_performed: { results_count: number; has_filters: 0 | 1 };
  share_tapped: { content_type: 'recipe' | 'list' };
};

const NAME = /^[a-z][a-z0-9_]{0,39}$/;
const RESERVED = /^(firebase_|google_|ga_)/;

export function track<K extends keyof EventMap>(
  name: K,
  params: EventMap[K],
): void {
  if (__DEV__) {
    if (!NAME.test(name) || RESERVED.test(name)) {
      throw new Error(`Invalid analytics event name: ${name}`);
    }
    if (Object.keys(params).length > 25) {
      throw new Error(`Too many params on ${name}`);
    }
  }
  const eventName: string = name;
  logEvent(getAnalytics(), eventName, params);
}
```

The development-only checks catch mistakes early. Throwing in `__DEV__` is deliberate: a red screen during development is cheaper than a silently dropped event in production. Note that the search event records `results_count`, not the query text. Search text is free-form and can contain names, emails or addresses.

### Screen tracking with React Navigation

Automatic screen reporting records native screens: the Android activity and the iOS view controller. A React Native app usually has a single activity, so those reports say almost nothing. Turn automatic reporting off and log screens from the navigation container instead.

```json
{
  "react-native": {
    "google_analytics_automatic_screen_reporting_enabled": false,
    "analytics_auto_collection_enabled": false,
    "analytics_default_allow_analytics_storage": false,
    "analytics_default_allow_ad_storage": false,
    "analytics_default_allow_ad_user_data": false,
    "analytics_default_allow_ad_personalization_signals": false
  }
}
```

This `firebase.json` also starts the app with collection off and every consent type denied, which suits an opt-in consent flow. If your app does not need opt-in, set these values according to your own legal advice rather than copying them.

```tsx
import { useRef, type ReactNode } from 'react';
import {
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { getAnalytics, logScreenView } from '@react-native-firebase/analytics';
import type { RootStackParamList } from '../navigation/types';

export function NavigationRoot({ children }: { children: ReactNode }) {
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const lastScreen = useRef<string | undefined>(undefined);

  const reportScreen = () => {
    // Route *names* only. Params can carry IDs, emails or search text.
    const name = navigationRef.getCurrentRoute()?.name;
    if (!name || name === lastScreen.current) return;
    lastScreen.current = name;
    logScreenView(getAnalytics(), {
      screen_name: name,
      screen_class: name,
    }).catch(() => {});
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={reportScreen}
      onStateChange={reportScreen}
    >
      {children}
    </NavigationContainer>
  );
}
```

Calling the same function from `onReady` records the initial screen, which a handler on `onStateChange` alone would miss. Comparing with the previous name prevents duplicate views when the state changes without a screen change, for example when params update.

### Consent, user properties and user ID

Consent mode tells Google's SDKs what the user agreed to. `setConsent` updates any of `analytics_storage`, `ad_storage`, `ad_user_data` and `ad_personalization`, and the setting persists across launches until you call it again. `setAnalyticsCollectionEnabled` is a harder switch that stops collection entirely. The two do different jobs, so set both from the user's choice.

```ts
import {
  getAnalytics,
  setAnalyticsCollectionEnabled,
  setConsent,
  setUserProperty,
} from '@react-native-firebase/analytics';

export type ConsentChoice = { analytics: boolean; ads: boolean };

export async function applyConsent(choice: ConsentChoice) {
  const analytics = getAnalytics();
  await setConsent(analytics, {
    analytics_storage: choice.analytics,
    ad_storage: choice.ads,
    ad_user_data: choice.ads,
    ad_personalization: choice.ads,
  });
  await setAnalyticsCollectionEnabled(analytics, choice.analytics);
}

// Low-cardinality segments only. Never names, emails or phone numbers.
export async function setSegments(plan: 'free' | 'pro', theme: string) {
  const analytics = getAnalytics();
  await setUserProperty(analytics, 'plan_tier', plan);
  await setUserProperty(analytics, 'app_theme', theme.slice(0, 36));
}
```

If the app shows ads, the same consent state should drive the ad SDK's consent flow. See [Integrating Google AdMob in React Native](/notes/admob-react-native). `setUserId` lets you join sessions across devices, but the ID must be an opaque internal identifier, never an email address or phone number.

## Common mistakes and pitfalls

- Tracking UI elements (`blue_button_clicked`) instead of user intent (`trial_started`).
- Using IDs, timestamps or free text as parameter values, which creates high-cardinality data that reports cannot group.
- Renaming events between releases, which splits one time series into two.
- Logging events before consent is known, or forgetting that withdrawing analytics or ad storage consent clears user properties.
- Spending the 25 user properties on values that belong on events.
- Forgetting to register custom parameters as custom dimensions, then wondering why they are missing from reports.

## Privacy and data quality

Google's policy prohibits sending personally identifiable information to Analytics. That includes email addresses, phone numbers and names, and also PII hidden inside route params, URLs, error messages and search text. Google's [PII best practices](https://support.google.com/analytics/answer/6366371) list the common leak paths. Enforce this in code: the typed plan only accepts known parameters, and screen tracking sends route names, not params. Disclose analytics collection in the App Store privacy details and the Google Play Data safety form, and keep those declarations consistent with what the SDK actually sends. On performance, `logEvent` is cheap: events are queued and batched by the native SDK. Do not add your own batching layer.

## Testing and debugging

Events are normally batched and uploaded about once an hour, so ordinary builds are useless for checking a new event. DebugView in the Firebase console shows events from devices in debug mode in near real time.

```bash
# Android: enable debug mode for one app, then disable it again
adb shell setprop debug.firebase.analytics.app com.example.app
adb shell setprop debug.firebase.analytics.app .none.

# iOS: add -FIRDebugEnabled to the Xcode scheme's launch arguments
# (and -FIRDebugDisabled to switch it off again)
```

Debug-mode events are not excluded from reports or the BigQuery export, so set up a developer traffic filter. Validate each new event against the plan: the name, every parameter and its type, and the absence of PII. Rejected events and parameters are reported in the device logs, so check Logcat or the Xcode console when something does not appear. Add a unit test that mocks `logEvent` and asserts the exact payload of each `track` call, as described in [Testing React Native Applications Effectively](/notes/testing-react-native). Review the tracking plan whenever a release adds or changes events.

## Key takeaways

- Design events from product questions, with `object_action` names and low-cardinality parameters.
- Encode the tracking plan as TypeScript types, and check names and limits in development.
- Stay within the documented limits: 40-character event names, 25 parameters per event and 25 user properties.
- Turn off automatic screen reporting and log route names from the React Navigation container.
- Drive consent mode and the collection switch from the user's choice, and never send PII.
- Verify every new event in DebugView, and filter developer traffic out of reports.
