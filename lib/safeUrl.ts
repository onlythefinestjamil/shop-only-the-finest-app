/** Image and route checks for deep links. Tokens and arbitrary pages stay out. */

const IMAGE_SUFFIXES = ['cdn.shopify.com', 'shopifycdn.com', 'shoponlythefinest.com'];

function hostAllowed(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return IMAGE_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

export function safeImageUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  if (!hostAllowed(url.hostname)) return null;
  return url.toString();
}

const STORE_HOSTS = new Set(['shoponlythefinest.com', 'www.shoponlythefinest.com']);

/** Product pages on the storefront only. Other hosts stay closed. */
export function safeStoreUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  if (!STORE_HOSTS.has(url.hostname.toLowerCase())) return null;
  return url.toString();
}

/** Lookbook titles stay readable and drop characters that are not part of a name. */
export function viewerTitle(raw: string | undefined): string {
  const cleaned = (raw ?? '').replace(/[^\w .,'’&+\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  return cleaned || 'Lookbook';
}

/** Product and collection route keys are handles or numeric Shopify ids. */
export function safeRouteKey(raw: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^[A-Za-z0-9][A-Za-z0-9-]{0,160}$/.test(value)) return null;
  return value;
}
