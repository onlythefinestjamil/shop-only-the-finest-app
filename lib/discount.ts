import { FREE_SHIPPING_THRESHOLD, SHOP_DOMAIN } from './config';

const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;

export function sanitizeDiscountCode(raw: string): string | null {
  const code = raw.trim();
  if (!CODE_PATTERN.test(code)) return null;
  return code;
}

/**
 * Shopify cart permalink. A code uses the storefront /discount path, which
 * applies the code and then opens the cart. The Base44 createCheckout function
 * is also sent `discountCode`, but that deployed function is not confirmed to
 * read it. When it returns a URL, the code is appended as `discount` as well.
 */
export function cartPermalink(
  items: { variantId: string; quantity: number }[],
  code: string | null,
  domain = SHOP_DOMAIN,
): string {
  const cartPath = `/cart/${items.map((item) => `${encodeURIComponent(item.variantId)}:${item.quantity}`).join(',')}`;
  if (!code) return `${domain}${cartPath}`;
  return `${domain}/discount/${encodeURIComponent(code)}?redirect=${encodeURIComponent(cartPath)}`;
}

export function withDiscountQuery(url: string, code: string | null): string {
  if (!code) return url;
  const parsed = new URL(url);
  if (!parsed.searchParams.has('discount')) parsed.searchParams.set('discount', code);
  return parsed.toString();
}

export function shippingQualified(subtotal: number, threshold = FREE_SHIPPING_THRESHOLD): boolean {
  return Math.round(threshold * 100) - Math.round(subtotal * 100) <= 0;
}

export function shippingMessage(subtotal: number, threshold = FREE_SHIPPING_THRESHOLD): string {
  if (shippingQualified(subtotal, threshold)) return 'This order qualifies for free shipping.';
  const remainingCents = Math.round(threshold * 100) - Math.round(subtotal * 100);
  return `Add $${(remainingCents / 100).toFixed(2)} for free shipping.`;
}
