/**
 * Shopify Storefront API for the app only.
 * The website stays on Base44. This module does not call Base44 and does not
 * change website functions.
 *
 * The token must be the public Storefront access token for the
 * "Only The Finest Headless" channel on jukethemovement.myshopify.com.
 * Channel id 177611145366. Set EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN in EAS.
 * Never commit the token.
 */

import { z } from 'zod';
import { hydrateProduct } from './catalogMapping';
import { SHOP_DOMAIN } from './config';
import { isAthosMerch } from './athosCatalog';
import { isJukeMerch } from './jukeCatalog';
import type { ShopifyProduct } from './shopify';

export const STOREFRONT_SHOP = 'jukethemovement.myshopify.com';
export const STOREFRONT_API_VERSION = '2026-10';
export const HEADLESS_CHANNEL_ID = '177611145366';
export const HEADLESS_CHANNEL_NAME = 'Only The Finest Headless';
export const STOREFRONT_TOKEN_ENV = 'EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN';

const PRODUCT_FIELDS = `
  id
  handle
  title
  description
  vendor
  productType
  tags
  featuredImage { url altText }
  images(first: 8) { nodes { url altText } }
  options { name values }
  priceRange { minVariantPrice { amount } }
  variants(first: 100) {
    nodes {
      id
      title
      availableForSale
      price { amount }
      selectedOptions { name value }
    }
  }
`;

const CATALOG_QUERY = `
  query Catalog($cursor: String) {
    products(first: 50, after: $cursor) {
      pageInfo { hasNextPage endCursor }
      nodes { ${PRODUCT_FIELDS} }
    }
  }
`;

const BY_HANDLE_QUERY = `
  query ProductByHandle($handle: String!) {
    product(handle: $handle) { ${PRODUCT_FIELDS} }
  }
`;

const CART_MUTATION = `
  mutation CartCreate($lines: [CartLineInput!]!, $discountCodes: [String!]) {
    cartCreate(input: { lines: $lines, discountCodes: $discountCodes }) {
      cart { checkoutUrl }
      userErrors { message }
    }
  }
`;

const nodeSchema = z.object({
  id: z.string(),
  handle: z.string(),
  title: z.string(),
  description: z.string().optional().nullable(),
  vendor: z.string().optional().nullable(),
  productType: z.string().optional().nullable(),
  tags: z.array(z.string()).optional().default([]),
  featuredImage: z.object({ url: z.string().optional().nullable(), altText: z.string().optional().nullable() }).nullable().optional(),
  images: z.object({ nodes: z.array(z.object({ url: z.string().optional().nullable(), altText: z.string().optional().nullable() })).optional() }).optional(),
  options: z.array(z.object({ name: z.string().optional().nullable(), values: z.array(z.string()).optional() })).optional().default([]),
  priceRange: z.object({ minVariantPrice: z.object({ amount: z.string() }).optional() }).optional(),
  variants: z.object({
    nodes: z.array(z.object({
      id: z.string(),
      title: z.string().optional().nullable(),
      availableForSale: z.boolean().optional(),
      price: z.object({ amount: z.string() }).optional(),
      selectedOptions: z.array(z.object({ name: z.string(), value: z.string() })).optional().default([]),
    })).optional().default([]),
  }).optional(),
}).passthrough();

export function storefrontToken(env: Record<string, string | undefined> = process.env): string | null {
  const token = (env[STOREFRONT_TOKEN_ENV] ?? '').trim();
  if (!token || token.startsWith('REPLACE_')) return null;
  return token;
}

export function storefrontEndpoint(shop = STOREFRONT_SHOP, version = STOREFRONT_API_VERSION): string {
  return `https://${shop}/api/${version}/graphql.json`;
}

export function toVariantGid(id: string): string | null {
  const value = id.trim();
  if (!value) return null;
  if (value.startsWith('gid://shopify/ProductVariant/')) return value;
  if (/^\d+$/.test(value)) return `gid://shopify/ProductVariant/${value}`;
  return null;
}

export function isHiddenFromShop(product: Parameters<typeof isJukeMerch>[0]): boolean {
  return isJukeMerch(product) || isAthosMerch(product);
}

