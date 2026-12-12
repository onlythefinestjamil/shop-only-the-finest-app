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

## Function: getOrderTracking

```
name: getOrderTracking
input: { orderId: string }
output: { trackingNumber: string | null, trackingUrl: string | null, status: string }
auth: the signed-in user must own the order
```

The function should read Shopify fulfillment for that customer's order. It must not accept another user's id. When this exists and returns real rows, set `ORDER_TRACKING` to `live` and the screens can call it. Until then the order screen explains the gap and does not hit the network.
