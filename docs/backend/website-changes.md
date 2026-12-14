# Website changes for the reconnected app

Live Base44 app: `69ddebfc0f7c323042ac3a0c` (shoponlythefinest.com).

This file is a spec. Nothing here was applied to Base44, Shopify, Stripe, or the website repo.

Both frontends share this one Base44 app. Every change below keeps the current website working. The app now normalizes the live catalog shape itself.

## What was checked

| Source | What it actually contains |
|---|---|
| Live behavior, via `only-the-finest-app` `src/lib/shopifyService.js` at `621a6e2` | `getShopifyProducts` is read as `data.edges[].node`. Images and variants are `edges[].node`. `createCheckout` is invoked with `{ lineItems }` and the caller uses `response.data`. |
| `fix/launch-2027` function `base44/functions/getShopifyProducts/entry.ts` at `621a6e2` | Returns a flat `{ products: [...] }` and has no `brandExclusions` symbol. |
| `main` at `34a3940` | Old staging copy. Same flat `{ products }` catalog, no `brandExclusions`. Not the baseline for this list. |
| Teammate baseline of the live app | Live `getShopifyProducts` has `brandExclusions` and the access rules `main` lacks. Live `createCheckout` returns `checkoutUrl` and ignores `discountCode`. Live account deletion is `entities.User.delete`. `confirmMembershipReceipt` does not exist. |

Do not deploy `main` or the `621a6e2` catalog function over live. That would drop `brandExclusions` and change the shape the website reads.

## Order parity

The store is `jukethemovement.myshopify.com`. The app and the website both call the live `createCheckout`. The app does not use a second Storefront token (`STOREFRONT_DIRECT` is `off`). The Headless channel id `177611145366` was only the standalone path. It is not a second order pipe.

### Same Shopify order, same channel?

Yes. `createCheckout` at `621a6e2` (`base44/functions/createCheckout/entry.ts`) and the website (`src/pages/Checkout.jsx`) do this:

- Storefront `cartCreate` with `lines` only: variant id and quantity.
- The website also sends `email` and `shippingAddress`. The function accepts them and does not copy them onto the cart. There is no `buyerIdentity`, note, tag, or source name.
- The response is `{ checkoutUrl, success: true }`. Live ignores `discountCode`. The app still opens `checkoutUrl` when the code is absent.
- Shopify creates the order when the shopper pays on that URL. The sales channel is the channel that owns the Storefront token stored on this Base44 app. Both clients use that one token, so the order is the same kind of order, on the same store, with the same channel. There is no app-only tag.

Affiliate attribution (`referral_link`, `discount_code`, or `both` in `shopifyOrderWebhook`) runs on `orders/create` for the shop. It does not depend on which frontend opened the cart, and it is not a Shopify channel tag.

Do not add a tag or a second checkout function that would split app orders from website orders.

### Can a signed-in user see those orders in both places?

Not yet.

- Website `src/pages/MyOrders.jsx` calls `getOrderTracking` with an order number and an email. The `621a6e2` function does not query Shopify. It returns `available: false`. It does not list a customer's orders.
- The app orders screen does not call the network. `ORDER_TRACKING` is `scaffold`. Live has no `Orders` entity (the app recorded a 404). Customer Account API ids are still placeholders, so the app does not call that API either.
- The shared record today is the Shopify order plus the receipt Shopify emails. Neither screen can list it.

Memberships are already shared: `createStripeCheckout` and `membershipAccount` on this Base44 app. Accounts are the same Base44 user. Do not add `confirmMembershipReceipt`.

### What is missing, and stays additive

1. Optional `buyerIdentity` on the existing cart, so the Shopify order is tied to the signed-in email. Change 1b below. Guest checkout stays valid when the email is omitted.
2. A new read function, `listCustomerOrders`, for that same email. Change 1c below. Do not change `getOrderTracking`'s response, and do not add an `Orders` entity. Shopify stays the order record.

## Do not change

These are constraints, not patches.

