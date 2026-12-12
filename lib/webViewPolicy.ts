/**
 * WebView navigation policy.
 * Top-frame loads stay on an allowlist. Other https pages open in the system
 * browser. javascript:, custom schemes, and credentialed URLs are blocked.
 * The WebView does not receive injected scripts.
 */

export type WebSurface = 'checkout' | 'studio';
export type NavDecision = 'allow' | 'external' | 'block';

const CHECKOUT_SUFFIXES = [
  'shoponlythefinest.com',
  'myshopify.com',
  'shopify.com',
  'shopifyinc.com',
  'shopifycdn.com',
  'shopifycloud.com',
  'shop.app',
  'shopifysvc.com',
  'hcaptcha.com',
  'paypal.com',
  'paypalobjects.com',
  'stripe.com',
  'stripe.network',
];

const STUDIO_SUFFIXES = ['shoponlythefinest.com', 'shopifycdn.com', 'shopify.com'];

export function suffixesFor(surface: WebSurface): string[] {
  return surface === 'checkout' ? CHECKOUT_SUFFIXES : STUDIO_SUFFIXES;
}

export function hostAllowed(hostname: string, suffixes: string[]): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return suffixes.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

export function decideNavigation(
  rawUrl: string,
  options: { surface: WebSurface; isTopFrame?: boolean },
): NavDecision {
  const value = rawUrl.trim();
  if (!value || value === 'about:blank') return 'allow';
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return 'block';
  }
  if (url.protocol !== 'https:' || url.username || url.password) return 'block';
  if (/access_token=/i.test(value)) return 'block';
  if (hostAllowed(url.hostname, suffixesFor(options.surface))) return 'allow';
  if (options.isTopFrame === false) return 'block';
  return 'external';
}