function money(amount: string | undefined): number {
  const parsed = amount == null ? Number.NaN : Number(amount);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function mapStorefrontProduct(value: unknown): ShopifyProduct | null {
  const parsed = nodeSchema.safeParse(value);
  if (!parsed.success) return null;
  const node = parsed.data;
  const images = (node.images?.nodes ?? [])
    .map((image) => ({ url: (image.url ?? '').trim(), altText: image.altText ?? null }))
    .filter((image) => image.url.length > 0);
  const featured = (node.featuredImage?.url ?? '').trim();
  const image = featured || images[0]?.url || null;
  const variants = (node.variants?.nodes ?? []).map((variant) => ({
    id: variant.id,
    title: variant.title ?? '',
    available: variant.availableForSale !== false,
    price: money(variant.price?.amount),
    selectedOptions: variant.selectedOptions ?? [],
  }));
  const product = hydrateProduct({
    id: node.id,
    handle: node.handle,
    title: node.title,
    description: node.description ?? '',
    price: money(node.priceRange?.minVariantPrice?.amount) || variants[0]?.price || 0,
    compareAtPrice: null,
    image,
    images,
    variants,
    options: (node.options ?? []).map((option) => ({ name: option.name ?? '', values: option.values ?? [] })),
    productType: node.productType ?? '',
    tags: node.tags ?? [],
    vendor: node.vendor ?? 'Only The Finest',
    available: variants.some((variant) => variant.available),
    url: `${SHOP_DOMAIN}/products/${node.handle}`,
    collection: '',
  });
  return isHiddenFromShop(product) ? null : product;
}

export function mapStorefrontCatalog(payload: unknown): ShopifyProduct[] {
  if (!payload || typeof payload !== 'object') return [];
  const nodes = (payload as { data?: { products?: { nodes?: unknown[] } } }).data?.products?.nodes;
  if (!Array.isArray(nodes)) return [];
  return nodes.flatMap((node) => {
    const product = mapStorefrontProduct(node);
    return product ? [product] : [];
  });
}

export function mapStorefrontProductByHandle(payload: unknown): ShopifyProduct | null {
  if (!payload || typeof payload !== 'object') return null;
  return mapStorefrontProduct((payload as { data?: { product?: unknown } }).data?.product);
}

export function readCheckoutUrl(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const cart = (payload as { data?: { cartCreate?: { cart?: { checkoutUrl?: unknown }; userErrors?: { message?: string }[] } } }).data?.cartCreate;
  if (!cart || (cart.userErrors?.length ?? 0) > 0) return null;
  return typeof cart.cart?.checkoutUrl === 'string' ? cart.cart.checkoutUrl : null;
}

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ json: () => Promise<unknown> }>;

async function storefrontQuery(query: string, variables: Record<string, unknown>, token: string, fetchImpl: FetchLike = fetch): Promise<unknown> {
  const response = await fetchImpl(storefrontEndpoint(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': token,
    },
    body: JSON.stringify({ query, variables }),
  });
  return response.json();
}

export async function fetchStorefrontCatalog(token: string, fetchImpl?: FetchLike): Promise<ShopifyProduct[]> {
  const products: ShopifyProduct[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 20; page += 1) {
    const payload = await storefrontQuery(CATALOG_QUERY, { cursor }, token, fetchImpl);
    const connection = (payload as { data?: { products?: { pageInfo?: { hasNextPage?: boolean; endCursor?: string | null }; nodes?: unknown[] } } }).data?.products;
    products.push(...mapStorefrontCatalog({ data: { products: { nodes: connection?.nodes ?? [] } } }));
    if (!connection?.pageInfo?.hasNextPage || !connection.pageInfo.endCursor) break;
    cursor = connection.pageInfo.endCursor;
  }
  return products;
}

export async function fetchStorefrontProductByHandle(handle: string, token: string, fetchImpl?: FetchLike): Promise<ShopifyProduct | null> {
  const payload = await storefrontQuery(BY_HANDLE_QUERY, { handle }, token, fetchImpl);
  return mapStorefrontProductByHandle(payload);
}

export async function createStorefrontCheckoutUrl(
  lines: { variantId: string; quantity: number }[],
  discountCode: string | null,
  token: string,
  fetchImpl?: FetchLike,
): Promise<string | null> {
  const cartLines = lines.flatMap((line) => {
    const merchandiseId = toVariantGid(line.variantId);
    if (!merchandiseId || line.quantity <= 0) return [];
    return [{ merchandiseId, quantity: line.quantity }];
  });
  if (cartLines.length === 0) return null;
  const payload = await storefrontQuery(CART_MUTATION, {
    lines: cartLines,
    discountCodes: discountCode ? [discountCode] : [],
  }, token, fetchImpl);
  return readCheckoutUrl(payload);
}