- **brandExclusions stays** in live `getShopifyProducts`. Removing it shows Juke and Athos merch. It is not in the git copies above. Leave the live block as it is. The app also filters those products after the response.
- **Catalog JSON stays `edges[].node`.** The website's `formatProduct` reads `images.edges[].node`, `variants.edges[].node`, and `priceRange`. The app flattens that in `lib/base44Catalog.ts`.
- **User delete access stays open for the signed-in user.** The app calls `entities.User.delete` and clears the session only after the server accepts it. Tightening that rule breaks deletion. `legacy/web-storefront/base44/proposed-rls/pr-2-not-applied/User.NOT_APPLIED.jsonc` is not applied and must not gain a delete block.
- **`createCheckout` keeps returning `checkoutUrl`.** Do not switch it to another field name. The `621a6e2` copy also rejects a checkout host that is not `*.myshopify.com`. Do not deploy that host check over live: the shop's checkout URL uses the custom domain. Live ignores `discountCode`; the app does not fail checkout when the code is missing from the URL.
- **Do not add `confirmMembershipReceipt`.** Membership is `createStripeCheckout` and `membershipAccount`. The app does not call the missing function.

## Changes, highest risk first

### 1. Stripe return URL — behavior-changing for the return, additive for the website

File: `base44/functions/createStripeCheckout/entry.ts` (live function; the `621a6e2` copy is the closest source).

Before:

```ts
const allowedOrigins = ['https://shoponlythefinest.base44.app', 'https://shoponlythefinest.com'];
const origin = req.headers.get('origin');
const base = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
// success_url: `${base}/membership?session_id={CHECKOUT_SESSION_ID}`
// cancel_url: `${base}/membership`
```

After: keep those two origins and those paths. Also treat `https://www.shoponlythefinest.com` as an allowed origin, and when the request asks for the app return, set:

- success: `https://www.shoponlythefinest.com/membership?session_id={CHECKOUT_SESSION_ID}`
- cancel: `https://www.shoponlythefinest.com/membership`

Stripe cannot use `onlythefinest://` as `success_url`. The https URL is what the app's universal link claims. Choose the app return only from a fixed server-side value, never from a client-supplied URL.

Risk: a wrong success URL strands a payment. The existing website origins must keep returning to `/membership` on the origin that called the function. Do not remove `shoponlythefinest.base44.app` or the apex host.

### 1b. Tie the cart to the signed-in email — additive

File: `base44/functions/createCheckout/entry.ts`

Before: `cartCreate` input is only `lines`. `email` is accepted and dropped. Response stays `{ checkoutUrl, success: true }`.

After: when the caller is signed in and `email` matches that user's email, add `buyerIdentity: { email }` on the same `cartCreate`. If there is no signed-in email, omit `buyerIdentity`. Still return `checkoutUrl`. Do not require `email`. Do not add tags, a source name, or a discount code. The website guest checkout keeps working.

Risk: Shopify can reject a malformed email and then no checkout URL is returned. Match the signed-in account only. Do not take a different email from the body.

### 1c. List that customer's Shopify orders — additive

New file: `base44/functions/listCustomerOrders/entry.ts`

Do not edit the response of `getOrderTracking`. The website form depends on the current body.

The new function requires a signed-in user. It reads Shopify Admin orders on `jukethemovement.myshopify.com` whose email is that user's email. It returns:

```json
{
  "orders": [
    {
      "id": "",
      "order_number": "",
      "total_price": 0,
      "fulfillment_status": "",
      "created_date": "",
      "item_count": 0,
      "tracking_number": null,
      "tracking_url": null
    }
  ]
}
```

Those names match `mapStoreOrder` in this repo's `lib/orders.ts`. Empty `orders` when there are none. Never return another customer's rows. Do not create an `Orders` entity.

The website can call it from My Orders later. The app calls it only after this function exists (`ORDER_TRACKING` stays `scaffold` until then).

Risk: the Admin token needs read access to orders. A bug that queries by a client-supplied email would leak orders. Ignore any email in the body and use the signed-in user only.

### 2. Login return allowlist — additive

Not a function file. Base44's redirect allowlist for app `69ddebfc0f7c323042ac3a0c`.

The website SDK sends people to `{appBaseUrl}/login?from_url=`. The app uses the same path, with:

