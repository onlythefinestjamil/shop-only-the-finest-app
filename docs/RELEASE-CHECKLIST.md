# Release checklist

Docs only. The ordered go-live steps are `docs/release/GO-LIVE.md`. Do not run a build, submit, or publish until Jamil says so for that step.

## Staging

- Preview and standalone profiles set `EXPO_PUBLIC_APP_ENV=staging`.
- Replace `REPLACE_WITH_STAGING_BASE44_APP_ID` with the real staging Base44 app id before a staging build calls the API. Until then the client is not constructed.
- Confirm the staging catalog is not the production Shopify admin token. The app still calls Base44 `getShopifyProducts` and `createCheckout`.
- Walk shop, product, cart, sign-in, and the membership screen. Membership products will be missing until the store ids exist. That empty state is expected.
- Confirm Juke product links show “Not available here” and do not enter the cart.
- Walk the flows in `docs/qa/sweep-2026-12-12.md` on a device, including VoiceOver or TalkBack and Reduce Motion. Confirm a zero-price line cannot check out, a second checkout tap does nothing, and `/auth` returns to the shop.

## Jamil's approvals

- Membership product ids created in App Store Connect and Play Console, Paid Applications Agreement accepted, and server keys kept off the app. See `HANDOFF.md`.
- A new EAS build, only after Jamil approves it, on image `macos-tahoe-26.6-xcode-27.1`. The `9beeef0` store binary has no scene manifest.
- Customer Account shop id and client id stay placeholders until Jamil supplies them. Do not invent them.
- APNs and FCM keys stay out of the repo. Push stays off. The `expo-notifications` plugin is registered for a later build.
- Ad-hoc iOS credentials before a preview build can queue.
- Social sign-in stays off. Do not set `EXPO_PUBLIC_SOCIAL_SIGN_IN` for the store binary.
- Publish `docs/site-files/` on the apex and www hosts. `www` must not 301 the association file.
- Play signing SHA-256 for `assetlinks.json`.
- Account deletion is the mail request on Profile → Settings. The app does not call Base44 `User.delete`.
- Apple submit identity rotated out of git history and stored in EAS.

## EAS profiles

- `production`: production Base44 app id, bundle id `com.onlythefinest.shop`, store distribution.
- `preview` and `standalone`: staging env, bundle id `com.onlythefinest.shop.standalone`.
- `development`: the only profile that should link the dev client. `expo-iap` needs a rebuilt dev client or store binary. Expo Go cannot purchase.
- No service-account JSON, Apple shared secret, or `.env` in the repo.

## Since the store binary (`9beeef0`, build 10)

The unreleased notes in `CHANGELOG.md` are the full list. Before a new binary:

- Confirm Juke links, offline checkout, the thank-you cart clear, Buy Now, and that `/auth` returns to the shop.
- Confirm Inner Circle subscribe stays disabled until store products exist, and restore does not unlock a tier.
- Confirm order history and tracking stay empty and do not call the network.
- Confirm Design Studio shows the retry state when the page fails.
- Confirm light theme, Reduce Motion, and a 44pt target on the cart quantity buttons.
- Read `docs/qa/coverage-2026-12-12.md`. Cart, checkout helpers, Juke, auth callbacks, and IAP entitlement rules are above 80% line coverage. The Base44 checkout call and the native purchase module are not executed in unit tests.
- `npx expo-doctor` was 21/21 on 12 Dec 2026 after the Play SDK 36 pin. iOS and Android `expo export` both finished the same day. The folders were not committed. Do not ship an export made with `--no-bytecode`.
- On Android, hardware back closes checkout, and stack screens clear the gesture bar. Play `targetSdkVersion` is 36. Camera, location, microphone, and storage stay blocked.
- Confirm `https://shoponlythefinest.com/products/{handle}` opens the product screen once Jamil publishes the updated association file. The spec for a server-side Juke filter is `docs/backend/get-shopify-products.md`. Do not deploy that function from this repo.

## Store submission

- Version and build numbers follow `docs/VERSIONING.md`. The next iOS build number is greater than 10.
- App Review notes are in `store/APP-REVIEW-NOTES.md`. Physical goods use web checkout. Membership is in-app purchase. Demo account stays a placeholder until Jamil fills it in.
- Play production and preview submit tracks are `internal`.
- Do not mark the GitHub pull request ready for review, and do not merge it, as part of a store submit.
