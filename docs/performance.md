# Shop startup and list performance

No iOS simulator ran in this environment, so there is no device millisecond trace. The change is structural.

## Before

Shop mounted every product card inside one `ScrollView`. The seed is 116 products, so the first paint built the full grid. Images used the original Shopify CDN url with no width.

## After

Shop renders the grid with FlashList (`numColumns: 2`), so off-screen cards are recycled. `CachedImage` asks `cdn.shopify.com` for `width=480` on cards and `width=800` elsewhere. `ProductCard` is memoized. Root layout logs `startup <ms>` in development from the moment `lib/startup.ts` loads until fonts are ready. Capture that log on Jamil's Mac for a real before/after number.
