# Inner Circle receipt confirmation

Shared membership is the website's Stripe subscription (`createStripeCheckout` and `membershipAccount`). `confirmMembershipReceipt` is not on the live Base44 app. `MEMBERSHIP_RECEIPT` is `off`, and the app does not call that function. Store billing below is optional and off (`MEMBERSHIP_IAP`). Product ids are placeholders in `lib/config.ts`:

- `com.onlythefinest.shop.membership.inner_circle`
- `com.onlythefinest.shop.membership.member`
- `com.onlythefinest.shop.membership.certified`
- `com.onlythefinest.shop.membership.legacy`
- `com.onlythefinest.shop.membership.vault`

Those ids are not created in App Store Connect or Play Console yet. Until they are, the store returns no products and the app does not charge anyone.

## Why this is not granted on the device

A store receipt is not proof the app can trust. The phone can show that the store account has a subscription. It must not unlock Inner Circle, member pricing, or any other tier until Base44 says the receipt is valid.

Do not create this function from the app repository. Do not put the Apple shared secret, the App Store Server API key, or the Play service-account JSON in the app.

## Function

Name: `confirmMembershipReceipt`

Caller: the signed-in Base44 user, after StoreKit or Play Billing returns a purchase.

Body:

- `platform`: `ios` or `android`
- `productId`: one of the five ids above
- `transactionId`: StoreKit transaction id, or Play order id
- `receipt`: iOS signed transaction (StoreKit 2 JWS) or Android purchase token

The function:

1. Rejects a missing or unknown `productId`.
2. Verifies the receipt with Apple's App Store Server API or Google Play Developer API. The keys for that call stay on the server.
3. Checks the subscription is active and belongs to this product.
4. Writes an entitlement on the Base44 user: `productId`, `platform`, `expiresAt`, `originalTransactionId`. It does not store the raw receipt in a client-readable field.
5. Returns `{ active: true, productId, expiresAt }` or `{ active: false }`.

Until this function exists, the app finishes the store transaction so Play does not auto-refund it, and still shows the tier as locked.

## App behavior after the function exists

Send the receipt to `confirmMembershipReceipt` before treating the tier as unlocked. If the function returns `active: false` or is missing, keep the lock. Restore purchases calls the same function with the store's current subscription. It does not trust `getActiveSubscriptions` by itself.
