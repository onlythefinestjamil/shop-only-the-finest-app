# HANDOFF — Only The Finest, 2027 iOS launch readiness

Audience: Hermes (next implementation agent), for Jamil Mateen Johnson / Illustrators Ent LLC.

Audit date: 2026-12-12. Branch: `fix/launch-2027`. This file is the investigation record. Nothing in this audit was merged, deployed, submitted, or signed. No Base44 schema or entity was changed. No EAS build was run. No secrets were added.

The branch already contains `fce6088` ("Fix launch blockers in the staging web app"), which is not part of this audit commit. Read that commit before redoing any of it. This handoff describes the tree **after** that commit.

## Needs Jamil's approval first

Base44 confirms these records are open on the live OTF Elite app today. The row-level rules from PR #2 commit `83b853c` are copied under `base44/proposed-rls/pr-2-not-applied/` and are not applied. Apply them on OTF staging (`6ad98b5d7915f695d4ce64fe`) first, then on live, and only after Jamil approves:

1. `AbandonedCheckout`
2. `MemberShippingAddress`
3. `Affiliate`, `AffiliateClick`, and `AffiliateOrder`

The other entity rule files from that same commit are in that folder too. Do not copy any of them into `base44/entities/` from an agent.

`WebhookReceipt.jsonc` is missing from `base44/entities/` on purpose. Shopify and Stripe webhook handlers write a receipt and fail closed until that entity exists. The proposed schema is `base44/proposed-rls/pr-2-not-applied/WebhookReceipt.NOT_APPLIED.jsonc`. Apply it on OTF staging first, then on live, and only after Jamil approves. Do not deploy those webhook functions before that.

The Base44 agent reports it has applied rules to 4 live OTF entities. This repo does not know which four, and it must not edit `base44/entities/` to match. Confirm the live entity state with the Base44 agent before any merge.

## Verdict

Still not an App Store app. The repo is a Vite + React staging storefront. Commerce source of truth is Shopify. App data and functions are Base44. Paid memberships bill through Stripe. There is no Expo, React Native, Capacitor, Xcode project, `app.json`, `eas.json`, bundle id, or privacy manifest.

Do not wrap the site in a WebView and submit it. Apple commonly rejects repackaged websites (Guideline 4.2). Digital memberships sold inside iOS are an In-App Purchase question. Both need Jamil before any native target is added.

The web bundle **does build** on this branch. Login, catalog, checkout, and payments were not exercised: Base44 app id and base URL are unset here, and this audit must not call production Shopify or live billing.

## EAS / native build status (checked 2026-12-12)

Checked in this repo on 2026-12-12: there is no `app.json`, `app.config.js`, `app.config.ts`, or `eas.json`. `package.json` has no Expo, React Native, or Capacitor dependency. Git history has no commit that adds those configs (the only subjects are the staging web app, the PWA shell, and this handoff).

- This repo has no Expo or EAS configuration: no `app.json`, `app.config.js`/`app.config.ts`, or `eas.json`, so there's no slug, bundle id, EAS owner, or EAS project id. Its history has no Expo, EAS, iOS, or Capacitor commits, and there's no checkout of it on Jamil's Mac build station. That means no EAS project or builds come from this repo.
- The iOS build currently on Jamil's iPhone (EAS 61603326, v1.0.0 build 10, bundle `com.onlythefinest.shop`, slug `shop-only-the-finest`, owner `illustrators-ent`) comes from the separate repo `onlythefinestjamil/shop-only-the-finest-app`, which the Shop Only The Finest bot owns. Don't change that repo from here.
- Getting this repo onto iOS would need a new native target and a decision from Jamil (for example Capacitor or Expo, a new bundle id, and possibly a new EAS project). None of that has been created. Creating an EAS project or bundle id needs Jamil's approval.

## Running changelog

Code in this branch is not deployed. Base44 functions and entity rules stay unapplied until Jamil approves a deploy.

