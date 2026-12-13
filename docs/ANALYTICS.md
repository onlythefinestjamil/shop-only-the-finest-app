# Analytics events

The app calls `track` in `lib/analytics.ts`. The default provider records nothing and sends nothing off the device. There is no SDK key, DSN, or vendor account in the repo. When Jamil picks a vendor, replace the provider with `setAnalyticsProvider`. Do not log email, passwords, or access tokens.

| Event | When | Params |
|---|---|---|
| `view_item` | A product screen opens | `item_id`, `item_name`, `price` |
| `add_to_cart` | Add to cart succeeds on a live product | `item_id`, `item_name`, `price` |
| `begin_checkout` | Checkout is about to request a URL | `value` (subtotal dollars), `items` (count) |
| `purchase` | Shopify reaches the thank-you page and the cart clears | `value`, `items` |
| `search` | Shop search is submitted | `length` only. The query text is not sent. |
| `login` | Email or social sign-in succeeds | `method`: `email`, `google`, `apple`, or `facebook` |
| `sign_up` | Email verification completes and the session starts | `method`: `email` |

`purchase` is not an in-app purchase. Membership receipts are not analytics events until `confirmMembershipReceipt` exists.
