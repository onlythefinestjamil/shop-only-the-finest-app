# Go-live runbook

This is the sequence for taking `fix/launch-2027` live. Nothing in this file has been executed. Draft PR #1 stays a draft until Jamil approves a merge. Do not deploy Base44 functions, apply entity rules, register webhooks, or publish the site from an agent.

Shopify remains the source of truth for product price, inventory, and hosted checkout. Stripe remains the source of truth for paid membership charges. A client-sent id, role, or price is not a charge.

## 1. Merge order

Do these in order. Stop if a step fails.

1. Keep PR #1 (https://github.com/onlythefinestjamil/only-the-finest-app/pull/1) a draft. Do not merge it yet. A merge can sync function code to the live OTF Elite app.
2. Confirm CI is green on the commit you intend to ship.
3. Confirm with the Base44 agent which four live entities already have rules. This repo does not know which four. Do not edit `base44/entities/` to guess.
4. Apply the entity and RLS changes on the **staging** app only (`6ad98b5d7915f695d4ce64fe`). See section 4.
5. Deploy functions to that **staging** app only. See section 2. Do not deploy webhook functions until `WebhookReceipt` exists on staging.
6. Set env vars by name in the Base44 console and the staging host. See section 3. No values belong in git.
7. Point Shopify and Stripe webhooks at the staging function URLs. See section 5.
8. Run the staging smoke tests in section 7.
9. Only after Jamil's explicit OK: repeat the entity apply and the function deploy on the **live** OTF Elite app, then point webhooks at the live URLs, then smoke-test live in Stripe test mode or a Jamil-approved live charge.
10. Only after that live smoke passes: mark PR #1 ready and merge it. If the platform syncs function code on merge, the live app should already be running this same commit.

## 2. Which functions to deploy, and to which app

Deploy from this branch to the staging app `6ad98b5d7915f695d4ce64fe` first. Deploy the same commit to the live OTF Elite app only after staging smoke passes and Jamil says so. The live app id is not in this repo. Jamil confirms it. Deno resolves `zod` through the repo `deno.json` import map (`zod` → `npm:zod@4.6.7`). Deploy that file with the functions.

It is unknown whether the functions on `main` at `34a3940` are what is deployed today. Confirm that before overwriting anything.

### Staging first, any time after the commit is chosen

Storefront and guest checkout. Prices are read from Shopify, not from the browser.

- `getShopifyProducts`
- `getShopifyProductByHandle`
- `getShopifyCollections`
- `getShopifyCollectionByHandle`
- `getRelatedProducts`
- `estimateOrderCost`
- `createCheckout`
- `recordVisit`
- `getSizingRecommendation`

Signed-in account and membership. Do not complete a live Stripe charge unless Jamil is in test mode.

- `captureCheckoutSession`
- `getOrderTracking`
- `deleteAccount`
- `membershipAccount`
- `createStripeCheckout`
- `submitDesign`
- `generateDesignFromPrompt`
- `generateDesignImage`
- `syncMemberTierToShopify`

Affiliate. The form no longer writes the Affiliate entity itself. These functions force pending status, the starter rate, and unique codes.

- `submitAffiliateApplication`
- `approveAffiliate`
- `updateAffiliateSlug`
- `exportAffiliateCSV`
- `updateAffiliateCommissionRates`
- `monthlyAffiliateEmailSummary`
- `trackAffiliateClick`

Email jobs. They require an admin session or `OTF_AUTOMATION_SECRET`. `x-base44-automation` is ignored.

- `notifyDropSubscribers`
- `notifyWaitlistMembers`
- `triggerAbandonedCheckout`
- `welcomeNewMember`
- `syncSubscribersToKlaviyo`

Checkout return. Deploy only after `SHOPIFY_ADMIN_ACCESS_TOKEN` is set on that app. Leave `VITE_STAGING_CHECKOUT_VERIFY_URL` empty until this function's URL is known. Empty means the client fails closed and keeps the cart.

- `verifyCheckoutReturn`

### After `WebhookReceipt` exists on that app

Do not deploy these until the receipt entity exists on the target app. They fail closed without their webhook secret.

- `shopifyOrderWebhook`
- `shopifyProductWebhook`
- `stripeWebhook`
- `recordAffiliateOrder`

### USDA and barcode

Leave `usdaFoodSearch`, `usdaFoodDetails`, and `barcodeLookup` undeployed until Jamil decides to keep them. They are still in the repo.

## 3. Environment variables (names only)

