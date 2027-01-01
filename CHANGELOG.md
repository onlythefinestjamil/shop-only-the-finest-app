# Changelog

Shop Only The Finest. The phone build that is already in the store is version 1.0.0, build 10, from commit `9beeef0`. This branch has not shipped a new binary. Everything below is unreleased work on top of that build.

## Unreleased

### Catalog and merch

- The offline seed includes the full public variant lists. Unpublished handles were removed instead of invented. Draft and archived products stay out. Untracked inventory can be sold. A missing variant cannot check out as variant 0.
- Juke The Movement merch is excluded. The 24 titles are in `HANDOFF.md`. A Juke link says the piece is not sold here. A broken percent-encoding in a product URL does not throw.
- The Admin catalog proxy stays as it is. The app does not call it.

### Checkout, cart, and account

- Physical-goods checkout stays in the app. The cart clears only on a Shopify thank-you page. Buy Now uses that same sheet and does not clear the cart.
- Checkout stops while offline, out of stock, holding a bad discount code, missing a variant, or holding a line with no sellable price. A second tap does not start a second checkout.
- Discount codes go on the Shopify permalink. Free shipping uses the threshold in config. The note stays muted until the order qualifies.
- Favorites keep the product handle when the live catalog replaces sample ids.
- Sign-in uses the https `/auth` callback. Apple and Facebook call their own providers. The `/auth` screen does not show the return link. The access token is in the keychain.
- Account deletion clears this device only after the server accepts it.
- Social and Base44 sign-in stay behind `SOCIAL_SIGN_IN`, which is `off`. The guest launch does not open `/auth`. A token is accepted only from `openAuthSessionAsync`, with a one-time state that expires in 5 minutes and is burned on read. A deep link cannot supply that token.
- Account deletion is a mail request on Profile → Settings and under Privacy and terms. The app does not call Base44 `User.delete`.
- CI runs gitleaks and `npm audit` at high or critical. Dependabot checks npm and GitHub Actions weekly.
- Order history is a Customer Account API scaffold with placeholder shop and client ids. It does not call the network.
- Membership is the website's Stripe subscription. Expo web calls the same functions. A US storefront opens Stripe Checkout in the browser. Store billing stays in the repo and does not run, so it cannot sell a second subscription.

### Shop screens

- About, Contact, Profile, and the shop footer link to Instagram `@shoponlythefinest`. TikTok and YouTube are omitted because Shop OTF has no verified account there. Juke The Movement socials are not linked.
- CI `npm audit --audit-level=high` stays green by pinning patched `ws`, `js-yaml`, `node-forge`, and `domutils`.
- Welcome, light and dark themes, About, FAQ, Contact, Lookbook, and Design Studio are in the app. Design Studio shows a retry when the page fails, including an HTTP error.
- Ambassador perks and FAQ are in the app. The application form and affiliate dashboard stay on the website.
- Product pages show a size guide, related products, and recently viewed items. Out-of-stock options cannot be selected.
- Shop, collections, and favorites use a virtualized grid. The first catalog photos are prefetched.

### Quality

- Checkout and Design Studio WebViews stay on an allowlist. Tokens are redacted from crash and auth errors.
- Reduce motion turns off press scaling, haptics, stack fades, and tab fades. Touch targets under 44pt gain hit slop. The checkout sheet is a screen-reader modal.
- Drop alerts stay behind the push flag. No APNs or FCM key is in the repo. A token, if the flag is later turned on, stays in memory and is not posted.
- Analytics events and crash reports are specified and still no-op. No SDK key is committed.
- Preview and standalone profiles point at staging. The staging Base44 app id is still a placeholder.
- Expo `57.0.34` opts into the iOS scene lifecycle. `expo-web-browser` 57.0.3 is patched so Google, Apple, and Facebook sign-in present from the foreground scene window. Text fields stay above the keyboard. No EAS build was started. The store binary from `9beeef0` has no scene manifest, so a new build needs Jamil's approval on the Xcode 27 image.
- Shopper-facing sentences live in `lib/copy.ts`. Profile shows "Member" until a real membership tier name is present.
- Android targets Play SDK 36. Camera, location, microphone, and storage permissions are blocked. The hardware back button closes checkout. Stack screens pad the bottom safe area because Android 16 draws edge to edge.
- Shopify `/products/{handle}` links open the in-app product screen. Every in-app route has a deep-link test.
- `docs/backend/juke-filter.md` is the spec for dropping the 24 Juke products inside `getShopifyProducts` and `getShopifyProductByHandle` on Base44 app `69ddebfc0f7c323042ac3a0c`. Neither function was changed. Tab screens include the bottom safe-area inset.
- A renamed product still matches a saved favorite by id. A new collection name gets a chip. A blank product photo is treated as missing. A price that is not a number sorts last.
- The go-live order is `docs/release/GO-LIVE.md`. Production, preview, and standalone iOS builds are pinned to image `macos-tahoe-26.6-xcode-27.1`. No build was started.
- The app reads the Only The Finest Headless Storefront channel (`177611145366` on `jukethemovement.myshopify.com`) when `EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN` is set in EAS. The website and its Base44 functions are unchanged. Juke and Athos Peaks are filtered in the app. Checkout uses a Storefront cart. Shoppers are guests, and account deletion is an in-app mail request.
- `npm audit` is 8 moderate. There is no compatible fix. `npm audit fix --force` was not used.
