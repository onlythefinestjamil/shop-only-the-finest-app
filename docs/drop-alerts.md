# Drop alerts

`PUSH_NOTIFICATIONS` in `lib/launchFlags.ts` is `off`. The app does not ask for notification permission and does not request a push token.

## When it turns on

1. Jamil sets the flag to `on` in a later change. This file does not do that.
2. The next native build needs `expo-notifications` (already a dependency) plus his APNs key and FCM credentials in EAS. Do not commit those keys.
3. `maybePromptForDropAlerts` runs after the first add-to-cart, not at launch. Sign-in is the other allowed moment.
4. The Expo push token would be registered with a Base44 function that does not exist yet. Name it `registerPushToken`. Until that function exists, the token stays on the device.

The plan is drop alerts only: a new product is published, the server sends one notification. No marketing blasts are specified here.