- `d1bd4c6` Login no longer creates `MemberSubscriber` in the browser. A failed `membershipAccount` join does not log the shopper out.
- `926a6c5` Caller checks on abandoned-cart capture, drop and waitlist email, welcome email, Klaviyo abandoned-cart trigger, and design image generation. Scheduled jobs require `OTF_AUTOMATION_SECRET` in the `x-otf-automation-secret` header. The value is not in git. These functions are not deployed.
- `352c137` Shopify API hosts come from `SHOPIFY_STORE_DOMAIN`. Unset refuses the call. `shoponlythefinest.myshopify.com` stays blocked unless `SHOPIFY_ALLOW_PRODUCTION=true`. Not deployed.
- `a1d1fa0` Order tracking no longer queries the unsupported Storefront field and no longer returns a shipping address. The checkout estimate uses Shopify variant prices and does not invent tax or shipping. Not deployed.
- `c433fac` `verifyCheckoutReturn` implements the staging confirmation contract in source only. It refuses an unset or production shop host and needs `SHOPIFY_ADMIN_ACCESS_TOKEN` before a lookup. Not deployed. The client still uses `VITE_STAGING_CHECKOUT_VERIFY_URL`.
- `447f4f2` `deleteAccount` now also deletes the Base44 user record and, when configured, requests Shopify customer deletion and a Klaviyo privacy deletion. Paid Stripe subscriptions are still refused and are not cancelled. Not deployed.
- Proposed row-level security for affiliate, abandoned checkout, waitlist, application, visit, and user records is in `base44/proposed-rls/NOT_APPLIED.md`. It is not applied.

- `f75e0ce` Stripe webhook signatures are compared in constant time, including every `v1` value. Not deployed.
- `5659264` Membership tiers have one source of truth in `base44/shared/membershipTiers.ts`. `founding_member` resolves to Certified Finest and `vip` to Elite Vault. Entity schema files were not changed.
- `e259bfd` Each route has its own error boundary. The account page shows sign-in, empty, and load-error states. Catalog, product, cart, and membership already had loading and empty states; their status text is now announced.
- `f7cdbe2` `react-router-dom` is 7.18.7. Lint, typecheck, tests, and build passed.
- Zod 4 is in `476b009`. The app does not import it directly. CI on that commit passed.
- `ef40919` Catalog and product errors retry the request instead of reloading the page. Checkout states its error and that tax and shipping are calculated at payment. The cart empty state is announced.
- `258edd9` Search is a labelled dialog, currency has an accessible name, and `tests/a11y-nav.test.jsx` runs axe. Contrast is not measured in jsdom because Tailwind is not loaded there.
- `834e90b` Home and the cart drawer are code-split. `framer-motion` and chart code are separate chunks. Main JS bundle went from 674,970 bytes to 264,108 bytes. Total JS went from 1,399,328 bytes to 1,418,872 bytes because the chart chunk is now explicit.
- `8a40b7a` Staging is `noindex`. `public/robots.txt` disallows all crawlers. `public/sitemap.xml` lists no production URLs. `VITE_ALLOW_INDEXING=true` is required before any page can be indexed.
- `8327e02` The security workflow installs dependencies before `npm test`. The admin-check comment and the tests that demonstrate the old bug no longer contain the comparison Semgrep was flagging.
- `420e286` Checkout sends the Shopify estimate into abandoned-cart capture when that estimate has loaded, and does not send the cached cart sum.
- `9c0d598` The cart drawer and the mobile menu trap keyboard focus and close on Escape. The cart's Escape handler is now attached.
- `63a5e4e` Abandoned-cart capture still requires a signed-in shopper and stores the Shopify subtotal. A sale price, currency symbol, or one-cent gap is flagged and the row is kept.
- `60f4bd2` The JavaScript Semgrep scan fails the job on findings. Checked against PR #2 commit `83b853c`: all 18 entity rule files match and stay not applied.
- `e70eb46` Translucent gold text uses a solid lighter gold so small copy clears 4.5:1 on obsidian.
- `b122e9f` Search and quick view trap Tab and close on Escape.
- `07fdd95` The chart library loads with Inner Circle and the sales dashboard. The entry no longer imports it. The chart chunk is 375,921 bytes. The entry is 400,416 bytes because shared runtime is no longer parked in that chunk.
- `14c5948` Tests cover a remembered checkout return, a login without an email, and Stripe price secrets on paid tiers.
- CI on `3680706` passed: lint, typecheck, unit tests, build, security tests, gitleaks, Semgrep, and npm audit.
- `043f59f` Cart line prices use the currency hook. Adding an item no longer crashes the drawer.
- `0ffda2a` Playwright smoke tests run against a mocked backend and in CI. End-to-end files reject implicit any and floating promises. Unused direct dependencies with no imports are gone. USDA and barcode functions stay.
- `44c3bc4` README covers local setup, env var names, tests, and the OTF staging runbook. `docs/ios-launch-plan.md` compares Capacitor and Expo. No native project was added.
- `2316e34` Playwright and axe run on every route in desktop Chromium and a 393×852 WebKit viewport. Serious contrast, unnamed controls, link color, and missing image text are fixed. The consent bar no longer covers the cart on a phone.
- `7d491e1` Home-screen icons include a 512 PNG. The service worker caches the app shell only and does not store `/checkout`, `/profile`, account routes, or `/api/`.
- `81f9418` Each route has a title and description. Staging stays `noindex`. Open Graph uses the local icon. A production canonical is sent only when `VITE_ALLOW_INDEXING=true`.
- `6517afb` CI fails a JavaScript chunk over 450 KB. The entry is 412,345 bytes and does not statically import motion or the chart chunk. Membership and ambassador heroes are lazy and sized.
- `467907c` Errors can be posted to `VITE_ERROR_REPORT_URL`. The example value is empty. No DSN is committed. Unset, the app logs `otf_error`.

