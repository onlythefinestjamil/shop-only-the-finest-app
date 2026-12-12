# Drop alerts

`PUSH_NOTIFICATIONS` in `lib/launchFlags.ts` is `off`. The app does not ask for notification permission and does not request a push token.

## When it turns on

1. Jamil sets the flag to `on` in a later change. This file does not do that.
2. The next native build already lists the `expo-notifications` config plugin. It still needs his APNs key and FCM credentials in EAS. Do not commit those keys. This repo does not add a new project id. The prompt reuses the public EAS project id already in `app.json`.
3. `maybePromptForDropAlerts` runs after the first add-to-cart, not at launch. The welcome screen is the other allowed moment, and that control stays disabled while the flag is off.
4. If the flag is on, `maybePromptForDropAlerts` asks for permission and reads an Expo push token. The token is held in memory for that process only. A missing project id or a thrown permission call returns null. The module does not `fetch` the token anywhere. A later Base44 function named `registerPushToken` could accept it. That function does not exist, and this app does not call it.

The plan is drop alerts only: a new product is published, the server sends one notification. No marketing blasts are specified here.
