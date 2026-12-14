# Launch handoff — Shop Only The Finest

Draft PR: https://github.com/onlythefinestjamil/shop-only-the-finest-app/pull/1
Branch: `fix/launch-2027` (keep this PR draft).

## Standalone app

The website at shoponlythefinest.com stays a Base44 headless Shopify front end. This branch does not change that site or its Base44 functions. The app reads Shopify directly through the Only The Finest Headless channel (id `177611145366`) on `jukethemovement.myshopify.com`. Juke and Athos Peaks are filtered in the app after that.

EAS env var name, value set by Jamil, never committed: `EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN`.

## Resumed Dec 13 2:37 PM ET

Jamil asked for the remaining launch work. The pause at 1:50 PM ET is over. Still do not merge, build, submit, publish, or write to Shopify until he says so for each go-live step in `docs/release/GO-LIVE.md`.

The 1:50 PM pause note is closed. iOS and Android `expo export` both finished on 13 Dec 2026. The ordered steps from here are `docs/release/GO-LIVE.md`.

## Launch readiness

| Item | State |
|---|---|
| Catalog, cart, checkout handoff, Juke and Athos filters, favorites | Done in the app via the Storefront API when `EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN` is set. Otherwise the sample catalog shows and checkout uses the permalink. |
| Live catalog edits | The app shows what the Only The Finest Headless channel publishes, then drops Juke and Athos. A new collection name gets a chip. No Shopify write. |
| Auth and account deletion | Guest checkout. `SOCIAL_SIGN_IN` is `off`, so the app does not open `/auth`. Deletion of a website account is the mail request on Profile → Settings. The app does not call Base44 `User.delete`. |
| Membership | Shared Stripe subscription with the website. US link-out. Store billing code remains and is off. |
| Order history | Guest checkout does not keep an in-app order list. Carrier tracking stays off. |
| Push | Off. No keys in the repo. |
| Android Play SDK 36, back button, edge-to-edge insets | Done in the app. |
| `lib/` unit coverage | 96.43% lines, 85.80% branches on the loaded files before this branch. 75 tests pass on `fix/standalone`. |
| expo-doctor and iOS/Android export | Done. Doctor 21/21. Both `expo export` bundles finished on 13 Dec 2026. Folders were not committed. |
| Go-live runbook | Done as a document. `docs/release/GO-LIVE.md`. Every store step still needs Jamil. |
| New EAS binary, scene manifest, ad-hoc credentials | Blocked on Jamil. The Xcode 27 image is pinned in `eas.json`. No build was started. |
| Google redirect URI, AASA, Play SHA-256, Apple identity | Blocked on Jamil. Steps are in the runbook. |
| Server-side Juke filter | Spec only, in `docs/backend/juke-filter.md`. Base44 was not changed. |

## Jamil-only blockers

Nobody else can clear these. Do not start an EAS build, submit, or publish from this branch.

- The store binary from commit `9beeef0` has no `UIApplicationSceneManifest`. Jamil has to approve a new EAS build on the Xcode 27 image `macos-tahoe-26.6-xcode-27.1` before that binary can be replaced. This branch only opts in with `ios.enableSceneSupport`. It does not start the build.
- Ad-hoc iOS credentials so a preview build can queue (`eas credentials` or `eas device:create`). The preview from `39875e7` never queued.
- Google OAuth is not required for this guest launch. `SOCIAL_SIGN_IN` stays `off`. Do not set `EXPO_PUBLIC_SOCIAL_SIGN_IN` for the store binary.
- Publish `docs/site-files/` on the apex and on `www` with no redirect only if universal links are wanted later. Add the Play signing SHA-256. The guest launch does not need `/auth`.
- Create the five Inner Circle subscription products, accept the Paid Applications Agreement, and keep the App Store Server API key and Play service account off the app.
- Account deletion in the app is the support email. Support has to act on those requests. The app does not call Base44 `User.delete`.
- Rotate the Apple submit identity that used to be in `eas.json` and store the replacement in EAS. Add the Play service-account key in EAS (track `internal`).
- Supply `EXPO_PUBLIC_STAGING_BASE44_APP_ID`, the Customer Account shop id, and the Customer Account client id. The placeholders must not be invented here.
- APNs and FCM keys, only if push is turned on later. The flag stays `off`. No keys are committed.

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