### Affiliate hardening (security at `461274d`, closed in source by `68a200f`)

Anonymous `Affiliate` create is treated as open. Every field on an Affiliate row is untrusted. These functions are not deployed. It is unknown whether the functions on `main` at `34a3940` are what is deployed live. Jamil needs to confirm that before any deploy. Do not edit `base44/entities/`.

The three holes on `main` at `34a3940` are already closed on this branch:

- `recordAffiliateOrder` checks the caller at `base44/functions/recordAffiliateOrder/entry.ts:62-65`. A request without a valid Shopify HMAC must be an admin (`isAdminUser`). Otherwise it is 401 or 403.
- `shopifyOrderWebhook` fails closed when `SHOPIFY_WEBHOOK_SECRET` is unset. `base44/functions/shopifyOrderWebhook/entry.ts:25-31` calls `verifyShopifyWebhook`, and `base44/shared/webhookSecurity.ts:46` returns false when the secret is missing, so the handler returns 401.
- `updateAffiliateCommissionRates` does not trust `x-base44-automation`. `base44/functions/updateAffiliateCommissionRates/entry.ts:23-27` calls `requireAdminOrAutomation` with `x-otf-automation-secret` and `OTF_AUTOMATION_SECRET`. `base44/shared/callerAuth.ts:6` and `:74` ignore the Base44 automation header.

On `main` at `34a3940`, `recordAffiliateOrder` takes `order_amount` from the body with no caller check, `shopifyOrderWebhook` logs `skipping HMAC verification` when the secret is unset (`entry.ts:24` on that commit), and `updateAffiliateCommissionRates` sets `isScheduled` from `x-base44-automation` (`entry.ts:33` on that commit).

- Ambiguous approved `discount_code` or `ref_code`: attribution is refused and logged. Commission uses the tier ceiling for that row's revenue (10, 13, 16, or 20), not 100.
- `updateAffiliateCommissionRates` now lowers a rate that is above the tier as well as raising one that is below it.
- Admin approval (`approveAffiliate`) and slug changes (`updateAffiliateSlug`) check code uniqueness on the server. The apply form calls `submitAffiliateApplication`, which forces `status: "pending"` and `commission_rate: 10` and ignores a client status or rate.
- `68a200f` closes the source gaps above. Row-level rules for `Affiliate` are still only in `base44/proposed-rls/pr-2-not-applied/`. Until Jamil applies them, a direct entity create can still write a row. The form no longer does that write. Click tracking also refuses a ref code shared by more than one approved row.
- `5ef34e8` audits every function under `base44/functions/`. Each handler checks its HTTP method. Client bodies are parsed with zod in `base44/shared/functionInputs.ts` and a submitted role, price, or order amount is dropped. Outbound Shopify, Stripe, Klaviyo, USDA, and barcode calls abort after 10 seconds. `tests/function-audit.test.js` covers the set. `zod` 4.6.7 is a direct dependency again. `npm audit` reports 0. Not deployed.
- `docs/GO_LIVE.md` is the runbook. It is not an approval to merge or deploy. It names `AuditLog` with the other unapplied entities.
- The timeout lines in `5ef34e8` are inside each `fetch` options object. `8b89c68` keeps checkout quantities through 99 (the cart maximum), drops search tags that cannot be quoted safely, refuses a checkout URL that is not on the configured shop, and adds `deno.json` so Deno resolves `zod` to `npm:zod@4.6.7`.

