/** English copy. Add new user-facing sentences here. */

export const copy = {
  shop: {
    eyebrow: 'ONLY THE FINEST',
    title: 'Wear The Culture',
    subtitle: 'Premium streetwear for those who set the standard.',
    search: 'Search the finest…',
    searchLabel: 'Search products',
    emptyTitle: 'No products found',
    emptyBody: 'Nothing matches that filter. Show the full catalog to see featured pieces.',
    seeHero: 'Show the catalog',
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
    alertsOptIn: 'Notify me about drops',
  },
  profile: {
    welcome: 'Welcome Back',
    signIn: 'Sign In',
    privacy: 'Privacy and terms',
    ordersTitle: 'Order history is not connected',
    ordersBody: 'The account service has no Orders entity, so this list cannot load. Checkout still works. Carrier tracking needs a getOrderTracking function.',
    ordersLink: 'What is missing',
    light: 'Use light theme',
    dark: 'Use dark theme',
    signOut: 'Sign Out',
    delete: 'Delete Account',
  },
  product: {
    addToCart: 'Add to Cart',
    buyNow: 'Buy Now',
    share: 'Share product',
    notForSale: 'Not for sale',
    unavailable: 'Unavailable',
    soldOut: 'Sold Out',
  },
  crash: {
    title: 'Something went wrong',
    body: 'The shop hit an unexpected error. Your cart is still on this device.',
    retry: 'Try again',
  },
  orders: {
    title: 'Order history',
    body: 'Purchases still go through Shopify checkout. This list stays empty until the account service has an Orders entity.',
    tracking: 'Carrier links need a Base44 function named getOrderTracking.',
  },
} as const;