- Staging first. The Base44 / store env `only-the-finest-app` is staging. Shopify at shoponlythefinest.com is production. Production builds stay on the production app id. Preview and standalone set `EXPO_PUBLIC_APP_ENV=staging` and require `EXPO_PUBLIC_STAGING_BASE44_APP_ID` (placeholder `REPLACE_WITH_STAGING_BASE44_APP_ID` until Jamil supplies the real id).
- Draft PRs only. Do not merge. Do not mark ready for review.
- No secrets, tokens, or `.env` files in git. Apple submit identity stays in EAS, not in the repo.
- No EAS builds, submits, signing, deploys, or Shopify writes without Jamil.

## Done

Verified on this branch (typecheck, lint of `app` / `components` / `lib` / `plugins` / `scripts`, unit tests):

- Untracked Admin inventory is sellable. Tracked stock follows quantity and `inventory_policy`. Draft and archived Admin products are dropped. Compare-at price is kept. SKUs, inventory item ids, and raw quantities are not copied into the app model.
- Empty `selectedOptions` no longer match every variant. Checkout uses the selected variant or refuses. The seeded catalog hydrates options (including values that contain ` / `) and each variant matches itself. Quick View opens the product. The public storefront filled the 12-variant cap: 116 products and 2,498 variants remain.
- Sample catalog is labeled and cannot be purchased. While live inventory is down, the stock pill says `NOT FOR SALE`.
- Apple and Facebook buttons call those providers. Sign-in uses the https `/auth` callback, iOS associated domains, and Android App Links for that path. The access token is stored in the keychain (`expo-secure-store`); a legacy AsyncStorage token is moved once and deleted. The fragment token is preferred.
- Delete Account calls `entities.User.delete` and clears the session only after the server accepts it.
- Physical-goods checkout clears the cart only on a Shopify thank-you URL, and that flag resets for the next checkout.
- `expo-dev-client` stays off autolinking except the EAS development profile. Store config drops the Dev Launcher network string and `_expo._tcp`.
- Splash uses the `expo-splash-screen` plugin. The 1024 icon is opaque RGB. Privacy policy and terms are links (signed-out footer and signed-in profile). Android `versionCode` is 1. `eas.json` `standalone` sets `EAS_BUILD_PROFILE`, and internal profiles use the `.standalone` bundle id.
- Apple ID, Team ID, and ASC app id are out of `eas.json`.
- GitHub Actions workflow (`.github/workflows/ci.yml`) runs install, typecheck, lint, and test. Locally those steps pass (72 tests).

## Coverage

Measured 12 Dec 2026 with `node --import tsx --test --experimental-test-coverage --test-coverage-include='lib/**/*.ts' tests/*.test.ts`, then 72 tests after the catalog-tolerance pass. Only `lib/` files the tests load are counted. Line and branch percentages below are from the 71-test run; the later tests cover new collection chips, renamed favorites, and blank photos.

| Area | File | Line | Branch |
|---|---|---|---|
| Cart | `lib/cartMath.ts` | 100.00 | 95.16 |
| Checkout gate | `lib/checkoutGate.ts` | 100.00 | 96.55 |
| Thank-you detection | `lib/checkoutComplete.ts` | 100.00 | 100.00 |
| Discount and shipping | `lib/discount.ts` | 100.00 | 93.33 |
| Checkout and auth parsers | `lib/externalParse.ts` | 98.59 | 97.50 |
| Auth callback token | `lib/authToken.ts` | 100.00 | 96.15 |
| Juke filter | `lib/jukeCatalog.ts` | 98.63 | 89.19 |
| IAP entitlements | `lib/membershipCatalog.ts` | 95.31 | 95.83 |
| Deep links | `lib/deepLinks.ts` | 98.75 | 92.00 |
| Catalog mapper | `lib/shopify.ts` | 88.48 | 58.00 |
| All loaded `lib/` files | | 96.43 | 85.80 |

`fetchProducts` and a checkout that has variant ids call Base44, so those calls are not executed. `lib/membershipIap.ts` is not in the table because loading it starts the native store module. The same numbers are in `docs/qa/coverage-2026-12-12.md`.

## Blockers