### Security re-review at `3680706`

- Designer email on `AIDesignTool` and `CustomMerchBuilder`: closed by `29b575e`. The form no longer supplies the address. `submitDesign` requires a signed-in caller and stores that account's email. Not deployed.
- Browser `asServiceRole` in `AffiliateDashboardCard` and `AdminDashboardMetrics`: closed by `d62c434`. Those screens use `base44.entities`, the signed-in SDK.
- `WebhookReceipt` missing from `base44/entities/`: still open, and that is intentional. Schema stays in `base44/proposed-rls/pr-2-not-applied/WebhookReceipt.NOT_APPLIED.jsonc`. Webhooks fail closed until Jamil applies it on staging, then live.
- `syncSubscribersToKlaviyo`: closed by `d78afeb`. POST only, invalid emails are skipped, each Klaviyo call times out after 10 seconds. Not deployed.

### Security review (head reviewed: `a442771`)

- Finding 1 High, `captureCheckoutSession`: signed-in caller was `926a6c5`. `dc0c2a1` recomputed `cart_total` from Shopify and rejected a mismatch. Security later withdrew that rejection: this is an abandoned-cart recorder, and checkout prices are already taken on Shopify. `63a5e4e` still requires sign-in, stores the Shopify subtotal, and flags a sale, currency, or larger rounding difference instead of dropping the row. Not deployed.
- Finding 2 Medium, `updateAffiliateCommissionRates`: closed by `926a6c5` and rechecked. It uses `OTF_AUTOMATION_SECRET` or an admin session. The `x-base44-automation` header is ignored.
- Finding 4 Low, `recordAffiliateOrder`: closed by `a82acd2`. No file under `src/` calls it. The signed `shopifyOrderWebhook` records the commission from the Shopify payload. The HTTP function accepts that same HMAC or an admin, loads the amount from Shopify, and ignores a client amount.
- Finding 5 Low, `deleteAccount`: closed by `a700bfb`. It writes an audit record of user id, time, and removed ids. The `AuditLog` entity is in `base44/proposed-entities/AuditLog.NOT_APPLIED.jsonc` and is not applied. If the entity is missing, deletion still finishes and the audit is logged without email or name.
- Finding 3 Medium, PR #2: webhook handlers, the security workflow, the Semgrep rules, and the tests are on this branch (`a82acd2`, rechecked at `83b853c` in `60f4bd2`). The re-review gaps at `3680706` are mapped above. Entity files stay under `base44/proposed-rls/pr-2-not-applied/`. A merge can still sync function code to the live OTF Elite app. Confirm live entity state with the Base44 agent before any merge. Do not deploy webhook functions until `WebhookReceipt` exists on staging.
- `9fab47f` pins `engine.io-client` to 6.6.9 and `ws` to 8.23.2. `npm audit` before that pin was 2 high (`ws`, `engine.io-client`). After it, `npm audit` reports 0. `react-router` 7.18.7 (`f7cdbe2`) and `zod` 4.6.7 (`476b009`) were already on the patched majors. `engine.io-client` cannot be removed because `@base44/sdk` depends on `socket.io-client`.
- `8327e02` installs dependencies before the security workflow's `npm test`. Semgrep no longer matches the documented admin-check bug.

### Still open

- USDA and barcode functions stay, pending Jamil's decision.
- `engine.io-client` stays because `@base44/sdk` depends on `socket.io-client`. It is pinned to 6.6.9, which is outside the vulnerable range, and `ws` is pinned to 8.23.2. `zod` is 4.6.7 and is used for function input validation. `react-router` stays on 7.18.7. `npm audit` reports 0.
- Go-live steps and the approval list are in `docs/GO_LIVE.md`. Nothing there has been executed.
- No iOS target. The comparison is in `docs/ios-launch-plan.md`. The iPhone build belongs to `shop-only-the-finest-app`.
- Sign in with Apple, In-App Purchase, and a public privacy-policy URL still need Jamil.
- Function code above is not deployed.
- The cart drawer, mobile menu, search, and quick view trap focus. Translucent gold text was restyled in `e70eb46`.

