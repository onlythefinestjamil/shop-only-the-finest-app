import { copy } from './copy';
import { SHOP_COLLECTIONS, type ShopCollection } from './config';
import type { ShopifyProduct } from './shopify';

export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'name';

export function productHaystack(product: Pick<ShopifyProduct, 'productType' | 'collection' | 'title' | 'tags'>): string {
  return [product.productType, product.collection ?? '', product.title, ...product.tags].join(' ').toLowerCase();
}

export function productMatchesCollection(
  product: Pick<ShopifyProduct, 'productType' | 'collection' | 'title' | 'tags'>,
  collection: ShopCollection,
): boolean {
  if (collection.match.length === 0) return false;
  const haystack = productHaystack(product);
  return collection.match.some((needle) => haystack.includes(needle.toLowerCase()));
}

export function filterByCollection(
  products: ShopifyProduct[],
  handle: string | null,
  collections: ShopCollection[] = SHOP_COLLECTIONS,
): ShopifyProduct[] {
  if (!handle || handle === 'all') return products;
  const collection = collections.find((item) => item.handle === handle);
  if (!collection) return [];
  return products.filter((product) => productMatchesCollection(product, collection));
}

function sellablePrice(price: number): number {
  return Number.isFinite(price) ? price : Number.POSITIVE_INFINITY;
}

export function sortProducts(products: ShopifyProduct[], sort: SortKey): ShopifyProduct[] {
  const next = [...products];
  if (sort === 'price-asc') next.sort((a, b) => sellablePrice(a.price) - sellablePrice(b.price));
  if (sort === 'price-desc') next.sort((a, b) => sellablePrice(b.price) - sellablePrice(a.price) || sellablePrice(a.price) - sellablePrice(b.price));
  if (sort === 'name') next.sort((a, b) => a.title.localeCompare(b.title));
  return next;
}

/** Collection tiles for Juke The Movement and Athos merch stay off this shop. */
export function isHiddenCollectionTile(handle: string, title: string): boolean {
  return /juke|athos/i.test(`${handle} ${title}`);
}

/** Configured chips, plus any collection name the live catalog added. */
export function collectionChips(products: ShopifyProduct[]): ShopCollection[] {
  const known = new Set(SHOP_COLLECTIONS.flatMap((item) => [item.handle, item.title.toLowerCase()]));
  const extra = new Map<string, ShopCollection>();
  for (const product of products) {
    const title = (product.collection ?? '').trim();
    if (!title || known.has(title.toLowerCase())) continue;
    const handle = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
    if (!handle || known.has(handle) || extra.has(handle)) continue;
    if (isHiddenCollectionTile(handle, title)) continue;
    extra.set(handle, { handle, title, match: [title.toLowerCase()] });
  }
  return [...SHOP_COLLECTIONS, ...extra.values()].filter((item) => !isHiddenCollectionTile(item.handle, item.title));
}

/** Other products that share a collection or product type. */
export function relatedProducts(products: ShopifyProduct[], current: ShopifyProduct, limit = 6): ShopifyProduct[] {
  const others = products.filter((item) => item.id !== current.id && item.handle !== current.handle);
  const same = others.filter((item) =>
    (current.collection && item.collection === current.collection)
    || (current.productType && item.productType === current.productType),
  );
  return (same.length > 0 ? same : others).slice(0, limit);
}

/** Hero carousel uses the hero collection. Until that tag exists, the first image products stand in. */
export function heroProducts(products: ShopifyProduct[], limit = 5): { products: ShopifyProduct[]; fallback: boolean } {
  const hero = filterByCollection(products, 'hero').filter((product) => product.image);
  if (hero.length > 0) return { products: hero.slice(0, limit), fallback: false };
  return { products: products.filter((product) => product.image).slice(0, limit), fallback: true };
}

export function catalogStatusLabel(input: { configured: boolean; staging: boolean; live: boolean }): string {
  if (!input.configured) return copy.shop.stagingOff;
  if (input.staging) return input.live ? copy.shop.stagingLive : copy.shop.stagingSample;
  return input.live ? copy.shop.live : copy.shop.sample;
}
