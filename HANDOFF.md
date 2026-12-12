# Launch handoff — Shop Only The Finest

Draft PR: https://github.com/onlythefinestjamil/shop-only-the-finest-app/pull/1
Branch: `fix/launch-2027` (keep this PR draft).

## Baseline build

The Shop OTF app on Jamil's phone is an uploaded EAS build. Every fix on `fix/launch-2027` applies on top of that build. `git merge-base --is-ancestor 9beeef0d62ee537e12ba0a9474a072c2fa04e48b HEAD` exits 0: that commit is an ancestor of this branch, so no rebase was required.

| Field | Value |
|---|---|
| EAS build id | `61603326-17d6-4099-af3c-f8d567a74443` |
| Profile | `production` |
| Version | 1.0.0 |
| Build number | 10 |
| Distribution | STORE |
| Created | 2026-11-02T11:23:04Z |
| Source commit | `9beeef0d62ee537e12ba0a9474a072c2fa04e48b` |
| Commit subject | feat: fully in-app shopping — WebView checkout (no Safari), in-app membership join, instant 125-product catalog snapshot; store opens instantly |

Also on record, and not the baseline: previous store build `2efc8820-c75c-4070-a2e4-9777529e7290` (build 8, commit `5a1d5d9`); internal standalone builds `ba8318dc-…` (build 8, commit `9beeef0`) and `08818b35-…` (build 7, commit `5a1d5d9`). No new EAS build or submit was made for this handoff.

## Owners

- **Jamil** — approvals. Apple, Play, EAS, signing, deploys, and the two product decisions below wait on him.
- **Shop Only The Finest Grok bot** — coordination and repository pull requests.
- **Hermes ('Only The Finest') on Jamil's Windows PC** — to be paired.
- **Forge** — Mac and EAS builds.

## Rules

- Staging first. The Base44 / store env `only-the-finest-app` is staging. Shopify at shoponlythefinest.com is production. The app still defaults to the production storefront app id (`EXPO_PUBLIC_BASE44_APP_ID`, public identifier) until a staging id is set for a given build.
- Draft PRs only. Do not merge. Do not mark ready for review.
- No secrets, tokens, or `.env` files in git. Apple submit identity stays in EAS, not in the repo.
- No EAS builds, submits, signing, deploys, or Shopify writes without Jamil.

## Done

Verified on this branch (typecheck, lint of `app` / `components` / `lib` / `plugins` / `scripts`, unit tests):

- Untracked Admin inventory is sellable. Tracked stock follows quantity and `inventory_policy`. Draft and archived Admin products are dropped. Compare-at price is kept. SKUs, inventory item ids, and raw quantities are not copied into the app model.
- Empty `selectedOptions` no longer match every variant. Checkout uses the selected variant or refuses. The seeded 125 products / 1,118 variants hydrate options (including values that contain ` / `) and each variant matches itself. Quick View opens the product.
- Sample catalog is labeled and cannot be purchased. While live inventory is down, the stock pill says `NOT FOR SALE`.
- Apple and Facebook buttons call those providers. Sign-in uses the https `/auth` callback, iOS associated domains, and Android App Links for that path. The access token is stored in the keychain (`expo-secure-store`); a legacy AsyncStorage token is moved once and deleted. The fragment token is preferred.
- Delete Account calls `entities.User.delete` and clears the session only after the server accepts it.
- Physical-goods checkout clears the cart only on a Shopify thank-you URL, and that flag resets for the next checkout.
- `expo-dev-client` stays off autolinking except the EAS development profile. Store config drops the Dev Launcher network string and `_expo._tcp`.
- Splash uses the `expo-splash-screen` plugin. The 1024 icon is opaque RGB. Privacy policy and terms are links (signed-out footer and signed-in profile). Android `versionCode` is 1. `eas.json` `standalone` sets `EAS_BUILD_PROFILE`, and internal profiles use the `.standalone` bundle id.
- Apple ID, Team ID, and ASC app id are out of `eas.json`.
- GitHub Actions workflow (`.github/workflows/ci.yml`) runs install, typecheck, lint, and test. Locally those four steps pass (17 tests).

## Blockers

- Preview EAS build from `39875e7` failed to queue: there are no ad-hoc iOS credentials. Jamil has to set those up interactively (`eas credentials`, or provisioning devices with `eas device:create`).

## Open

- Host `apple-app-site-association` and `assetlinks.json` for `www.shoponlythefinest.com` and `shoponlythefinest.com` (`/auth`), and enable Associated Domains on the App ID. Base44 still puts `access_token` in the query string; a fragment or one-time code is safer.
- Confirm Google, Apple, and Facebook are enabled on the Base44 app. The buttons use Base44's web OAuth. There is no native Sign in with Apple identity-token exchange.
- Confirm `entities.User.delete` succeeds for the signed-in user. Base44 documents user deletion as service-role, so the button can 403 until a self-delete function exists.
- Rotate the Apple submit identity that used to be in `eas.json` (it remains in git history): Apple ID `jukethemovement@icloud.com`, Team ID `W2SX6LJGC5`, ASC app id `6829373419`. Put replacements in EAS. Add the Play service-account key in EAS (submit track is `internal`).
- The offline sample still truncates 60 of 125 products. Those rows are not for sale. A full variant list has to come from the live storefront function.
- `npm audit` reports 13 issues (5 high, 8 moderate). They move only with a breaking upgrade (`query-string` via `expo-router`, `ws` via `@base44/sdk`, `minimatch` via Expo's fingerprint, `uuid` via `@expo/ngrok`).
- Hermes on Jamil's Windows PC is not paired yet.

## Decisions pending Jamil

Flags live in `lib/launchFlags.ts`. Both stay `undecided`. Neither side is built.

1. **Membership: in-app purchase or web checkout.** In-app purchase satisfies App Store 3.1.1 and adds store fees and store review; web checkout keeps the existing site billing and risks rejection for digital subscriptions.
2. **Shop OTF Admin catalog proxy (`https://otf-shopify-assistant.onrender.com`).** Shutting it down removes a public Admin API (SKUs, inventory ids, quantities, drafts, archived products); keeping it requires authentication, or the live catalog stays on the Base44 `getShopifyProducts` storefront function with a labeled sample fallback.

Inner Circle and Membership in the app open the in-app tier list. They do not start a purchase.

## Log

- Recorded the preview-build blocker: no ad-hoc iOS credentials, so the build from `39875e7` never queued. Jamil sets those up with `eas credentials` or `eas device:create`.