## Stack and current state

| Area | What is in the repo |
| --- | --- |
| Client | React 18, Vite 6, React Router 7, TanStack Query, Tailwind. Entry `src/main.jsx`, routes `src/App.jsx`. Package `base44-app` version `1.0.0`. |
| Build | `vite.config.js` uses `@base44/vite-plugin`. Scripts: `dev`, `build`, `lint`, `typecheck`, `test` (Vitest), `preview`. No native app config. |
| CI | `.github/workflows/ci.yml` runs `npm ci`, lint, typecheck, test, build, and `scripts/bundle-budget.mjs`. The e2e job installs Chromium and WebKit. Build env uses a placeholder app id and `https://example.invalid` as the base URL. |
| Tests | `tests/launch-critical.test.js` — 12 unit tests for admin role check, Shopify HMAC fail-closed, checkout fingerprint/verify client, analytics consent, and paid-membership deletion block. No browser or Shopify/Stripe integration tests. |
| Backend | Base44. Client `src/api/base44Client.js` (`requiresAuth: false`). Params from the URL or `VITE_BASE44_*` via `src/lib/app-params.js`, then `localStorage`. 34 function handlers under `base44/functions/` (including `deleteAccount`). Entities in `base44/entities/`. Workflows in `base44/workflows/`. `base44/.app.jsonc` is gitignored. |
| Commerce | Shopify host is hardcoded to `shoponlythefinest.myshopify.com` in checkout, catalog, tracking, and analytics functions. README says this repo is staging-only and Shopify is the production source of truth. There is no staging-shop switch. |
| Auth | Base44 hosted login (`redirectToLogin` / `logout` / `me`) in `src/lib/AuthContext.jsx`. No Sign in with Apple in this repo. Providers on the hosted login screen are not in source. Access tokens are taken from `access_token`, removed from the URL, and stored in `localStorage`. |
| Payments | Physical goods: `createCheckout` creates a Shopify cart. The client only navigates to `checkout.shoponlythefinest.com` or `shoponlythefinest.myshopify.com`. Memberships: `createStripeCheckout`, `membershipAccount`, `stripeWebhook`. Price ids are Base44 secrets `STRIPE_PRICE_OTF_MEMBER`, `STRIPE_PRICE_CERTIFIED_FINEST`, `STRIPE_PRICE_LEGACY_DROPBOX`, `STRIPE_PRICE_ELITE_VAULT`. |
| Env | `.gitignore` ignores `.env` and `.env.*` except `.env.example`. `.env.example` has empty placeholders only (`VITE_BASE44_*`, `VITE_STAGING_CHECKOUT_VERIFY_URL`, `VITE_GTM_ID`, `VITE_GA4_MEASUREMENT_ID`, `VITE_META_PIXEL_ID`, `VITE_ANALYTICS_DEBUG`, `VITE_ALLOW_INDEXING`, `VITE_ERROR_REPORT_URL`). No `.env` is committed. A scan found no `sk_live` / `sk_test` / `shpat_` / `whsec_` / private key blocks. Function secrets use `secrets.get` or `Deno.env.get`. |
| PWA | `public/manifest.json`, `public/sw.js` (shell cache `otf-staging-shell-v4`, HTTPS only). The worker does not cache checkout, account, or API responses. Icons: `apple-touch-icon.png` 180, `icon-192.png`, `icon-512.png`, and `otf-icon.svg`. Those PNGs are not an App Store 1024 icon. |
| Legal | Privacy, terms, refunds, returns, shipping, FAQ, about, contact are routes. Privacy contact is `support@shoponlythefinest.com`. The policy does not name Illustrators Ent LLC. Profile has a delete-account control; see the gap below. |

### Already on this branch (`fce6088`) — do not redo