- Preview EAS build from `39875e7` failed to queue: there are no ad-hoc iOS credentials. Jamil has to set those up interactively (`eas credentials`, or provisioning devices with `eas device:create`).
- Google sign-in returns `400 redirect_uri_mismatch` on the app and on shoponlythefinest.com. The Dec 12 scan confirmed Base44 app `69ddebfc0f7c323042ac3a0c` uses the custom Google client that starts `52310832602-6eg7` (the same client as Juke). In Google Cloud Console, on that OAuth client, add this authorized redirect URI: `https://app.base44.com/api/apps/auth/callback`. If the error page shows a different `redirect_uri`, add that exact value too. This is not an app-code change.
- The site file `https://shoponlythefinest.com/.well-known/apple-app-site-association` is `{"applinks":{"apps":[],"details":[]}}`. `www` answers that path with a 301, which Apple does not follow. Publish the files in `docs/site-files/` on both hosts with no redirect. Android `assetlinks.json` still needs the Play signing SHA-256 (`REPLACE_WITH_APP_SIGNING_SHA256`). Until then, social sign-in cannot return to the app. Email and password still work, and the app says so when the browser session does not come back.
- Xcode 27 / the iOS 27 SDK requires the UIScene life cycle. This branch is on Expo `57.0.34` (latest SDK 57 patch that ships `ExpoAppSceneDelegate`) and opts in with `expo-build-properties` `ios.enableSceneSupport`. Prebuild writes `UIApplicationSceneManifest` with `UISceneDelegateClassName` = `EXExpoAppSceneDelegate`, and `AppDelegate` conforms to `ExpoReactNativeFactoryProvider` without creating the window. The generated `ios/` folder is not committed. Deep links and the https `/auth` callback stay on the Expo template overrides (`application(_:open:options:)` and `application(_:continue:restorationHandler:)`); the scene delegate forwards those events, and this repo has no custom AppDelegate plugin. The store binary from commit `9beeef0` still lacks the manifest. `expo-web-browser` 57.0.3 presented `ASWebAuthenticationSession` and Safari from `UIApplication.keyWindow`, which is nil under scenes, so social sign-in could fail to present. `patches/expo-web-browser+57.0.3.patch` is the Juke patch: both call sites use `SceneGeometry.keyWindow()` from `expo-modules-core`. `postinstall` runs `patch-package` before the decode-uri link. The EAS image must use Xcode 27 to confirm the app launches and that Google, Apple, and Facebook sign-in present. No EAS build was started here.

## Open

- Associated Domains on the App ID still have to be enabled, and the files in `docs/site-files/` have to be published. Base44 still puts `access_token` in the query string; a fragment or one-time code is safer.
- Confirm Google, Apple, and Facebook are enabled on the Base44 app. The buttons use Base44's web OAuth. There is no native Sign in with Apple identity-token exchange.
- Confirm `entities.User.delete` succeeds for the signed-in user. Base44 documents user deletion as service-role, so the button can 403 until a self-delete function exists.
- Rotate the Apple submit identity that used to be in `eas.json` (it remains in git history): Apple ID `jukethemovement@icloud.com`, Team ID `W2SX6LJGC5`, ASC app id `6829373419`. Put replacements in EAS. Add the Play service-account key in EAS (submit track is `internal`).
- The offline sample is complete for every product still on the public storefront. Purchase stays off while that sample is showing, so a snapshot is not sold as current stock.
- `npm audit` on Dec 12, before and after this pass: 0 high, 0 critical, 8 moderate. `npm audit fix` without `--force` changes nothing. Do not use `--force` (it installs `expo-router` 58 and suggests `expo` 52). What remains:
  - `minimatch` 10.2.6 via `@expo/fingerprint` (moderate). The patched line is minimatch 11.0.13, and fingerprint depends on `^10.2.6` (10.2.6 is the last 10.x and is still inside the advisory). The audit's fix downgrades Expo to 52. Build-time only.
  - `css-what` 6.2.2 / `css-select` / `react-native-svg` 15.15.4 (moderate). Patched `css-what` is 8.1.0; `css-select` 5 wants `^6.1.0`. The audit's fix downgrades `react-native-svg` to 10, which leaves SDK 57.
  - `uuid` 3.4.0 under `@expo/ngrok` (moderate). No fix. `@expo/ngrok` wants `uuid@^3.3.2`; the patched uuid is 11.1.1. Dev tunnel only, not store builds.
  - GitHub highs that `npm audit` does not list yet (published Dec 9): `ws` below 8.23.2 and below 7.5.15 (`GHSA-rx28-c24h-x234`, `GHSA-w7p6-25gg-jppr`). Overrides now pin Expo's nested copy to 8.23.2 and the hoisted Metro / React Native copy to 7.5.15. `engine.io-client` stays 6.6.9 with `ws` 8.23.2. `tar` is not installed. `postcss` 8.5.34 and `zod` 4.6.7 are not in the audit. `query-string` / `decode-uri-component` stay covered by the CommonJS 0.5.1 override.
