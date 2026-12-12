/** English copy. Add new user-facing sentences here. */

export const copy = {
  shop: {
    eyebrow: 'ONLY THE FINEST',
    title: 'Wear The Culture',
    subtitle: 'Premium streetwear for those who set the standard.',
    search: 'Search the finest…',
    searchLabel: 'Search products',
    emptyTitle: 'No products found',
    emptyBody: 'Try another search, or look at the Hero collection.',
    seeHero: 'See Hero pieces',
    offline: 'Showing the saved catalog. Checkout and sign-in need a connection, and nothing is queued.',
  },
  cart: {
    offline: 'Checkout needs a connection. Your cart stays on this device.',
    stock: 'An item in your cart is unavailable. Remove it before checkout.',
  },
  welcome: {
    eyebrow: 'ONLY THE FINEST',
    title: 'Wear the culture',
    body: 'Browse the catalog, save pieces on this device, and check out the variant you picked.',
    alerts: 'Drop alerts stay off until notification keys are added. You will not be asked for permission in this version.',
    enter: 'Enter the shop',
  },
  orders: {
    title: 'Order history',
    body: 'Purchases still go through Shopify checkout. This list stays empty until the account service has an Orders entity.',
    tracking: 'Carrier links need a Base44 function named getOrderTracking.',
  },
} as const;