- Production build syntax error in `src/components/admin/SalesSummaryCards.jsx` (invalid escaped quotes).
- Shopify order and product webhooks fail closed when `SHOPIFY_WEBHOOK_SECRET` is missing, and compare HMAC in constant time (`base44/shared/shopifyWebhookAuth.ts`).
- `recordAffiliateOrder` requires an admin (`base44/shared/authz.ts`). The order webhook still attributes orders itself; it does not call this function.
- `syncSubscribersToKlaviyo` requires an authenticated admin. The old `!user?.role === 'admin'` check never fired. `isAdmin` uses `===`.
- `/affiliate-admin` and `/sales-dashboard` are wrapped in `AdminGate` (client-side). Server checks still matter.
- Analytics tags load only after an Allow choice (`AnalyticsConsent`). `index.html` no longer injects the pixel or GTM. Debug mode is off unless `VITE_ANALYTICS_DEBUG=true`.
- `npm run typecheck` is clean (`src/types/globals.d.ts`, `jsconfig.json`).
- In-app delete control on Profile calls `deleteAccount`. It refuses paid/active memberships and does not change Stripe billing (`base44/shared/accountDeletion.ts`).
- Order-confirmed page calls `verifyCheckoutReturn` and clears the cart only when the response is verified and the line-item fingerprint matches. With `VITE_STAGING_CHECKOUT_VERIFY_URL` empty, it fails closed and keeps the cart.
- Vitest plus the CI workflow above.
- `.env.example` placeholders. Package version `1.0.0`.

### What this audit ran (2026-12-12, after rebasing onto `fce6088`)

- Node v22.24.0, npm 10.9.9, `npm ci`.
- `npm run lint` passed.
- `npm run typecheck` passed (0 errors).
- `npm test` passed: 1 file, 12 tests.
- `npm run build` passed. Base44 warned that `VITE_BASE44_APP_ID` and `VITE_BASE44_APP_BASE_URL` are unset, so API calls in this build fail.
- `npm audit`: 5 advisories (4 high, 1 moderate, 0 critical). Direct: `zod` (high; fix is a major bump to Zod 4) and `react-router-dom` (moderate, via `react-router` open-redirect). Transitive highs: `react-router`, `ws`, `engine.io-client`. Do not run `npm audit fix --force` unattended.
- Earlier on `main`, before `fce6088`, the same commands failed the build on `SalesSummaryCards.jsx` and typecheck reported 93 errors, with 32 audit findings including critical `jspdf`. That is historical. Do not "fix" it again.
- Not run: EAS, device builds, authenticated Base44, Shopify, Stripe, or a full browser checkout. Preview of the pre-rebase bundle returned HTTP 200 for `/`, the JS bundle, manifest, service worker, and icon. Interactive flows were not clicked because credentials are unset.

## This audit's change

`HANDOFF.md` only. The Klaviyo admin check and the sales-card syntax fix were already in `fce6088` in a stricter form (`isAdmin`, auth required before the role check). They were not edited again.

## Remaining blockers

Effort is scope, not a calendar. **S** one module or guard. **M** a few modules plus tests. **L** a new subsystem or a product/legal decision plus implementation.

### P0 — before any store submission

