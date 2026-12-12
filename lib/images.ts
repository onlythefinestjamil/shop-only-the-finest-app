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

/** Warm the first screen of photos. Failures are ignored so startup is not blocked. */
export function prefetchProductImages(urls: (string | null | undefined)[], width = 480, limit = 12): string[] {
  const sized = urls
    .map((url) => shopifyCdnWidth(url, width))
    .filter((url): url is string => Boolean(url))
    .slice(0, limit);
  if (sized.length === 0) return sized;
  import('expo-image')
    .then(({ Image }) => Image.prefetch(sized, 'memory-disk'))
    .catch(() => {});
  return sized;
}
