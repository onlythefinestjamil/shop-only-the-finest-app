/**
 * Catalog and checkout go through the website's Base44 functions.
 * The Storefront token stays on that server. STOREFRONT_DIRECT is off,
 * so this app does not call Shopify with its own token.
 */

import {
  hydrateProduct,
  isAdminCatalogProduct,
  mapAdminProduct,
  variantAvailable,
  type SelectedOption,
} from './catalogMapping';
import { SHOP_DOMAIN } from './config';
import { cartPermalink, sanitizeDiscountCode, withDiscountQuery } from './discount';
import { catalogRecords, collectionRecords, mergeCatalogRecords, productRecord, unwrapFunctionData } from './base44Catalog';
import { guestCheckoutBody } from './guestMode';
import { getBase44Client } from './base44';
import { adminCatalogProxyEnabled, directStorefrontEnabled } from './launchFlags';
import { withRetry } from './retry';
import {
  createStorefrontCheckoutUrl,
  fetchStorefrontCatalog,
  fetchStorefrontProductByHandle,
  isHiddenFromShop,
  storefrontToken,
} from './storefront';
import { parseCheckoutUrl } from './externalParse';
import rawSeedCatalog from './seedCatalog.json';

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
  (product) => !isHiddenFromShop(product),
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
 * Products published to the Only The Finest Headless Storefront channel.
 * Returns null when the public token is missing or the request fails, so the
 * sample catalog can show. Does not call Base44. The website is unchanged.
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

function visibleProducts(records: Record<string, unknown>[]): ShopifyProduct[] {
  return records
    .map((record) => mapServerProduct(record))
    .filter((product) => !isHiddenFromShop(product));
}

export async function fetchProducts(query?: string, collection?: string): Promise<ShopifyProduct[] | null> {
  if (adminCatalogProxyEnabled()) return null;
  if (directStorefrontEnabled()) {
    const token = storefrontToken();
    if (!token) return null;
    try {
      const catalog = await fetchStorefrontCatalog(token);
      const visible = catalog.filter((product) => !isHiddenFromShop(product));
      return visible.length > 0 ? filterCatalog(visible, query, collection) : null;
    } catch {
      return null;
    }
  }
  try {
    const client = getBase44Client();
    const list = await withRetry(() => client.functions.invoke('getShopifyProducts', { query: query ?? '', first: 250 }));
    let records = catalogRecords(list);
    try {
      const collections = await client.functions.invoke('getShopifyCollections', { first: 50 });
      records = mergeCatalogRecords(records, collectionRecords(collections));
    } catch {
      // The thin product list still browses. Variants stay empty until collections respond.
    }
    const visible = visibleProducts(records);
    return visible.length > 0 ? filterCatalog(visible, query, collection) : null;
  } catch {
    return null;
  }
}

export async function fetchProductByHandle(handle: string): Promise<ShopifyProduct | null> {
  if (isHiddenFromShop({ handle })) return null;
  if (directStorefrontEnabled()) {
    const token = storefrontToken();
    if (!token) return null;
    try {
      return await fetchStorefrontProductByHandle(handle, token);
    } catch {
      return null;
    }
  }
  try {
    const result = await getBase44Client().functions.invoke('getShopifyProductByHandle', { handle });
    const record = productRecord(result);
    if (!record) return null;
    const product = mapServerProduct(record);
    return isHiddenFromShop(product) ? null : product;
  } catch {
    return null;
  }
}

/**
 * Checkout through the website's createCheckout function.
 * A refused cart falls back to the storefront permalink.
 * The bare shop homepage is not reported as a checkout.
 */
export async function createCheckoutUrl(
  lineItems: { variantId: string; quantity: number }[],
  discountCode?: string | null,
): Promise<string | null> {
  const items = lineItems.filter((line) => line.variantId && line.quantity > 0);
  if (items.length === 0) return null;
  const code = discountCode ? sanitizeDiscountCode(discountCode) : null;
  if (directStorefrontEnabled()) {
    const token = storefrontToken();
    if (token) {
      try {
        const checkoutUrl = await createStorefrontCheckoutUrl(items, code, token);
        const url = parseCheckoutUrl({ checkoutUrl });
        if (url) return withDiscountQuery(url, code);
      } catch {
        // fall through to the cart permalink
      }
    }
    return cartPermalink(items, code, SHOP_DOMAIN);
  }
  try {
    const result = await withRetry(() => getBase44Client().functions.invoke('createCheckout', guestCheckoutBody(items)));
    const url = parseCheckoutUrl(unwrapFunctionData(result));
    if (url) {
      // Live createCheckout ignores discountCode. A code is applied on the
      // returned URL when that URL accepts it, and checkout still opens when it does not.
      try {
        return withDiscountQuery(url, code);
      } catch {
        return url;
      }
    }
  } catch {
    // The permalink still needs a numeric variant id. The Base44 cart is preferred.
  }
  return cartPermalink(items, code, SHOP_DOMAIN);
}

export const formatPrice = (price: number): string => (Number.isFinite(price) ? `$${price.toFixed(2)}` : '—');

export function priceIsSellable(price: number): boolean {
  return Number.isFinite(price) && price > 0;
}
