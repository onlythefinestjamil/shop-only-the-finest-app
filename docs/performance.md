# Shop startup and list performance

No iOS simulator ran here, so there is no device millisecond trace. `lib/startup.ts` records milliseconds from module load until the root layout hides the splash after fonts. Development builds log `startup <ms>`. Capture that on the Mac for a real number.

## Lists

Shop, collection, and favorites grids use FlashList with two columns. Off-screen cards are recycled. `ProductCard` is memoized and receives a stable `onOpen`, so a parent render does not rebuild the card when the product object is unchanged.

## Images

`CachedImage` uses `expo-image` with `cachePolicy="memory-disk"` and asks the Shopify CDN for a width: 480 on cards, 360 on lookbook thumbnails, 800 on the product hero. After the catalog resolves, the first 12 photos are prefetched. A failed prefetch does not block the first paint.

## Bundle

A Metro export was not run. The largest catalog file in the repo is `lib/seedCatalog.json` at 510,976 bytes (92 products after the Juke list was removed). Do not treat that number as the App Store binary size.
