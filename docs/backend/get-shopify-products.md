# getShopifyProducts should drop Juke merch

Spec only. Do not change the Base44 function from this repository, and do not call Shopify from here.

The app already drops Juke The Movement products in `isJukeMerch` (`lib/jukeCatalog.ts`) after `getShopifyProducts` returns. That client filter stays. This spec is the matching server change so a future build is not the only thing keeping those 24 products out of the shop.

## Function

Name: `getShopifyProducts`

Caller: the mobile app, through Base44. The Shopify Admin token stays on the server. The app never sees it.

Input, unchanged:

- `query`: string, optional search text
- `collection`: string, optional collection name

Output, unchanged: an object with a `products` array. Each product keeps the fields the app already maps (`id`, `handle`, `title`, `description`, `price`, `compareAtPrice`, `image`, `images`, `variants`, `options`, `productType`, `tags`, `vendor`, `url`, `collection`). Do not add SKUs, inventory item ids, or raw on-hand quantities.

## Filter

Remove a product before it is returned when any of these is true. The check is the same one `isJukeMerch` uses:

1. `id`, `handle`, or `title` is one of the 24 rows in `JUKE_PRODUCTS` in `lib/jukeCatalog.ts`. Compare handles and titles case-insensitively.
2. `vendor`, product type, `title`, `handle`, or any tag contains `juke`, case-insensitive.
3. A product URL whose `/products/{handle}` or `/product/{handle}` segment matches a listed handle.

A collection named Juke is not enough. The OTF polo and Petty Profits pieces that once sat in a Juke collection stay in the response.

Apply the filter even when `query` or `collection` is empty. Do not return a placeholder row for a removed product.

## What this does not change

- The app still filters. A server that has not shipped this change cannot put Juke merch back into the shop.
- This function does not write to Shopify.
- Membership, checkout, and the Customer Account API are separate functions.
