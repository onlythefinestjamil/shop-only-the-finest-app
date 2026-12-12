/**
 * Owner decisions this branch does not resolve.
 *
 * membership checkout stays undecided: no StoreKit / Play Billing products,
 * and no web membership checkout.
 * The public Shopify Admin catalog proxy stays undecided: the app does not
 * call it, and this branch does not authenticate or shut that service down.
 */

export const MEMBERSHIP_CHECKOUT = 'undecided' as const;
export const ADMIN_CATALOG_PROXY = 'undecided' as const;
/** Local wishlist only. Base44 has no Favorite entity in this app. */
export const FAVORITES_SYNC = 'local' as const;
/** Orders come from entities.Orders. Carrier links need getOrderTracking. */
export const ORDER_TRACKING = 'scaffold' as const;
/** Drop alerts stay off until Jamil adds APNs/FCM keys. No keys are committed. */
export const PUSH_NOTIFICATIONS = 'off' as const;

export type MembershipCheckoutDecision = typeof MEMBERSHIP_CHECKOUT;
export type AdminCatalogProxyDecision = typeof ADMIN_CATALOG_PROXY;

/** True only after Jamil chooses in-app purchase or web checkout and that path is built. */
export function membershipPurchaseEnabled(): boolean {
  const decision: string = MEMBERSHIP_CHECKOUT;
  return decision === 'iap' || decision === 'web';
}

/** True only after Jamil chooses a safe catalog-proxy design and that path is built. */
export function adminCatalogProxyEnabled(): boolean {
  const decision: string = ADMIN_CATALOG_PROXY;
  return decision === 'authenticated';
}

export function favoritesSyncEnabled(): boolean {
  const decision: string = FAVORITES_SYNC;
  return decision === 'base44';
}

export function orderTrackingReady(): boolean {
  const decision: string = ORDER_TRACKING;
  return decision === 'live';
}

export function pushNotificationsEnabled(): boolean {
  const decision: string = PUSH_NOTIFICATIONS;
  return decision === 'on';
}
