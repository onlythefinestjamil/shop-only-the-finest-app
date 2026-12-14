# Shared Stripe membership — proposal only

The app calls the website's existing functions. It does not add or redeploy them.

Live functions, read from `only-the-finest-app` at `621a6e2`:

- `createStripeCheckout` requires a signed-in website account. It reads the Stripe price from Base44 secrets and returns a Checkout or billing-portal URL. The secret key never reaches the app.
- `membershipAccount` with `status`, `join`, or `confirm` is the shared entitlement. `confirm` checks that the Checkout session belongs to that same account.

## What the app can do now

- Expo web, signed in: the same two calls as the website, then the browser goes to the Checkout URL.
- Expo web, signed out: the website's hosted login (`redirectToLogin`), then checkout. Profile social buttons stay off.
- Native, US storefront, signed in: the Checkout URL opens in the system browser.
- Native, signed out: `https://shoponlythefinest.com/membership` opens in the system browser. That page calls `createStripeCheckout`.
- On return to `/membership` with a `session_id`, the app calls `confirm` only when that website account is signed in here. Otherwise it says it cannot confirm.

`createStripeCheckout` only accepts `Origin` `https://shoponlythefinest.base44.app` or `https://shoponlythefinest.com`. Any other origin, including this Expo web host and the native app, falls back to `https://shoponlythefinest.base44.app/membership?session_id=...`. The app does not claim `base44.app` as a universal link.

## Proposed website change — do not apply from this repo

1. Keep the return URL server-chosen. Add `https://www.shoponlythefinest.com/membership` and `onlythefinest://membership` to that allowlist. Do not accept an arbitrary client URL.
2. Put `session_id` on that return URL so a universal link can open this app.
3. Give the app a way to hold the same website session the functions already require. Do not add a public status lookup that skips sign-in.

Until that ships, a native purchase that starts without a website session returns to the website, and this app cannot mark the membership active.

Store billing (`expo-iap`) stays in the repo and is off. Turning it on without a server that writes the same member row would sell a second subscription the website cannot see. If App Review requires the same membership as an in-app purchase, that receipt mapping is a separate proposal. It is not built here.