`from_url=https://www.shoponlythefinest.com/auth?state=<32 hex chars>`

Also allow the apex host `https://shoponlythefinest.com/auth`. The `state` query must still be on the URL when the browser comes back. Base44 rejects a custom scheme (`Invalid redirect domain`); do not add `onlythefinest://auth` as the only return.

Risk: a tighter allowlist than today would break the website's `redirectToLogin`. Add these URLs. Do not remove the website's current `from_url` hosts. If `state` is stripped, the app refuses the token.

### 3. Universal links — additive files on the website host

Files to add in `only-the-finest-app` (they are not in that repo today):

- `public/.well-known/apple-app-site-association`
- `public/.well-known/assetlinks.json`

Before: `https://shoponlythefinest.com/.well-known/apple-app-site-association` answers with empty `details`, and `www` redirects. Apple does not follow that redirect.

After: serve the files in this repo's `docs/site-files/` on both hosts with status 200 and `Content-Type: application/json`. Paths include `/auth`, `/membership`, `/product`, `/products`, `/collections`, and `/cart`. Replace `REPLACE_WITH_APP_SIGNING_SHA256` in assetlinks when the Play fingerprint is known. Do not commit that fingerprint here.

Risk: once the app is installed, those paths can open the app instead of the page. Browsers without the app still get the website. Publishing `/auth` is what lets the hosted login return to the phone.

### 4. Juke collection tile — behavior-changing on that page only

File: `src/components/otf/StaticCollectionsGrid.jsx`

Before, inside `STATIC_COLLECTIONS`:

```js
{ id: 'juke', title: 'Juke The Movement Merch', featured: ['Juke Tee', 'Juke Hoodie', 'Juke Cap'] },
```

After: delete that object. Also delete any tile whose id or title matches `juke` or `athos` in `FeaturedCollections.jsx`, `HomeCollectionsPreview.jsx`, and `CollectionsGrid.jsx` if one is there. Live `brandExclusions` already keeps those products out of `getShopifyProducts`. This only removes the hardcoded heading.

Risk: that heading disappears. Other collections stay. Do not broaden the filter so an OTF product is dropped only because it once sat in a Juke collection.

### 5. Refund window — decided: 10 business days

Jamil set the refund window to 10 business days. This is behavior-changing for `RefundPolicy.jsx` only. `ReturnPolicy.jsx` already says 10 business days and stays as it is.

File: `src/pages/legal/RefundPolicy.jsx`

Before: approved refunds are processed within 5–7 business days, and the late-refund note says 7 business days.

After: match `src/pages/legal/ReturnPolicy.jsx`. Approved refunds are processed to the original payment method within 10 business days. The late-refund note uses 10 business days as well.

The app already says 10 business days on the return page, the refund page, and the FAQ. Do not change the 30-day window for starting a return.

Risk: customers who were told 5–7 business days now have the longer window in writing. The two website pages stop disagreeing.

## Fallback only, not required

Additive field on live `getShopifyProducts`, beside the existing `edges` array the website reads:

```json
{ "edges": [], "productsFlat": [] }
```

`productsFlat` would be the same nodes, already flattened. The website keeps using `edges`. The app does not need this field. Add it only if you want a second shape. Do not replace `edges`.

## Verification checklist

After the live changes, and not before:

1. From the website and from the app, call `createCheckout` with the same variant and quantity. Both responses have `checkoutUrl` on `jukethemovement.myshopify.com` or `shoponlythefinest.com`. Neither response is missing because a discount code was omitted.
2. Pay one test order from each client, or compare the two carts if you do not want two charges. In Shopify Admin the orders are on `jukethemovement.myshopify.com`, on the same sales channel, with no tag that exists only on the app order.
3. Sign in as the email on that order. `listCustomerOrders` returns that order number. It does not return a different customer's order. `getOrderTracking` still answers the website form the way it does today.
4. `membershipAccount` status for that user matches on the website and in the app. No call to `confirmMembershipReceipt`.
5. A signed-in delete still reaches `entities.User.delete`. Juke and Athos products stay out of `getShopifyProducts` (`brandExclusions` still present). The website catalog is still `edges[].node`.
