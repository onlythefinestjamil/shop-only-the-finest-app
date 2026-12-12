/** Ask the Shopify CDN for a sized image. Other hosts are left unchanged. */
export function shopifyCdnWidth(url: string | null | undefined, width: number): string | null {
  if (!url) return null;
  if (!url.includes('cdn.shopify.com') && !url.includes('/cdn/shop/')) return url;
  try {
    const next = new URL(url);
    next.searchParams.set('width', String(Math.max(1, Math.round(width))));
    return next.toString();
  } catch {
    return url;
  }
}
