/**
 * Shopify confirmation URLs only.
 * A loose match on "order/" or "/complete" used to clear the cart during checkout.
 */
export function isCheckoutComplete(rawUrl: string): boolean {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }
  const path = url.pathname.replace(/\/+$/, '').toLowerCase();
  return path.endsWith('/thank_you') || path.endsWith('/thank-you');
}
