# App Store listing draft

Replace every `REPLACE_WITH_*` value before submit. This file is not uploaded by EAS.

## Name

Only The Finest

## Subtitle

Premium streetwear

## Promotional text

Limited drops, member culture, and checkout for the pieces on shoponlythefinest.com.

## Description

Only The Finest is the shop for the brand's premium streetwear. Browse the catalog, choose a size and color, and check out the piece you actually selected.

Sign in to see orders. Privacy Policy and Terms are linked in the app, including before you create an account. You can delete an account you created here from Profile, then Privacy and terms.

Membership is the same Stripe subscription as shoponlythefinest.com. On the US storefront the app links out to that checkout. A separate in-app subscription is not charged. Juke The Movement and Athos merch are not in this app.

## Keywords

streetwear,fashion,apparel,drops,limited,shop,clothing

## Support URL

https://REPLACE_WITH_SUPPORT_URL

## Marketing URL

https://REPLACE_WITH_MARKETING_URL

## Privacy policy URL

https://www.shoponlythefinest.com/privacy-policy

## Screenshot shot list

1. Shop home with the catalog grid and search.
2. Product detail with a size and color selected, in stock.
3. Cart with a line item and subtotal.
4. Lookbook.
5. Profile signed out, with Privacy and terms visible.
6. Membership tiers. Subscribe stays disabled until the store products exist.

Capture on a 6.7-inch iPhone and a 12.9-inch iPad. Dark background, no Dev Launcher chrome.

## Privacy nutrition labels

Answer from what the app does today. Do not add tracking.

| Data type | Linked to the user | Used for tracking | Purpose |
|---|---|---|---|
| Email address | Yes | No | App functionality (sign-in) |
| Name | Yes | No | App functionality (account) |
| Purchase history | Yes | No | App functionality (orders, when the Orders entity exists) |
| Product interaction | No | No | Not collected by the app. StoreKit receipts stay on the device until the account service confirms them. |

The app does not use data for tracking. `NSPrivacyTracking` is false. It does not request camera, photos, microphone, location, or contacts.

## Review notes

Physical goods check out through Shopify. Membership is the website's Stripe subscription. The US storefront links out to it. Juke The Movement products are not sold here. Account deletion is under Profile, then Privacy and terms. The app does not request camera, location, photo, microphone, or tracking permission. The privacy manifest is generated from `app.json` `ios.privacyManifests` at prebuild.
