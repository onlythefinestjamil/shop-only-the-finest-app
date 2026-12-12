# Orders entity and tracking function

The live Base44 app returns 404 `Entity schema Orders not found`. The mobile app does not call `entities.Orders` while `ORDER_TRACKING` in `lib/launchFlags.ts` is `scaffold`. Do not create this entity from the app repo.

## Entity: Orders

Suggested fields, all optional except `id`:

| Field | Type | Notes |
|---|---|---|
| `id` | string | Base44 id |
| `order_number` | string | Shopper-facing number |
| `total_price` | number | Dollars |
| `fulfillment_status` | string | `Processing`, `shipped`, `delivered` |
| `created_date` | string | ISO date |
| `item_count` | number | |
| `tracking_number` | string | Carrier id, when known |
| `tracking_url` | string | https link, when known |
| `user` | relation | The signed-in user, so list is not global |

The app mapper is `mapStoreOrder` in `lib/orders.ts`. It already reads those names.

## Customer Account API

The screen is shaped for Shopify's Customer Account API, not a Base44 list call. Placeholders live in the environment, not as secrets:

- `EXPO_PUBLIC_SHOPIFY_CUSTOMER_ACCOUNT_SHOP_ID` = `REPLACE_WITH_SHOPIFY_CUSTOMER_ACCOUNT_SHOP_ID`
- `EXPO_PUBLIC_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID` = `REPLACE_WITH_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID`

While either value is still the placeholder, `resolveCustomerAccount` is not configured and `customerOrdersResult` returns no rows, even if a payload is passed in. After both ids are real and a customer access token is present, the same function maps `customer.orders.nodes` through `mapCustomerAccountOrders`. Without that payload it stays empty with reason `not-connected`. The GraphQL URL, once configured, is `https://shopify.com/{shopId}/account/customer/api/2025-10/graphql`. The app does not send that query. It must not call `entities.Orders`. The mapper reads `id`, `name`, `totalPrice.amount`, `processedAt`, and `lineItems.nodes` into the same `StoreOrder` shape. The orders screen renders those rows and does not fetch.

## Function: getOrderTracking

```
name: getOrderTracking
input: { orderId: string }
output: { trackingNumber: string | null, trackingUrl: string | null, status: string }
auth: the signed-in user must own the order
```

The function should read Shopify fulfillment for that customer's order. It must not accept another user's id. When this exists and returns real rows, set `ORDER_TRACKING` to `live` and the screens can call it. Until then the order screen explains the gap and does not hit the network.
