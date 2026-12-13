/**
 * Shopify Storefront API access — routed through Base44 server functions.
 *
 * SECURITY: The Shopify Storefront API token (shpat_...) is NEVER placed in
 * client code. The Base44 server holds it and proxies all Shopify calls. The
 * app invokes Base44 server functions, which return product/checkout data.
 *
 * Architecture:
 *   1. App calls base44.functions.invoke('getShopifyProducts', { ... })
 *   2. Base44 server uses the stored Shopify token to query the Storefront API
 *   3. Server returns mapped product data to the app
 *
 * All functions gracefully return null / empty on failure so callers fall back
 * to the seeded catalog. This keeps the app usable offline or before the
 * server functions are deployed.
 */

import { getBase44Client } from './base44';
import {
  hydrateProduct,
  includeInStorefront,
  isAdminCatalogProduct,
  mapAdminProduct,
  variantAvailable,
  type SelectedOption,
} from './catalogMapping';
import { SHOP_DOMAIN } from './config';
import { cartPermalink, sanitizeDiscountCode, withDiscountQuery } from './discount';
import { isJukeMerch } from './jukeCatalog';
import rawSeedCatalog from './seedCatalog.json';
import { adminCatalogProxyEnabled } from './launchFlags';
import { parseCatalogProducts, parseCheckoutUrl } from './externalParse';
import { withRetry } from './retry';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ShopifyVariant {
  id: string;
  title: string;
  available: boolean;
  price: number;
  /** Selected options for this variant, e.g. [{ name: 'Size', value: 'M' }] */
  selectedOptions: { name: string; value: string }[];
}

export interface ShopifyImage {
  url: string;
  altText: string | null;
  width?: number;
  height?: number;
}

export interface ShopifyProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  image: string | null;
  images: ShopifyImage[];
  variants: ShopifyVariant[];
  /** Available option dimensions, e.g. [{ name: 'Size', values: ['S','M','L'] }] */
  options: { name: string; values: string[] }[];
  productType: string;
  tags: string[];
  vendor: string;
  available: boolean;
  url: string;
  collection?: string;
}

export interface ShopifyCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: string | null;
  productCount: number;
  url: string;
}

// ---------------------------------------------------------------------------
// Seeded catalog — used as a fallback and to render instantly before the
// server returns. Mirrors the real OTF storefront collections.
// ---------------------------------------------------------------------------

const BRAND = 'Only The Finest';

const RAW_SEED_PRODUCTS = rawSeedCatalog as unknown as ShopifyProduct[];

export const SEED_PRODUCTS: ShopifyProduct[] = RAW_SEED_PRODUCTS.map((product) => hydrateProduct(product)).filter(
  (product) => !isJukeMerch(product),
);

// ---------------------------------------------------------------------------
// Server function wrappers
// ---------------------------------------------------------------------------

export function readSelectedOptions(value: unknown): SelectedOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const record = item as Record<string, unknown>;
    const name = typeof record.name === 'string' ? record.name : '';
    const optionValue = typeof record.value === 'string' ? record.value : '';
    return name && optionValue ? [{ name, value: optionValue }] : [];
  });
}

