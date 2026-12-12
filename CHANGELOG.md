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
