# Shop startup and list performance

No iOS simulator ran here, so there is no device millisecond trace. `lib/startup.ts` records milliseconds from module load until the root layout hides the splash after fonts. Development builds log `startup <ms>`. Capture that on the Mac for a real number.

## Lists

Shop, collection, and favorites grids use FlashList with two columns. Off-screen cards are recycled. `ProductCard` is memoized and receives a stable `onOpen`, so a parent render does not rebuild the card when the product object is unchanged.

## Images

`CachedImage` uses `expo-image` with `cachePolicy="memory-disk"` and asks the Shopify CDN for a width: 480 on cards, 360 on lookbook thumbnails, 800 on the product hero. After the catalog resolves, the first 12 photos are prefetched. A failed prefetch does not block the first paint.

## Bundle

Measured on Dec 12, 2026 with `npx expo export --platform ios` from this branch (1,626 modules, entry `node_modules/expo-router/entry.js`). The export was not committed.

| Artifact | Bytes | Command |
|---|---|---|
| Minified JavaScript | 3,616,761 | `npx expo export --platform ios --no-bytecode` |
| Hermes bytecode | 4,785,682 | `npx expo export --platform ios` |

The bytecode is what an iOS release build runs. It is not the App Store binary size. Icon fonts are separate assets. `lib/seedCatalog.json` is 510,976 bytes inside the JavaScript bundle.