- Hermes on Jamil's Windows PC is not paired yet.

## Accessibility checklist

- Shop search, collection chips, sort chips, featured cards, product cards, cart quantity, remove, and undo expose labels.
- Profile social buttons are labeled Sign in with Google, Apple, and Facebook, and each calls that provider.
- Legal, orders, favorites, lookbook shots, and the zoom viewer have back or close labels.
- Body text uses `#b5b5b5` on `#0a0a0a` so muted copy stays above the small-text contrast line. Gold `#F3D068` stays the accent.
- Dynamic type is left on. Large titles set `maxFontSizeMultiplier` at 1.6 where a line would collide with the header.
- Focus order follows the visual order: header, search, filters, carousel, products, then discover.
- Still to verify on a device with VoiceOver: the FlashList grid, the zoom viewer pinch target, and the checkout WebView.

## Juke merch

Juke The Movement pieces stay in the Juke app. This app drops all 24. Vendor is `Jukethemovement` on only 10 of them, and tags are empty, so the rule in `lib/jukeCatalog.ts` (re-exported from `lib/config.ts`) matches Shopify id, handle, and title, and also any later row whose vendor, type, title, handle, or tags contain `juke`. A collection named Juke is not enough: the OTF polo and Petty Profits stay. A Juke product link shows “Not available here”. Saved Juke cart lines are removed, with a notice. Favorites for those ids are dropped.

Matched titles:

1. Juke Hoodie Men's Bomber Jacket
2. Black Logo Hoodie Men's Hoodie
3. Juke Hoodie Men's Hoodie
4. Juke Hoodie Women's Hoodie
5. Juke Hoodie Women's Cropped Hoodie
6. Juke Hoodie Men's Tee
7. Juke Hoodie Women's Tee
8. Juke Hoodie Women's Track Pants
9. Juke Hoodie Women's Mini Skirt
10. Juke Hoodie Women's Triangle String Bikini
11. Juke Logo hoodie Men's Hoodie
12. Juke Logo hoodie Women's Hoodie
13. juke hoodie red Men's Hoodie
14. Juke MC Purp Hoodie Men's Hoodie
15. Only The Finest Graffiti Juke
16. Graffiti Juke Hoodie Women's Hoodie
17. Graffiti Juke Hoodie Men's Joggers
18. Juke Hoodie Men's Joggers
19. Black Graffiti Tee Men's Premium Heavyweight Tee
20. Black Graffiti Tee Men's Premium Heavyweight Sleeveless Hoodie
21. Black Graffiti Tee Men's Swim Trunk
22. Graffiti Juke Blue Men's Tee
23. Juke Graffiti Men's Swim Trunk
24. Graffiti Black Jogger Shorts

## Security

- Checkout and Design Studio WebViews load only https allowlisted hosts. A top-frame navigation to any other site opens in the system browser. `javascript:` URLs, credentialed URLs, and URLs that carry `access_token` are blocked. No script is injected. `sharedCookiesEnabled` is off, so checkout cookies stay inside the WebView.
- The access token is only in SecureStore (`otf.base44.access_token`). Cart, favorites, theme, welcome, and recently viewed stay in AsyncStorage because they are not credentials. Passwords use `secureTextEntry` and are not written to storage or logs. Auth callbacks must be https on `shoponlythefinest.com` or `www`, path `/auth`, with a token of 20–4096 URL-safe characters. Checkout URLs must pass the same host allowlist. Crash and auth error text redact `access_token` and `Bearer` values. The lookbook viewer only loads https Shopify or store images. Product and collection route keys are handles or numeric ids. “View on site” opens only an https storefront URL. A source test rejects `console` lines that mention a token or password, and AsyncStorage writes of those values.
- Signing out does not put the Base44 token into the checkout WebView. The sheet stays up so a payment in progress is not dropped.

## Decisions pending Jamil

