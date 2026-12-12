/**
 * Membership is in-app purchase. There is no web membership checkout.
 * Jamil left the public Shopify Admin catalog proxy running. This app
 * still does not call it. `leave-as-is` is not an authenticated integration.
 */

export const MEMBERSHIP_CHECKOUT = 'iap' as const;
export const ADMIN_CATALOG_PROXY = 'leave-as-is' as const;
/** Local wishlist only. Base44 has no Favorite entity in this app. */
export const FAVORITES_SYNC = 'local' as const;
/** Orders come from entities.Orders. Carrier links need getOrderTracking. */
export const ORDER_TRACKING = 'scaffold' as const;
/** Drop alerts stay off until Jamil adds APNs/FCM keys. No keys are committed. */
export const PUSH_NOTIFICATIONS = 'off' as const;

export type MembershipCheckoutDecision = typeof MEMBERSHIP_CHECKOUT;
export type AdminCatalogProxyDecision = typeof ADMIN_CATALOG_PROXY;

/** True only for the in-app purchase path. Web checkout is not a membership option. */
export function membershipPurchaseEnabled(): boolean {
  const decision: string = MEMBERSHIP_CHECKOUT;
  return decision === 'iap';
}

/** True only for an authenticated proxy design. `leave-as-is` stays off. */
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