1. **No iOS target.** No bundle id, build number, 1024 PNG icon, splash, privacy manifest, permission strings, or signing. The 180/192 PNGs are PWA placeholders. **L.** Blocked on Jamil's Apple Developer team and on the native-vs-shell decision. Do not create certificates or run EAS until he says so.
2. **Guideline 4.2.** A WebView of the website is a likely rejection. **Decision.**
3. **Memberships vs In-App Purchase.** Paid tiers are Stripe subscriptions with digital perks (`base44/shared/membershipLifecycle.ts`). Physical merch can stay on Shopify hosted checkout. Digital subscriptions bought inside the iOS app generally cannot use Stripe. **Decision, then L if StoreKit is required.** Do not add StoreKit in a drive-by.
4. **Checkout verification has no server.** The client is wired and fails closed. Nothing in this repo implements `POST` verification against Shopify. `OTF_STAGING_CHECKOUT_RETURN_CONTRACT.md` is still the spec. **M.** Needs a staging Base44 function or commerce service and `VITE_STAGING_CHECKOUT_VERIFY_URL`. Jamil must approve the staging shop. Do not point it at production.
5. **Production Shopify hostname is hardcoded** (`shoponlythefinest` / `shoponlythefinest.myshopify.com`) in `createCheckout`, catalog functions, `estimateOrderCost`, `getOrderTracking`, and sales analytics. A live storefront token makes staging call production. **M** to require an explicit staging host. Needs Jamil's staging shop.
6. **Side-effect caller checks are in source and are not deployed.** `926a6c5` requires a signed-in shopper or `OTF_AUTOMATION_SECRET` on the email, image, and scheduled jobs. `dc0c2a1` reprices abandoned carts and rejects a mismatched total. Confirm the live Base44 console matches this source before launch. `barcodeLookup`, `usdaFoodSearch`, and `usdaFoodDetails` stay until Jamil decides. Latest `main` says USDA and barcode were deployed.
7. **Account deletion is only partial.** `deleteAccount` removes matching `MemberSubscriber`, `MemberShippingAddress`, `Subscriber`, and `WaitlistSignup` rows, and tries `User.delete`. It does not delete the Base44 login, Shopify customer, Stripe customer, Klaviyo profile, abandoned carts, affiliate rows, or design drafts. If `User.delete` throws, the response is still `{ deleted: true, auth_user_deleted: false }`. The privacy page tells people to email support to remove the sign-in identity. Apple's account-deletion rule expects the account created in the app to be deletable, not only the profile rows. **M.** Schema and third-party deletes need Jamil. Do not cancel Stripe from this function (the current block on paid memberships is correct).
8. **Sign in with Apple is unknown.** Login is a Base44 redirect. If that screen offers Google or another third party, iOS must offer Sign in with Apple. **Decision.** Not visible in this repo.
9. **First-login member create can still trap users.** `AuthContext` calls `MemberSubscriber.create` when no row matches the email. That entity's `create` rule is admin-only. A 403 is treated as `auth_required`, and `App.jsx` then calls `navigateToLogin()`. **S.** Create members only through `membershipAccount`. Test with a staging login.
10. **Almost no row-level security.** Only `MemberSubscriber` defines `rls`. Affiliate, `AbandonedCheckout`, waitlist, applications, `Visit`, and `User` do not. `AdminGate` hides the admin page in the client; it does not protect `Affiliate.list` if the SDK allows it. Confirm Base44's default when `rls` is omitted. **M.** Entity schema changes need Jamil. Do not push them from an agent.
11. **Order tracking is still the wrong API.** `getOrderTracking` queries Storefront `orderByNumber` (not a Storefront field) and does not use the submitted email in the query, then returns `shippingAddress`. `/track` and My Orders depend on it. **M.**
12. **Checkout estimate is not Shopify.** `estimateOrderCost` sums `item.price`. The client sends `priceAmount`. It then adds 8% tax and $12 shipping. `createCheckout` accepts email and shipping address and does not put them on the cart. On redirect, checkout marks the abandoned-cart row completed before payment, so recovery misses people who leave hosted checkout. **M**, with the verification endpoint. Do not "fix" the estimate by trusting `priceAmount`.

### P1 — after the P0 commerce and security gates

13. **Privacy policy URL and legal name.** App Store Connect needs a public HTTPS policy URL. This repo is staging; confirm what `https://shoponlythefinest.com` serves. Name the controller (Illustrators Ent LLC, if that is the seller) and cover Shopify, Stripe, Base44, Klaviyo, Meta, and Google. **S** plus a decision.
14. **Tracking fallback.** Consent gating is in place. `src/lib/gtmGA4.js` still falls back to a hardcoded GTM container id when `VITE_GTM_ID` is empty. Pixel id comes only from `VITE_META_PIXEL_ID`. An iOS build that keeps ads/analytics needs App Tracking Transparency, a nutrition label, and a privacy manifest. **S** to remove the hardcoded fallback; **M** if ATT is required.
15. **Stripe webhook signatures** are compared in constant time for every `v1` value (`f75e0ce`, then `a82acd2`). Not deployed.
16. **Tier names disagree.** Member and Stripe tiers are `inner_circle`, `otf_member`, `certified_finest`, `legacy_dropbox`, `elite_vault`. Drop notifications, `LuxuryDrop`, `MemberReward`, and some Inner Circle cards still say `founding_member` and `vip`. FAQ still says Founding Member. **M.**
17. **Function runtime is split.** Newer handlers use `export default` and SDK 0.8.52. Most others use `Deno.serve` and `npm:@base44/sdk@0.8.25`. Some Shopify tokens use `secrets.get`, others `Deno.env.get`. **M** to standardize, with a staging deploy Jamil approves.
18. **Dependency advisories** from the original audit are closed in source. `react-router` is 7.18.7, `zod` is 4.6.7, and `ws` / `engine.io-client` are pinned in `9fab47f`. `npm audit` reports 0. Do not run `npm audit fix --force`.
19. **Workflow filename** `base44/workflows/Abandoned Checkout ΓÇö Klaviyo Trigger.jsonc` looks like a mojibake em dash. Do not rename until you know Base44 keys workflows by filename.
20. **`recordAffiliateOrder` does not take a client order amount.** `a82acd2` records the commission from the signed order webhook. The HTTP function accepts that HMAC or an admin and loads the total from Shopify. No storefront file calls it. Do not accept `order_amount` from the browser.

