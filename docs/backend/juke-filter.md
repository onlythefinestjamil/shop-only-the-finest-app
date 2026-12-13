# Juke filter for the catalog functions

Spec only. Do not change Base44 from this repository, and do not call Shopify from here.

App: `69ddebfc0f7c323042ac3a0c` (the production Shop Only The Finest Base44 app).

The phone already drops these products with `isJukeMerch` in `lib/jukeCatalog.ts`. That client filter stays. These two functions should apply the same rule before they return, so a caller that does not use this app still cannot load Juke The Movement merch from this shop.

## Functions

### getShopifyProducts

Input, unchanged:

- `query`: string, optional
- `collection`: string, optional

Output, unchanged: `{ products: [...] }`. Drop matching products from the array. Do not leave a placeholder row. Apply the filter even when `query` and `collection` are empty.

### getShopifyProductByHandle

Input: `{ handle: string }`.

If the handle is one of the 24 below, or the product it loads matches the rule, return no product. Use the function's existing empty result (`null` or `{ product: null }`). Do not return the Juke product with a hidden flag. The app does not call this function today. The filter is still required so a later caller cannot fetch one of these handles directly.

Both functions keep the Shopify token on the server. Do not add SKUs, inventory item ids, or raw on-hand quantities to the payload.

## Rule

Drop the product when any of these is true:

1. Shopify id, handle, or title is one of the 24 rows below. Compare handles and titles without case sensitivity.
2. Vendor, product type, title, handle, or any tag contains `juke`.
3. The product URL's `/products/{handle}` or `/product/{handle}` segment is one of the handles below.

A collection named Juke is not enough. The OTF polo and the Petty Profits pieces that once sat in a Juke collection stay.

## The 24 products

| Shopify id | Handle | Title |
|---|---|---|
| 7442831114390 | juke-hoodie-mens-bomber-jacket-1 | Juke Hoodie Men's Bomber Jacket |
| 7442882265238 | black-logo-hoodie-mens-hoodie | Black Logo Hoodie Men's Hoodie |
| 7442742673558 | juke-hoodie-mens-hoodie | Juke Hoodie Men's Hoodie |
| 6737434935446 | juke-hoodie-womens-hoodie-1 | Juke Hoodie Women's Hoodie |
| 6737438736534 | juke-hoodie-womens-cropped-hoodie | Juke Hoodie Women's Cropped Hoodie |
| 7441841553558 | juke-hoodie-mens-tee | Juke Hoodie Men's Tee |
| 6737420353686 | juke-hoodie-womens-tee | Juke Hoodie Women's Tee |
| 6737439817878 | juke-hoodie-womens-track-pants | Juke Hoodie Women's Track Pants |
| 6737439195286 | juke-hoodie-womens-mini-skirt | Juke Hoodie Women's Mini Skirt |
| 7394683682966 | juke-hoodie-womens-triangle-string-bikini | Juke Hoodie Women's Triangle String Bikini |
| 6737431134358 | juke-logo-hoodie-mens-hoodie | Juke Logo hoodie Men's Hoodie |
| 6737420943510 | juke-logo-hoodie-womens-hoodie | Juke Logo hoodie Women's Hoodie |
| 6737440899222 | juke-hoodie-red-mens-hoodie | juke hoodie red Men's Hoodie |
| 7442882560150 | juke-mc-purp-hoodie-mens-hoodie | Juke MC Purp Hoodie Men's Hoodie |
| 6737431855254 | graffiti-juke-hoodie-mens-hoodie-1 | Only The Finest Graffiti Juke |
| 6737432314006 | graffiti-juke-hoodie-womens-hoodie-1 | Graffiti Juke Hoodie Women's Hoodie |
| 7442743623830 | graffiti-juke-hoodie-mens-joggers-1 | Graffiti Juke Hoodie Men's Joggers |
| 7441840373910 | juke-hoodie-mens-joggers-1 | Juke Hoodie Men's Joggers |
| 7442744967318 | black-graffiti-tee-mens-premium-heavyweight-tee | Black Graffiti Tee Men's Premium Heavyweight Tee |
| 7441843028118 | black-graffiti-tee-mens-premium-heavyweight-sleeveless-hoodie-1 | Black Graffiti Tee Men's Premium Heavyweight Sleeveless Hoodie |
| 7442745786518 | black-graffiti-tee-mens-swim-trunk-1 | Black Graffiti Tee Men's Swim Trunk |
| 7441842798742 | graffiti-blue-mens-tee | Graffiti Juke Blue Men's Tee |
| 7441844109462 | juke-hoodie-mens-swim-trunk | Juke Graffiti Men's Swim Trunk |
| 7442832392342 | black-graffiti-tee-mens-jogger-shorts | Graffiti Black Jogger Shorts |

Five of these titles and handles do not contain the word "juke" (Black Logo Hoodie and the black graffiti blanks). They are excluded by id, handle, and title, not by the word match.

## What this does not change

- The app still filters. A server that has not shipped this change cannot put Juke merch back into the shop.
- These functions do not write to Shopify.
- Membership, checkout, and the Customer Account API are separate.