Flags live in `lib/launchFlags.ts`.

1. **Membership is the website's Stripe subscription** (`MEMBERSHIP_CHECKOUT = 'stripe'`). Expo web calls `createStripeCheckout` and `membershipAccount`. A US storefront opens that Checkout in the browser. `MEMBERSHIP_IAP` stays `off` so the app does not sell a second store subscription. The proposal for a return URL the app can open is `docs/backend/membership-stripe.md`. The old receipt spec remains `docs/backend/membership-iap.md` and is not the live path.
2. **Shop OTF Admin catalog proxy (`https://otf-shopify-assistant.onrender.com`) is `leave-as-is`.** Jamil chose to leave that service as it is. The app still does not call it, and this branch does not authenticate it or shut it down. Risk: it remains a public Admin catalog (SKUs, inventory item ids, quantities, drafts, and archived products) for anyone who can reach that URL, until someone later locks it or removes it.

### Jamil's membership to-dos

- Create these auto-renewable subscriptions in App Store Connect and the matching subscriptions in Play Console, using the ids in `lib/config.ts` (`com.onlythefinest.shop.membership.inner_circle`, `.member`, `.certified`, `.legacy`, `.vault`).
- Accept the Paid Applications Agreement in App Store Connect, and finish the Play Console payments profile.
- Keep the App Store Server API key and the Play service-account JSON on the server that will run `confirmMembershipReceipt`. Do not put them in the app.
- The next dev-client or store binary has to be rebuilt before purchase buttons can reach the store. This branch does not start that build.

## Log

