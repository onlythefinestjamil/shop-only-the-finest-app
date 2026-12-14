/**
 * Deep link and universal link paths.
 * The custom scheme opens every in-app screen. https links open only the
 * storefront paths in docs/site-files. Query strings and fragments are
 * dropped so an auth callback token is never part of the route.
 */

import { socialSignInEnabled } from './launchFlags';
import { safeRouteKey } from './safeUrl';

const STORE_HOSTS = new Set(['shoponlythefinest.com', 'www.shoponlythefinest.com']);
const SCHEME = 'onlythefinest';

/** Screens with no extra id. */
export const STATIC_ROUTES = [
  '/welcome',
  '/shop',
  '/lookbook',
  '/cart',
  '/ambassador',
  '/profile',
  '/favorites',
  '/about',
  '/contact',
  '/design-studio',
  '/faq',
  '/membership',
  '/legal',
  '/orders',
  '/viewer',
  '/collections',
  '/shipping-policy',
  '/return-policy',
  '/refund-policy',
  '/privacy-policy',
  '/terms-of-service',
] as const;

/** https paths Apple and Play should claim. In-app-only screens stay on the custom scheme. */
export const UNIVERSAL_PREFIXES = [
  '/auth',
  '/product',
  '/products',
  '/collections',
  '/cart',
  '/membership',
  '/shipping-policy',
  '/return-policy',
  '/refund-policy',
  '/privacy-policy',
  '/terms-of-service',
] as const;

export function resolveDeepLink(raw: string, socialSignIn = socialSignInEnabled()): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  const custom = url.protocol === `${SCHEME}:`;
  const https = url.protocol === 'https:' && STORE_HOSTS.has(url.hostname.toLowerCase());
  if (!custom && !https) return null;

  let path = decodePath(url.pathname);
  if (path == null) return null;
  if (custom && url.hostname && path === '/') path = `/${url.hostname}`;
  if (path === '/' || path === '/shop') return '/shop';
  if (path === '/auth' || path.startsWith('/auth/')) return socialSignIn ? '/auth' : null;

  const product = path.match(/^\/products?\/([^/]+)$/);
  if (product) {
    const id = safeRouteKey(product[1]);
    return id ? `/product/${id}` : null;
  }
  const collection = path.match(/^\/collections\/([^/]+)$/);
  if (collection) {
    const handle = safeRouteKey(collection[1]);
    return handle ? `/collections/${handle}` : null;
  }
  const order = path.match(/^\/orders\/([^/]+)$/);
  if (order) {
    const id = safeRouteKey(order[1]);
    return id ? `/orders/${id}` : null;
  }
  if ((STATIC_ROUTES as readonly string[]).includes(path)) return path;
  return null;
}

function decodePath(pathname: string): string | null {
  try {
    const path = decodeURIComponent(pathname).replace(/\/+$/, '') || '/';
    if (path.includes('..') || path.includes('\\')) return null;
    return path;
  } catch {
    return null;
  }
}