### P2

- Google site-verification meta in `index.html` is still `REPLACE_WITH_GOOGLE_SEARCH_CONSOLE_CODE`.
- Service worker and manifest are fine for staging web. They do not pass App Review.
- Do not refactor `src/components/ui/**` for launch.

## Recommended sequence for Hermes

1. Keep the PR in draft. Do not merge. Do not deploy functions, entities, or the site.
2. Get the approvals below before signing, production Shopify, live Stripe, or schema edits.
3. Keep CI green (`lint`, `typecheck`, `test`, `build`). Do not restack the `fce6088` fixes.
4. Close the remaining unauthenticated side-effect functions and the automation-header trust, with tests. Prepare `rls` diffs for Jamil to apply.
5. Stop `AuthContext` from creating `MemberSubscriber` on the client.
6. Add the staging checkout-verify endpoint from the contract. Fix tracking so it cannot return another customer's address. Reprice on the server.
7. Finish account deletion across Base44 auth, Shopify, Stripe, and Klaviyo only with Jamil's design. Do not cancel paid subscriptions inside `deleteAccount`.
8. Align tier names. Remove USDA/barcode if he confirms they are accidental.
9. Only then, and only after he picks the shell and the IAP decision: add the iOS target, real icons, privacy manifest, usage strings, and Sign in with Apple if third-party login stays. He runs the first signed build.

## Needs Jamil's approval or credentials

Do not invent these and do not commit them.

- Apple Developer team for Illustrators Ent LLC (or written confirmation the seller is an individual). Bundle id. Who runs the first signing build.
- Product choice: real iOS app vs a shell, and whether paid memberships stay on the web or move to Apple IAP.
- Staging `VITE_BASE44_APP_ID` and `VITE_BASE44_APP_BASE_URL`. Host env or Base44, not git.
- Which Base44 login providers are enabled (Sign in with Apple).
- A Shopify **staging** shop and storefront token. Do not use production `shoponlythefinest.myshopify.com` from this repo.
- Base44 secrets, set in the console: `SHOPIFY_STOREFRONT_API_TOKEN`, `SHOPIFY_WEBHOOK_SECRET`, `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET`, `STRIPE_SECRET_KEY` (test mode until launch), `STRIPE_WEBHOOK_SECRET`, the four `STRIPE_PRICE_*` ids, `KLAVIYO_API_KEY`. This audit did not check which are already set.
- Approval to deploy any function or RLS change, including `deleteAccount` (it is in git; deploying it is separate).
- Public privacy-policy URL, legal name, and how far account deletion must go (login, Shopify, Stripe, Klaviyo).
- Confirmation that USDA/barcode functions should be removed.
- Age rating. Terms require age of majority. Privacy says the service is not for children. He should confirm 17+ or 18+.

## Do not

- Merge this branch.
- Run `eas build`, `eas submit`, or change certificates or provisioning.
- Deploy the site, Base44 functions, or workflows.
- Edit or push Base44 entity schemas from an agent.
- Commit `.env`, tokens, or key files. If a secret shows up, name the file and rotate it. Do not paste the value.
- Connect this tree to production Shopify, live Stripe, or customer data.
