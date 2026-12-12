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
