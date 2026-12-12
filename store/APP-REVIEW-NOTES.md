# App Review notes

Replace `REPLACE_WITH_DEMO_ACCOUNT` before submission. Do not put a real password in git.

## Demo account

- Email: `REPLACE_WITH_DEMO_ACCOUNT`
- Password: set in App Store Connect review notes, not in this file
- The account can sign in with email and password. Social sign-in needs the Google redirect URI and the published Apple association file.

## What the reviewer can do

1. Open Shop. The first launch shows a short welcome, then the catalog.
2. Open a product, pick options, and add it to the cart.
3. Checkout opens Shopify inside the app for physical goods. Digital memberships are not sold here.
4. Profile → Privacy and terms → Delete account is available after sign-in. Signed out, the same screen explains that sign-in is required.

## Sign-in methods

- Email and password, with a verification code for new accounts
- Google, Apple, and Facebook buttons each call that provider
- Google currently fails at Google until `https://app.base44.com/api/apps/auth/callback` is on the OAuth client
- Apple and Facebook cannot return to the app until `docs/site-files/apple-app-site-association` is published

## Payments

Physical products use the Shopify checkout WebView. That is the existing store checkout, not an in-app purchase. Membership tiers are descriptive only.

## Account deletion

Path: Profile → Privacy and terms → Delete account. The app calls the account service and clears the device only after the server accepts the deletion.