export function mapServerProduct(p: Record<string, unknown>): ShopifyProduct {
  if (isAdminCatalogProduct(p)) {
    return hydrateProduct(mapAdminProduct(p, SHOP_DOMAIN, BRAND));
  }
  const handle = typeof p.handle === 'string' ? p.handle : '';
  const options = Array.isArray(p.options)
    ? (p.options as Record<string, unknown>[]).map((o) => ({
        name: String(o.name ?? ''),
        values: Array.isArray(o.values) ? o.values.map(String) : [],
      }))
    : [];
  const variants = Array.isArray(p.variants)
    ? (p.variants as Record<string, unknown>[]).map((v) => ({
        id: String(v.id ?? ''),
        title: String(v.title ?? ''),
        available: variantAvailable(v),
        price: typeof v.price === 'number' ? v.price : Number.parseFloat(String(v.price ?? '0')) || 0,
        selectedOptions: readSelectedOptions(v.selectedOptions),
      }))
    : [];
  const images = Array.isArray(p.images)
    ? (p.images as Record<string, unknown>[]).map((i) => ({
        url: String(i.url ?? i.src ?? ''),
        altText: (i.altText as string | null) ?? (i.alt as string | null) ?? null,
      }))
    : [];
  const rawImage = typeof p.image === 'string' && p.image.trim() ? p.image.trim() : images.find((item) => item.url.trim())?.url ?? null;
  const image = rawImage && rawImage.trim() ? rawImage.trim() : null;
  const compareAt = typeof p.compareAtPrice === 'number'
    ? p.compareAtPrice
    : typeof p.compare_at_price === 'string' || typeof p.compare_at_price === 'number'
      ? Number.parseFloat(String(p.compare_at_price))
      : null;
  return hydrateProduct({
    id: String(p.id ?? ''),
    handle,
    title: String(p.title ?? ''),
    description: String(p.description ?? ''),
    price: typeof p.price === 'number' ? p.price : variants[0]?.price ?? 0,
    compareAtPrice: compareAt != null && Number.isFinite(compareAt) ? compareAt : null,
    image,
    images,
    variants,
    options,
    productType: String(p.productType ?? p.type ?? ''),
    tags: Array.isArray(p.tags) ? p.tags.map(String) : [],
    vendor: String(p.vendor ?? BRAND),
    available: variants.some((variant) => variant.available),
    url: handle ? `${SHOP_DOMAIN}/products/${handle}` : String(p.url ?? SHOP_DOMAIN),
    collection: typeof p.collection === 'string' ? p.collection : '',
  });
}


/**
 * Fetch the product catalog from the Base44 server function getShopifyProducts.
 * Returns null on failure so the caller can show the labeled sample catalog.
 * The public Shopify Admin proxy is not called from the app.
 */
export function filterCatalog(catalog: ShopifyProduct[], query?: string, collection?: string): ShopifyProduct[] {
  let list = catalog;
  const q = (query ?? '').trim().toLowerCase();
  if (q) {
    list = list.filter((p) =>
      p.title.toLowerCase().includes(q) ||
      p.productType.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
  const c = (collection ?? '').trim().toLowerCase();
  if (c) {
    list = list.filter(
      (p) => (p.collection ?? '').toLowerCase() === c || p.productType.toLowerCase().includes(c) || p.tags.some((t) => t.toLowerCase() === c)
    );
  }
  return list;
}

export async function fetchProducts(query?: string, collection?: string): Promise<ShopifyProduct[] | null> {
  if (adminCatalogProxyEnabled()) return null;
  try {
    const result = await withRetry(() => {
      const client = getBase44Client();
      return client.functions.invoke('getShopifyProducts', {
        query: query ?? '',
        collection: collection ?? '',
      });
    });
    const list = parseCatalogProducts(result);
    if (list.length > 0) {
      const visible = list.filter(includeInStorefront);
      if (visible.length === 0) return null;
      return filterCatalog(visible.map(mapServerProduct), query, collection).filter((product) => !isJukeMerch(product));
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Create a Shopify checkout URL via the Base44 server function.
 * Returns null when checkout cannot be started. A storefront cart permalink is
 * used only when real variant ids are present. The bare shop homepage is not
 * reported as a checkout.
 */
export async function createCheckoutUrl(
  lineItems: { variantId: string; quantity: number }[],
  discountCode?: string | null,
): Promise<string | null> {
  const items = lineItems.filter((line) => line.variantId && line.quantity > 0);
  if (items.length === 0) return null;
  const code = discountCode ? sanitizeDiscountCode(discountCode) : null;
  try {
    const result = await withRetry(() => {
      const client = getBase44Client();
      return client.functions.invoke('createCheckout', { lineItems: items, discountCode: code });
    });
    const url = parseCheckoutUrl(result);
    if (url) return withDiscountQuery(url, code);
  } catch {
    // fall through to the cart permalink
  }
  return cartPermalink(items, code, SHOP_DOMAIN);
}

export const formatPrice = (price: number): string => (Number.isFinite(price) ? `$${price.toFixed(2)}` : '—');

export function priceIsSellable(price: number): boolean {
  return Number.isFinite(price) && price > 0;
}
