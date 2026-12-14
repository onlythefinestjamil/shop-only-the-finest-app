/**
 * Guests can shop and check out. Login is asked only when an action needs
 * the website account. Checkout never sends buyerIdentity.
 */

export type ScreenAccess = 'works as guest' | 'needs login (when used)';

export type GuestAction = 'browse' | 'checkout' | 'membership' | 'orders' | 'account' | 'delete-account';

export const SCREEN_ACCESS: { screen: string; access: ScreenAccess }[] = [
  { screen: 'Home', access: 'works as guest' },
  { screen: 'Shop search', access: 'works as guest' },
  { screen: 'Collections', access: 'works as guest' },
  { screen: 'Collection', access: 'works as guest' },
  { screen: 'Product', access: 'works as guest' },
  { screen: 'Cart', access: 'works as guest' },
  { screen: 'Checkout', access: 'works as guest' },
  { screen: 'Lookbook', access: 'works as guest' },
  { screen: 'Favorites', access: 'works as guest' },
  { screen: 'Ambassador', access: 'works as guest' },
  { screen: 'About', access: 'works as guest' },
  { screen: 'FAQ', access: 'works as guest' },
  { screen: 'Contact', access: 'works as guest' },
  { screen: 'Legal', access: 'works as guest' },
  { screen: 'Shipping', access: 'works as guest' },
  { screen: 'Returns', access: 'works as guest' },
  { screen: 'Refunds', access: 'works as guest' },
  { screen: 'Privacy', access: 'works as guest' },
  { screen: 'Terms', access: 'works as guest' },
  { screen: 'Design Studio', access: 'works as guest' },
  { screen: 'Profile', access: 'works as guest' },
  { screen: 'Membership', access: 'needs login (when used)' },
  { screen: 'Orders', access: 'needs login (when used)' },
  { screen: 'Order', access: 'needs login (when used)' },
  { screen: 'Account deletion', access: 'needs login (when used)' },
];

const RETURN_PATHS = new Set([
  '/shop',
  '/collections',
  '/cart',
  '/lookbook',
  '/favorites',
  '/ambassador',
  '/about',
  '/faq',
  '/contact',
  '/legal',
  '/shipping-policy',
  '/return-policy',
  '/refund-policy',
  '/privacy-policy',
  '/terms-of-service',
  '/design-studio',
  '/profile',
  '/membership',
  '/orders',
]);

/** Launch goes to the shop. Welcome is not a gate. */
export function launchRoute(): '/shop' {
  return '/shop';
}

export function gateGuestAction(action: GuestAction, signedIn: boolean): 'allow' | 'sign-in' {
  if (signedIn || action === 'browse' || action === 'checkout') return 'allow';
  return 'sign-in';
}

/** Base44 createCheckout body for a guest. No buyerIdentity and no email. */
export function guestCheckoutBody(lineItems: { variantId: string; quantity: number }[]): { lineItems: { variantId: string; quantity: number }[] } {
  return {
    lineItems: lineItems
      .filter((line) => line.variantId.trim().length > 0 && line.quantity > 0)
      .map((line) => ({ variantId: line.variantId, quantity: line.quantity })),
  };
}

export function safeGuestReturn(path: string | null | undefined): string | null {
  if (!path || /access_token/i.test(path) || path.includes('..')) return null;
  const clean = path.split('?')[0].split('#')[0];
  if (RETURN_PATHS.has(clean)) return clean;
  if (/^\/orders\/[A-Za-z0-9_-]+$/.test(clean)) return clean;
  if (/^\/product\/[A-Za-z0-9][A-Za-z0-9_-]*$/.test(clean)) return clean;
  if (/^\/collections\/[A-Za-z0-9][A-Za-z0-9_-]*$/.test(clean)) return clean;
  return null;
}
