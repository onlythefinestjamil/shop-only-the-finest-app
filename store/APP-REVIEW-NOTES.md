# App Review notes

Replace `REPLACE_WITH_DEMO_ACCOUNT` before submission. Do not put a real password in git.

## Demo account

- Email: `REPLACE_WITH_DEMO_ACCOUNT`
- Password: set in App Store Connect review notes, not in this file
- The account can sign in with email and password. Social sign-in needs the Google redirect URI and the published Apple association file.

## What the reviewer can do

1. Open Shop. The first launch shows a short welcome, then the catalog.
2. Open a product, pick options, and add it to the cart.
3. Checkout opens Shopify inside the app for physical goods. Inner Circle is an in-app subscription. The products are not in App Store Connect yet, so Subscribe stays disabled and nothing is charged.
4. Profile → Privacy and terms → Delete account is available after sign-in. Signed out, the same screen explains that sign-in is required.

## Sign-in methods

- Email and password, with a verification code for new accounts
- Google, Apple, and Facebook buttons each call that provider
- Google currently fails at Google until `https://app.base44.com/api/apps/auth/callback` is on the OAuth client
- Apple and Facebook cannot return to the app until `docs/site-files/apple-app-site-association` is published

## Payments

Physical products use the Shopify checkout WebView. That is the existing store checkout, not an in-app purchase. Inner Circle subscriptions use StoreKit once the product ids in `lib/config.ts` exist. Until then the app does not charge. Juke The Movement merch is not in this app.

## Account deletion

Path: Profile → Privacy and terms → Delete account. The app calls the account service and clears the device only after the server accepts the deletion.