Set values in the Base44 console or the site host. Do not commit them.

Browser build, baked in at build time:

- `VITE_BASE44_APP_ID` — staging value is the app id above. A different value is required for the live host.
- `VITE_BASE44_APP_BASE_URL`
- `VITE_BASE44_FUNCTIONS_VERSION`
- `VITE_STAGING_CHECKOUT_VERIFY_URL`
- `VITE_SHOPIFY_STORE_DOMAIN`
- `VITE_SHOPIFY_ALLOW_PRODUCTION` — must be the string `true` before `shoponlythefinest.myshopify.com` is accepted. Leave unset on staging.
- `VITE_ALLOW_INDEXING` — leave unset until Jamil approves indexing. Unset keeps `noindex`.
- `VITE_GTM_ID`
- `VITE_GA4_MEASUREMENT_ID`
- `VITE_META_PIXEL_ID`
- `VITE_ANALYTICS_DEBUG`
- `VITE_ERROR_REPORT_URL` — leave empty to log only. Do not put a DSN in git.

Server, Base44 console:

- `OTF_AUTOMATION_SECRET` — scheduled jobs send this as `x-otf-automation-secret`.
- `SHOPIFY_STORE_DOMAIN`
- `SHOPIFY_ALLOW_PRODUCTION`
- `SHOPIFY_STOREFRONT_API_TOKEN`
- `SHOPIFY_ADMIN_ACCESS_TOKEN`
- `SHOPIFY_CLIENT_ID`
- `SHOPIFY_CLIENT_SECRET`
- `SHOPIFY_WEBHOOK_SECRET`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_OTF_MEMBER`
- `STRIPE_PRICE_CERTIFIED_FINEST`
- `STRIPE_PRICE_LEGACY_DROPBOX`
- `STRIPE_PRICE_ELITE_VAULT`
- `KLAVIYO_API_KEY`
- `USDA_API_KEY` — only if the USDA functions are deployed.

## 4. Entity and RLS changes waiting for approval

Do not copy these files into `base44/entities/`. Apply them in the Base44 console: **staging first**, smoke-test, then **live**.

`MemberSubscriber` already has rules in `base44/entities/`. Do not replace that file.

Create `WebhookReceipt` from `base44/proposed-rls/pr-2-not-applied/WebhookReceipt.NOT_APPLIED.jsonc` on staging before any webhook function deploy. Then create it on live before the live webhook deploy.

Create `AuditLog` from `base44/proposed-entities/AuditLog.NOT_APPLIED.jsonc` on staging, then on live, before relying on the account-deletion audit. `deleteAccount` still finishes if that entity is missing, and it logs the id-only record either way.

Apply row rules from `base44/proposed-rls/pr-2-not-applied/` in this order:

1. `AbandonedCheckout`
2. `MemberShippingAddress`
3. `Affiliate`, `AffiliateClick`, `AffiliateOrder`
4. The rest of that folder: `AmbassadorApplication`, `CollabDesignerApplication`, `DesignDraft`, `DesignSubmission`, `DesignVote`, `LookbookPost`, `LuxuryDrop`, `MemberReward`, `QuarterlyBoxShipment`, `Subscriber`, `User`, `Visit`, `WaitlistSignup`

The Base44 agent has said four live entities already have rules. Confirm which four before applying anything on live, so a second apply does not fight an existing rule.

Until those Affiliate rules are applied, a direct entity create can still write an Affiliate row. The website form no longer does that write.

## 5. Shopify and Stripe webhook setup

Do this per app, staging first.

1. Set `SHOPIFY_WEBHOOK_SECRET` and `STRIPE_WEBHOOK_SECRET` on that app. If either secret is missing, the matching handler returns 401.
2. Confirm `WebhookReceipt` exists on that app.
3. Deploy `shopifyOrderWebhook`, `shopifyProductWebhook`, `stripeWebhook`, and `recordAffiliateOrder` to that app.
4. In Shopify Admin, register `orders/create` to the `shopifyOrderWebhook` URL for that app. JSON format. The signature is HMAC-SHA256 over the raw body.
5. Register the product webhook topic the shop already uses to `shopifyProductWebhook` on that same app.
6. In Stripe, register the endpoint to `stripeWebhook` for that app. Use the test-mode endpoint on staging.
7. Do not point staging webhooks at the live app, or live webhooks at staging.

`recordAffiliateOrder` accepts either that same Shopify HMAC or an admin session. It does not accept a browser cart total.

## 6. Hosting and publish

CI builds the site. CI does not publish it.

1. On a machine Jamil approves, build with the staging `VITE_*` names from section 3.
2. Publish that build to the staging host Jamil already uses. This repo does not record the publish command.
3. Confirm the staging host sends `noindex` and that `robots.txt` disallows `/`.
4. After the live smoke in section 1 step 9, build again with the live app id and the live host origin. Set `VITE_ALLOW_INDEXING` only if Jamil has approved indexing. Set `VITE_SHOPIFY_ALLOW_PRODUCTION` to `true` only when the live shop should be `shoponlythefinest.myshopify.com`.
5. Publish that second build to the live host. Do not overwrite the live host with a staging build.

## 7. Smoke tests

Automated, on the commit you ship:

1. `npm test`
2. `npm run lint`
3. `npm run typecheck`
4. `npm run build` and `node scripts/bundle-budget.mjs`
5. `npm run test:e2e` (mocked backend, desktop Chromium and a 393×852 WebKit viewport). This does not call live Shopify, Stripe, or Base44.

On the staging site, in a browser:

1. Home, catalog, and a product load. Prices match the staging Shopify shop.
2. Add a size and go to checkout. The hosted checkout URL is the staging shop, not `shoponlythefinest.myshopify.com`.
3. Return from checkout with `VITE_STAGING_CHECKOUT_VERIFY_URL` empty: the cart stays. With the URL set and a real staging order, the cart clears only when Shopify verifies the order and the line-item fingerprint matches.
4. `/profile` signed out shows the sign-in state. Signed in, it loads. Do not delete a paid membership.
5. `/membership` lists Inner Circle, OTF Member, Certified Finest, Legacy Dropbox, and Elite Vault. A paid checkout uses the Stripe price id from the console, not a number from the page.
6. Affiliate apply does not set its own status. A new row, once the function is deployed, is `pending` at rate 10.
7. View source or the document head: `noindex`. `robots.txt` disallows `/`.

Repeat the same walk on live only after Jamil approves, using the live shop and Stripe test mode unless Jamil authorizes a real charge.

## 8. Rollback

1. Do not merge if staging smoke fails. The unmerged branch is the rollback.
2. If a function deploy on staging misbehaves, redeploy the previous known-good source of that function onto the staging app. Do not "fix" it by editing `base44/entities/`.
3. If a rule applied on staging is wrong, change it in the Base44 console on staging. Do not copy a live rule backward into this repo.
4. If the live host was published by mistake, republish the previous live build. Do not point live webhooks at staging to compensate.
5. Leave `SHOPIFY_ALLOW_PRODUCTION` and `VITE_SHOPIFY_ALLOW_PRODUCTION` unset anywhere that must not charge the production shop.

## 9. Decisions and approvals Jamil must give

1. Confirm whether the functions on `main` at `34a3940` are what is deployed on the live OTF Elite app today.
2. Confirm the live OTF Elite Base44 app id before any live deploy.
3. Confirm which four live entities already have rules, before any live RLS apply.
4. Approve applying `AbandonedCheckout`, `MemberShippingAddress`, `Affiliate`, `AffiliateClick`, and `AffiliateOrder` rules on staging, then on live.
5. Approve applying the rest of `base44/proposed-rls/pr-2-not-applied/` on staging, then on live.
6. Approve creating `WebhookReceipt` on staging, then on live, before webhook functions are deployed. Approve creating `AuditLog` from `base44/proposed-entities/AuditLog.NOT_APPLIED.jsonc` on staging, then on live. Deletion still finishes if that entity is missing.
7. Approve deploying the function groups in section 2 to staging.
8. Approve deploying those same functions to the live app.
9. Decide whether `usdaFoodSearch`, `usdaFoodDetails`, and `barcodeLookup` stay.
10. Set every secret named in section 3 in the Base44 console. Do not send the values to an agent.
11. Choose the staging `*.myshopify.com` host. Leave production allow-flags unset until the live shop should be used.
12. Approve Stripe test mode versus a real charge for the membership smoke.
13. Approve registering Shopify and Stripe webhooks, staging first, then live.
14. Approve the staging publish, and later the live publish, including whether the live site may be indexed (`VITE_ALLOW_INDEXING`).
15. Approve Sign in with Apple, In-App Purchase, and a public privacy-policy URL before any iOS submission. That work is not in this repo. See `docs/ios-launch-plan.md`.
16. Approve marking PR #1 ready and merging it. Until this yes, the PR stays a draft and must not be merged.
