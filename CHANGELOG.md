# Changelog

Shop Only The Finest. The phone build that is already in the store is version 1.0.0, build 10, from commit `9beeef0`. This branch has not shipped a new binary.

## Unreleased

- Juke The Movement merch is excluded from this app. The 24 titles are in `HANDOFF.md`.
- Inner Circle is in-app purchase only, with placeholder product ids. A store receipt does not unlock a tier.
- The Admin catalog proxy stays as it is. The app does not call it.
- Checkout and Design Studio WebViews stay on an allowlist. Auth callbacks must come from the storefront `/auth` path.
- Product pages show a size guide, related products, and recently viewed items. Out-of-stock options cannot be selected.
- The cart accepts a discount code on the Shopify permalink and shows the free-shipping threshold from config.
- The Ambassador tab explains the program in the app. The application form stays on the website.
- Checkout refuses to start while offline, out of stock, or holding a bad discount code.
- Reduce motion turns off press scaling, haptics, and stack fades. Touch targets under 44pt gain hit slop.
- Drop-alert permission stays behind the push flag. A token is not requested and is never sent to a server.
- Order history is a Customer Account API scaffold with placeholder shop and client ids. It does not call the network. A payload is ignored until those ids are real and a customer token is present.
- The checkout sheet is a screen-reader modal. The QA notes are in `docs/qa/sweep-2026-12-12.md`.
- Checkout refuses a line with no sellable price, and a second tap does not start a second checkout. The free-shipping note uses muted text until the order qualifies.
- A broken product URL no longer throws in the Juke filter. `/auth` has a return screen that does not show the callback. Membership purchase ignores a store product that is not one of the five ids.
- Tab changes follow Reduce Motion. A product card is one screen-reader button.
- Drop alerts, if the flag is later turned on, keep the Expo token in memory and do not post it. The `expo-notifications` plugin is registered. No APNs or FCM key is in the repo.
- Unused catalog URL, unused type and spacing ramps, and unused glass and glow theme fields are gone. `expo-build-properties`, `react-native-svg`, and `react-native-worklets` stay because the scene plugin, icons, and Reanimated need them.
- The store binary from `9beeef0` has no scene manifest. A new EAS build needs Jamil's approval on the Xcode 27 image. No build was started.
