# Go-live runbook

Ordered steps for the first store binary after `9beeef0` (version 1.0.0, iOS build 10). Every step that needs Jamil is marked **Jamil**. Do not run a step ahead of his explicit OK. This file does not merge, build, submit, publish, sign, or write to Shopify.

The draft pull request stays draft until **Jamil** says to merge it.

## 0. Before any store command

1. Read `HANDOFF.md`. The Launch readiness table is the status.
2. Confirm CI on `fix/launch-2027` is green.
3. **Jamil:** say the words that this runbook may start. Until then, stop here.

## 1. Merge

4. **Jamil:** approve merging the draft pull request into `master`.
5. Merge only that pull request. Do not mark it ready for review as a substitute for his approval.
6. The merge commit is the source for the production build. Do not add commits on the build machine that are not on that merge.

## 2. Production EAS build

7. **Jamil:** approve one production build. No one else starts it.
8. Profile: `production` in `eas.json`. `EXPO_PUBLIC_APP_ENV` is `production`. Bundle id is `com.onlythefinest.shop`.
9. iOS image, already set on the production, preview, and standalone profiles: `macos-tahoe-26.6-xcode-27.1`. Do not switch the image. The store binary from `9beeef0` has no scene manifest, so this image is required.
10. `cli.appVersionSource` is `remote` and production has `autoIncrement`. **Jamil / Forge:** confirm the next iOS build number is greater than 10, and the next Android `versionCode` is greater than any code already on Play. `app.json` still says `1` for both. Do not submit those `1`s. See `docs/VERSIONING.md`.
11. **Jamil:** `eas build --profile production` for iOS and Android, from the merge commit, on that image. This runbook does not run that command.
12. Install the binaries on a phone before submit. Smoke the list in section 8 on those binaries, not on Expo Go.

## 3. Site files

Do this before social sign-in can return to the app. Files are in `docs/site-files/`. Do not deploy them from this repo.

13. **Jamil:** publish `apple-app-site-association` (no `.json` extension) at both `https://shoponlythefinest.com/.well-known/apple-app-site-association` and `https://www.shoponlythefinest.com/.well-known/apple-app-site-association`. Content-Type `application/json`. The www URL must be HTTP 200. Apple does not follow the current 301.
14. **Jamil:** enable Associated Domains for App ID `W2SX6LJGC5` / `com.onlythefinest.shop`. The app id in the file is `W2SX6LJGC5.com.onlythefinest.shop`. Paths include `/auth`, `/product/*`, `/products/*`, `/collections/*`, and `/cart`.
15. **Jamil:** replace `REPLACE_WITH_APP_SIGNING_SHA256` in `assetlinks.json` with the Play app-signing SHA-256, then publish that file on both hosts at `/.well-known/assetlinks.json`. Do not commit the real fingerprint.
16. **Jamil:** host `auth.html` by itself at `https://shoponlythefinest.com/auth` and `https://www.shoponlythefinest.com/auth`. Do not wrap it in the storefront template.

## 4. OAuth redirect URIs

17. **Jamil:** on the Google Cloud OAuth client that starts `52310832602-6eg7`, add `https://app.base44.com/api/apps/auth/callback`. If a sign-in error page shows a different `redirect_uri`, add that exact value too.
18. **Jamil:** confirm Google, Apple, and Facebook are enabled on Base44 app `69ddebfc0f7c323042ac3a0c`. The buttons already call those providers. There is no native Sign in with Apple token exchange in this app.

## 5. In-app purchase products

19. **Jamil:** create these auto-renewable subscriptions in App Store Connect and the matching subscriptions in Play Console:
    - `com.onlythefinest.shop.membership.inner_circle`
    - `com.onlythefinest.shop.membership.member`
    - `com.onlythefinest.shop.membership.certified`
    - `com.onlythefinest.shop.membership.legacy`
    - `com.onlythefinest.shop.membership.vault`
20. **Jamil:** accept the Paid Applications Agreement and finish the Play payments profile.
21. **Jamil:** keep the App Store Server API key and the Play service-account JSON on the server that will run `confirmMembershipReceipt` (`docs/backend/membership-iap.md`). Do not put them in the app. Until that function exists, a store receipt does not unlock a tier. Subscribe stays disabled until the store returns a product.

## 6. Base44 staging and production

22. Production builds use app id `69ddebfc0f7c323042ac3a0c`. Do not point a production build at staging.
23. **Jamil:** supply `EXPO_PUBLIC_STAGING_BASE44_APP_ID` before any preview or standalone build should call Base44. The placeholder `REPLACE_WITH_STAGING_BASE44_APP_ID` does not construct a client. Preview and standalone use bundle id `com.onlythefinest.shop.standalone`.
24. **Jamil:** when he wants the server catalog to drop Juke merch, apply `docs/backend/juke-filter.md` to `getShopifyProducts` and `getShopifyProductByHandle` on app `69ddebfc0f7c323042ac3a0c`. The app already filters. Do not change Base44 from this repo.
25. **Jamil:** supply the Customer Account shop id and client id before order history can load. Placeholders stay empty and the app does not call the network. See `docs/backend/orders.md`.

## 7. Submit

26. **Jamil:** fill the App Review demo account. `store/APP-REVIEW-NOTES.md` still says `REPLACE_WITH_DEMO_ACCOUNT`. Put the password in App Store Connect, not in git.
27. **Jamil:** `eas submit --profile production` for iOS to App Store Connect, and for Android on the `internal` track. The Play service-account key stays in EAS, not in the repo. This runbook does not run submit.
28. **Jamil:** rotate the Apple submit identity that used to be in `eas.json` (it remains in git history) and store the replacement in EAS. The old values were Apple ID `jukethemovement@icloud.com`, Team ID `W2SX6LJGC5`, ASC app id `6829373419`.

## 8. Post-launch smoke test

Run this on the production binaries after submit, and once on a phone before submit if a binary is already installed.

29. **Jamil or Forge:** first launch shows the welcome screen, then the shop. Reduce Motion and light theme still switch.
30. Open a product that has a photo, and one that does not. The missing photo does not crash. A Juke link says the piece is not sold here.
31. Add to cart, change quantity, and start checkout. The sheet stays in the app. Android hardware back closes the sheet. The cart clears only on the Shopify thank-you page.
32. Sign in with email and password. Google, Apple, and Facebook return to the app only after steps 13–18.
33. Profile → Privacy and terms → Delete account. **Jamil:** confirm the server accepts the deletion for a signed-in user. A 403 leaves the session on the device.
34. Inner Circle shows Subscribe disabled until step 19 is done. Restore does not unlock a tier.
35. Order history stays empty and does not spin on a network error.
36. Push permission is not requested.

## Still off until a later approval

- Push stays off. APNs and FCM keys stay out of the repo.
- Ad-hoc iOS credentials are only for a preview build. They are not required for the production store build, and they are still **Jamil** if a preview is wanted (`eas credentials` or `eas device:create`).
