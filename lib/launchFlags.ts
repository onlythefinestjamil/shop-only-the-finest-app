/**
 * Membership is the website's Stripe subscription. The app and the website
 * read the same Base44 membershipAccount result. Store billing stays in the
 * repo and does not run: a store subscription would be a second entitlement
 * the website cannot see.
 * Jamil left the public Shopify Admin catalog proxy running. This app
 * still does not call it. `leave-as-is` is not an authenticated integration.
 */

export const MEMBERSHIP_CHECKOUT = 'stripe' as const;
/** Optional non-US store path. Off until a server maps a receipt onto the same member row. */
export const MEMBERSHIP_IAP = 'off' as const;
/** Live Base44 has no confirmMembershipReceipt. The app does not call it. */
export const MEMBERSHIP_RECEIPT = 'off' as const;
/**
 * Native external checkout is limited to a US storefront.
 * Expo web always uses Stripe, the same way the website does.
 */
export const EXTERNAL_MEMBERSHIP_CHECKOUT = 'us' as const;
export const ADMIN_CATALOG_PROXY = 'leave-as-is' as const;
/** Local wishlist only. Base44 has no Favorite entity in this app. */
export const FAVORITES_SYNC = 'local' as const;
/** Orders come from entities.Orders. Carrier links need getOrderTracking. */
export const ORDER_TRACKING = 'scaffold' as const;
/** Drop alerts stay off until Jamil adds APNs/FCM keys. No keys are committed. */
export const PUSH_NOTIFICATIONS = 'off' as const;
/**
 * Direct Storefront calls from the app stay off. The website's Base44
 * functions hold the Storefront token. The app calls those functions.
 */
export const STOREFRONT_DIRECT = 'off' as const;
/**
 * Accounts use the website's Base44 hosted login. Google, Apple, and
 * Facebook buttons stay off: the website source does not list those
 * providers, and Sign in with Apple is not in that repo.
 */
export const SOCIAL_SIGN_IN = 'off' as const;
export const SOCIAL_SIGN_IN_ENV = 'EXPO_PUBLIC_SOCIAL_SIGN_IN';
/**
 * Staging prototype for hero-piece 3D. Off in every build unless
 * EXPO_PUBLIC_HERO_3D is exactly "1" or "true". Production leaves that unset.
 * This does not read or write Shopify.
 */
export const HERO_3D_VIEWER = 'off' as const;
export const HERO_3D_ENV = 'EXPO_PUBLIC_HERO_3D';

export type MembershipCheckoutDecision = typeof MEMBERSHIP_CHECKOUT;
export type AdminCatalogProxyDecision = typeof ADMIN_CATALOG_PROXY;

/** True when membership is the shared Stripe subscription. */
export function membershipPurchaseEnabled(): boolean {
  const decision: string = MEMBERSHIP_CHECKOUT;
  return decision === 'stripe';
}

/** True only when store billing is explicitly on. The default does not sell a second subscription. */
export function membershipIapEnabled(): boolean {
  const decision: string = MEMBERSHIP_IAP;
  return decision === 'on';
}

/** True only if a later build should call confirmMembershipReceipt. That function is not on live. */
export function membershipReceiptEnabled(): boolean {
  const decision: string = MEMBERSHIP_RECEIPT;
  return decision === 'on';
}

/** True only if a later build should call Shopify with a token in the app. */
export function directStorefrontEnabled(): boolean {
  const decision: string = STOREFRONT_DIRECT;
  return decision === 'on';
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

/** True only for the exact Juke env values. Unset, empty, and "yes" stay off. */
export function socialSignInEnvEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const raw = (env[SOCIAL_SIGN_IN_ENV] ?? '').trim().toLowerCase();
  return raw === '1' || raw === 'true';
}

/** Guest launch stays off even if the env var is set. */
export function socialSignInEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const decision: string = SOCIAL_SIGN_IN;
  return decision === 'on' && socialSignInEnvEnabled(env);
}

/**
 * Direct `process.env.EXPO_PUBLIC_HERO_3D` so Expo inlines it.
 * A passed object is for tests and is not inlined.
 */
function readHero3dEnv(env?: Record<string, string | undefined>): string {
  if (env) return env.EXPO_PUBLIC_HERO_3D ?? '';
  return process.env.EXPO_PUBLIC_HERO_3D ?? '';
}

/** True when the constant is on, or when the staging env var is exactly on. */
export function hero3dViewerEnabled(env?: Record<string, string | undefined>): boolean {
  const decision: string = HERO_3D_VIEWER;
  if (decision === 'on') return true;
  if (decision !== 'off') return false;
  const raw = readHero3dEnv(env).trim().toLowerCase();
  return raw === '1' || raw === 'true';
}