- Combine pass (Dec 13): the Expo app and a reference copy of the website's Base44 backend live in this repo. Membership follows the website's Stripe functions. Store billing stays off. The reference folder is not deployed. The live site is still `only-the-finest-app`.
- Cross-repo pass (Dec 12): auth session under UIScene. Installed `expo-web-browser` 57.0.3 still reads `UIApplication.shared.keyWindow` in `WebAuthSession.swift` (`openAuthSessionAsync`) and `WebBrowserSession.swift` (Safari). `patches/expo-web-browser+57.0.3.patch` matches Juke commit `0ca3981` and presents from `SceneGeometry.keyWindow()`. `npm ci` applied `expo-web-browser@57.0.3` cleanly. After that: typecheck passed, lint passed with 0 warnings, `npm test` passed 55/55, `npx expo install --check` was up to date, `npx expo-doctor` was 21/21, and `npx expo export --platform ios` bundled 1626 modules. `npm audit` stayed 0 high, 0 critical, 8 moderate. The Swift change was not compiled here. The EAS image must use Xcode 27 to confirm the sheet presents.
- Cross-repo pass (Dec 12): Xcode 27. Expo moved from `57.0.31` to `57.0.34`, with `expo-constants` `57.0.25`, `expo-linking` `57.0.14`, and `expo-router` `57.0.32` aligned by `npx expo install --fix`. `ios.enableSceneSupport` is on. `npx expo prebuild --platform ios --no-install --clean` produced `Info.plist` `UIApplicationSceneManifest` → `EXExpoAppSceneDelegate` and a scene-compatible `AppDelegate`. The generated `ios/` directory was deleted. The EAS image must use Xcode 27 to confirm launch. No EAS build was started.
- Cross-repo pass (Dec 12): keyboard. Sign-in, register, verification, and password reset on Profile, the cart discount field, and shop search sit in a `KeyboardAvoidingView` (`padding` on iOS) with a scroll view (`keyboardShouldPersistTaps="handled"`), tap-outside dismiss, and return-key focus or submit. Email, password, and the code use the matching `textContentType` / `autoComplete` / `keyboardType` from `lib/textEntry.ts`. The catch-all “No account found? Try Register” is not in this branch; failures use `authErrorMessage`. Shop search stays on `FlashList` (a scroll view) so the grid is unchanged.
- Cross-repo pass (Dec 12): dependencies. `npm audit` was 0 high, 0 critical, 8 moderate before and after. Safe `npm audit fix` did not apply. Overrides pin `ws` 8.23.2 (Expo CLI) and `ws` 7.5.15 (Metro and React Native) for the Dec 9 highs that the npm advisory database has not listed yet. The 8 moderates need a major upgrade or have no fix; they are listed under Open.
- Cross-repo pass (Dec 12) verification: `npm run typecheck` passed, `npm run lint` passed with 0 warnings, `npm test` passed 53/53, `npx expo install --check` reported dependencies up to date, `npx expo-doctor` passed 21/21, and `npx expo export --platform ios` bundled 1626 modules. No iOS simulator was available here, so the keyboard was not exercised on an iPhone 17. The EAS image must use Xcode 27 to confirm launch. No EAS build was started.
- Recorded the preview-build blocker: no ad-hoc iOS credentials, so the build from `39875e7` never queued. Jamil sets those up with `eas credentials` or `eas device:create`.
- Completed the offline seed from the public storefront product JSON (read only). 51 products that were capped at 12 variants now include their full variant lists (116 products, 2,498 variants). Nine handles are not published (`streetwear-unisex-heavyweight-drop-shoulder-100-cotton-tee-1`, `streetwear-unisex-100-cotton-loose-basic-tee-11`, `streetwear-unisex-100-cotton-loose-basic-tee-13`, `streetwear-unisex-100-cotton-loose-basic-tee-15`, `king-of-the-jungle-otf-x-dda`, `king-of-the-jungle-otf-x-dda-la-union-wave`, `streetwear-unisex-heavyweight-earth-tone-loose-fit-fog-100-cotton-shorts-4`, `streetwear-unisex-100-cotton-loose-basic-tee-4`, `streetwear-unisex-100-cotton-loose-basic-tee-5`) and were removed instead of inventing variants. SKUs were not copied.
- `npm audit fix` (no `--force`) moved `ws` to 8.23.2 and `engine.io-client` to 6.6.9. 11 advisories remain and need a major upgrade; those were left in place.
- Preview and standalone EAS profiles now set `EXPO_PUBLIC_APP_ENV=staging` with the placeholder `REPLACE_WITH_STAGING_BASE44_APP_ID`. Production stays on the production app id. A staging build does not call Base44 until that placeholder is replaced. Play submit for production and preview uses the internal track, and no service-account key is in the repo.
- Privacy Policy and Terms open from Profile while signed out, and from the in-app Legal screen. Account deletion is on that screen after sign-in. Store listing drafts are in `store/`. The privacy manifest stays in `app.json` `ios.privacyManifests` and is written to PrivacyInfo.xcprivacy at prebuild. The app does not request camera, location, photo, microphone, or tracking permission.
- Shop, product, and lookbook: pull to refresh, catalog error copy, cached images, haptics on add to cart, stronger muted-text contrast, and button labels. About, FAQ, and contact are in-app. Design Studio, favorites, order tracking, affiliate, and the full lookbook gallery still open the website. Membership purchase stays off.
- Catalog and checkout calls retry with backoff. A root error boundary and `reportCrash` are in place. `EXPO_PUBLIC_CRASH_REPORTING_DSN` is optional and unset. Cart math, social login URLs, retries, and adaptive icons have tests. GitHub Actions uses `actions/checkout@v5` and `actions/setup-node@v5`. README matches the five-tab app.
- Batch 2: collection filters and hero carousel are driven by `SHOP_COLLECTIONS` in `lib/config.ts`. FlashList grids the shop. Favorites are local. Lookbook is an in-app gallery with a zoom viewer. Design Studio is an in-app WebView. Deep links cover `/product/{handle}`, `/collections/{handle}`, and `/cart`, with a share button. Cart removal can be undone, and checkout checks stock. Push stays off (`docs/drop-alerts.md`). Analytics events no-op. Maestro flows are in `.maestro/` and are not in CI. Audit upgrade order is `docs/SDK-UPGRADE.md`.
- Simulator scan of store build `61603326` (commit `9beeef0`): Apple and Facebook buttons on this branch call those providers, not Google. Empty sign-in fields already show an error; the form now avoids the keyboard. Order history no longer calls the missing `Orders` entity (live probe was 404), so it no longer pretends the list is empty. Social return fails with a plain explanation while `docs/site-files/` is unpublished. Google `redirect_uri_mismatch` is documented for Jamil's Cloud Console.
- Security review of `39875e7`: `engine.io-client` 6.6.9 and `ws` 8.23.2 were already patched. `overrides` pins a CommonJS build of `decode-uri-component` 0.5.1 so the `query-string` / `expo-router` highs clear without leaving SDK 57. `npm audit` is 8 moderate and 0 high. `docs/site-files/auth.html` is the script-light `/auth` page Jamil hosts so the storefront bundle does not read the token. Share text includes the product link. The hero carousel shows the product photo. Line totals use cent math.
- Catalog, checkout, and auth callbacks are parsed with zod. A bad payload throws `ExternalResponseError` and the UI keeps the saved catalog or the cart permalink. CI prints a coverage report with no minimum. `expo-doctor` is 21/21. Unused `expo-blur` is removed.
- First launch shows a welcome screen. Drop alerts stay behind the push flag. Empty search points at the Hero collection. Light and dark themes share `lib/designTokens.ts`. Offline checkout and sign-in are not queued. App Review notes are in `store/APP-REVIEW-NOTES.md`. The Orders schema and `getOrderTracking` spec are in `docs/backend/orders.md`. English copy lives in `lib/copy.ts`.
- Product pages include the size guide from config, related products, and recently viewed handles. Out-of-stock options are disabled. The cart sends a discount code on the Shopify `/discount` permalink and shows the free-shipping line from `FREE_SHIPPING_THRESHOLD`. The Base44 `createCheckout` function is also sent `discountCode`, and it is not confirmed to read that field. Ambassador explains the program in the app and leaves the application form on the website. `CHANGELOG.md`, `docs/VERSIONING.md`, and `docs/RELEASE-CHECKLIST.md` are docs only. Cart lines cap at 10, and a non-positive price cannot be bought. `jest-expo` 57.0.6 was installed and `expo-doctor` stayed 21/21, then removed: `npm audit` went from 8 moderate to 29 moderate even with dev dependencies omitted, because the Jest tree is not isolated. Screen tests stay on the node runner.
- `docs/backend/juke-filter.md` specs `getShopifyProducts` and `getShopifyProductByHandle` on Base44 app `69ddebfc0f7c323042ac3a0c`. Both should drop the 24 Juke products. Neither function was changed. Tab screens add the bottom inset to their scroll padding. `npx expo-doctor` was 21/21 again.
- Android Play target SDK is 36. Camera, location, microphone, and storage permissions are blocked. Hardware back closes checkout. Stack screens pad the bottom inset because Android 16 is edge-to-edge and `edgeToEdgeEnabled` is not set. Every in-app route resolves in `lib/deepLinks.ts`, including Shopify `/products/{handle}`. `docs/backend/get-shopify-products.md` specs a server-side Juke filter. The Base44 function was not changed. Loaded `lib/` line coverage is 96.43%. `shopify.ts` is 88.48% lines. `npx expo-doctor` was 21/21.
- Second screen pass: shop status and sort labels, collection unknown state, Design Studio HTTP retry, Profile tier no longer shows a Base44 role, and lookbook titles keep apostrophes. Shopper copy no longer names Orders, getOrderTracking, or a Favorite entity. `lib/` line coverage on the loaded files is 92.61% (`docs/qa/coverage-2026-12-12.md`). Cart, checkout helpers, Juke, auth callbacks, and IAP entitlement rules are above 80% lines. `npx expo-doctor` was 21/21. iOS and Android `expo export` both finished and were not committed. Changelog and the release checklist now cover the work since `9beeef0`.
- Checkout blocks a line with no sellable price, and a second tap cannot start another checkout. The free-shipping line stays muted until the threshold is met. A broken percent-encoding in a product URL no longer throws in the Juke filter. `/auth` is a return screen that does not read the callback. Membership purchase ignores a non-membership product id and refuses a second purchase while one is in flight. Tab fades follow Reduce Motion. Notes are in `docs/qa/sweep-2026-12-12.md` and `docs/accessibility.md`.
- The checkout sheet is a screen-reader modal. Customer Account order rows render only after the placeholder shop id and client id are replaced and a customer token is present; the screen still does not fetch. Drop-alert permission, if the flag is turned on later, keeps the Expo token in memory and does not post it. The flow notes are in `docs/qa/sweep-2026-12-12.md`. Screen reader order and reduce motion are in `docs/accessibility.md`. The `expo-notifications` plugin is registered and the flag stays off. Unused catalog URL, unused type and spacing ramps, and unused glass and glow theme fields are removed. `expo-build-properties`, `react-native-svg`, and `react-native-worklets` stay.
- Checkout blocks are one function: offline, stock, a bad discount code, or a missing variant. Order history uses the Customer Account API shape with placeholder ids and does not call the network. Drop alerts stay off and never post a token. Hit targets under 44pt grow with hit slop. Reduce motion skips scaling, haptics, and stack fades. `npm audit` stays 8 moderate; there is no compatible fix, and `--force` was not used. Jamil-only blockers are listed at the top, including a new EAS build on `macos-tahoe-26.6-xcode-27.1` because `9beeef0` has no scene manifest. No build was started.
- Light-mode success, warning, and error colors are dark enough to read on the paper background. Product titles wrap to two lines. The crash boundary and a no-op adapter run with no SDK key (`docs/ERROR-REPORTING.md`). The iOS Metro export is 3,616,761 bytes of minified JavaScript and 4,785,682 bytes of Hermes bytecode. A bad discount code was already refused before checkout.
- Shop, collections, and favorites virtualize with FlashList. Product cards take a stable open handler. The first 12 catalog photos are prefetched. `docs/performance.md` records the 510,976-byte seed and that a Metro bundle was not exported. Store subtitle, keywords, screenshot sizes, and an age-rating draft are in `docs/store/LISTING.md`. Analytics events, including `purchase` on the thank-you page, are in `docs/ANALYTICS.md` and still no-op. A bad discount code is refused before checkout. Search submits a length, not the query text.
- Lookbook, favorites, and collections show loading and empty states. Design Studio shows a retry when the page fails. About, contact, FAQ, and those empty states read `lib/copy.ts`. Collection grids use FlashList. Lookbook thumbnails request a smaller CDN width. Privacy labels and Play Data safety answers are in `store/`. The storage and auth write-up is `docs/SECURITY-AUDIT.md`.
- Ambassador perks and FAQ are native. The apply form and affiliate dashboard stay on the website. Discover tiles, membership back, and social buttons expose labels. Store listing drafts now say Inner Circle is in-app purchase and Juke merch is absent. Screen coverage stays on the node runner (`tests/ambassadorContent.test.ts`, `tests/securitySource.test.ts`). A second try, Jest plus React Native Testing Library without `jest-expo`, still raised `npm audit --omit=dev` from 8 moderate to 26, so that install was reverted.
- Checkout and Design Studio use an origin allowlist. Auth callbacks must come from the storefront `/auth` path. Crash reports and auth errors redact tokens. Lookbook zoom only loads Shopify or store https images.
- The Admin catalog proxy flag is `leave-as-is`. The app still does not call `https://otf-shopify-assistant.onrender.com`. The public Admin data on that service stays a risk until it is locked or removed.
- Inner Circle is in-app purchase only. `expo-iap` loads the placeholder subscription ids, starts a purchase, restores store purchases, and still keeps the tier locked until `confirmMembershipReceipt` exists. No store secret is in the repo.
- Juke The Movement merch is out of this app. The 24 titles are listed under Juke merch. The offline seed is 92 products. Live catalog rows that match the same rule are dropped before search, collections, the hero carousel, and favorites. A Juke link explains that the piece is not sold here, and a saved Juke cart line is removed with a notice.
- Favorites store the product handle, and a heart saved against a sample id still matches that product after the live catalog loads. Removing it clears both keys.
- Buy Now opens the in-app checkout sheet. It does not leave the app, and it does not clear the cart. An unknown collection no longer prints the raw handle in backticks.
- Checkout refuses a cart line that has no variant instead of dropping it. A second tap does not start a second checkout. The checkout sheet stays light-on-ink in both themes. Signed-out Profile repeats the offline catalog banner, and sign-in is still not queued. The shop cart button and cart quantity controls name the product.
- Empty shop filters clear back to the full catalog (the Hero tag is not on the seed, so that button no longer lands on another empty list). Welcome shows a drop-alert control that stays disabled while push is off. Profile, product, orders, and the crash screen read `lib/copy.ts`. Filled chips, the cart button, the tab badge, and the membership badge use the theme inverse so light mode stays readable. The stack background follows the theme. Signed-out Profile can switch theme. Tabs expose selected state. `depcheck` listed `expo-build-properties`, `react-native-svg`, and `react-native-worklets`; those stay (config plugin, icon peer, Reanimated peer). Screen tests stay on the node runner. `jest-expo` was not added, so `expo-doctor` stays 21/21 and CI does not grow a second install.
