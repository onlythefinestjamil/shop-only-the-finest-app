/**
 * Shapes returned by the website's Base44 functions.
 * getShopifyProducts is a thin list. getShopifyCollections and
 * getShopifyProductByHandle carry variants. No Storefront token is read here.
 */

export function unwrapFunctionData(payload: unknown): unknown {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const data = (payload as { data?: unknown }).data;
    if (data !== undefined) return data;
  }
  return payload;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function money(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const record = asRecord(value);
  if (record && 'amount' in record) return money(record.amount);
  return 0;
}

function nodes(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      const record = asRecord(item);
      return record ? [record] : [];
    });
  }
  const record = asRecord(value);
  const edges = record?.edges;
  if (!Array.isArray(edges)) return [];
  return edges.flatMap((edge) => {
    const node = asRecord(edge)?.node;
    const item = asRecord(node);
    return item ? [item] : [];
  });
}

function imagesOf(record: Record<string, unknown>): { url: string; altText: string | null }[] {
  if (typeof record.image === 'string' && record.image.trim()) {
    return [{ url: record.image.trim(), altText: null }];
  }
  return nodes(record.images)
    .map((image) => ({
      url: typeof image.url === 'string' ? image.url : '',
      altText: typeof image.altText === 'string' ? image.altText : null,
    }))
    .filter((image) => image.url.length > 0);
}

function variantsOf(record: Record<string, unknown>): Record<string, unknown>[] {
  const source = Array.isArray(record.variants) ? record.variants : nodes(record.variants);
  return source.flatMap((item) => {
    const variant = asRecord(item);
    if (!variant || typeof variant.id !== 'string' || !variant.id) return [];
    const priceRecord = asRecord(variant.price);
    return [{
      id: variant.id,
      title: typeof variant.title === 'string' ? variant.title : '',
      available: variant.availableForSale !== false && variant.available !== false,
      price: money(priceRecord ?? variant.price),
      selectedOptions: Array.isArray(variant.selectedOptions) ? variant.selectedOptions : [],
    }];
  });
}

function collectionTitle(record: Record<string, unknown>): string {
  if (typeof record.collection === 'string' && record.collection.trim()) return record.collection.trim();
  const first = nodes(record.collections).find((item) => typeof item.title === 'string' && item.title.trim());
  return typeof first?.title === 'string' ? first.title : '';
}

/** One product from either the thin list or a Storefront node. */
export function normalizeBase44Product(value: unknown): Record<string, unknown> | null {
  const record = asRecord(value);
  if (!record || record.error) return null;
  const handle = typeof record.handle === 'string' ? record.handle : '';
  const title = typeof record.title === 'string' ? record.title : '';
  if (!handle && !title) return null;
  const variants = variantsOf(record);
  const price = money(record.price) || money(asRecord(record.priceRange)?.minVariantPrice) || variants[0]?.price as number || 0;
  const images = imagesOf(record);
  return {
    id: record.id ?? handle,
    handle,
    title,
    description: typeof record.description === 'string' ? record.description : '',
    price,
    image: images[0]?.url ?? '',
    images,
    variants,
    options: Array.isArray(record.options) ? record.options : [],
    productType: typeof record.productType === 'string'
      ? record.productType
      : typeof record.category === 'string'
        ? record.category
        : '',
    tags: Array.isArray(record.tags) ? record.tags : [],
    vendor: typeof record.vendor === 'string' ? record.vendor : 'Only The Finest',
    collection: collectionTitle(record),
  };
}

function recordsFrom(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      const product = normalizeBase44Product(item);
      return product ? [product] : [];
    });
  }
  return nodes(value).flatMap((node) => {
    const product = normalizeBase44Product(node);
    return product ? [product] : [];
  });
}

/**
 * Live getShopifyProducts matches the website: `{ edges: [{ node }] }`.
 * A flat `products` array is also accepted. Nested image and variant edges
 * are flattened here. The website shape is not rewritten.
 */
export function catalogRecords(payload: unknown): Record<string, unknown>[] {
  const body = unwrapFunctionData(payload);
  const record = asRecord(body);
  if (!record) return recordsFrom(body);
  if (record.products !== undefined) return recordsFrom(record.products);
  if (record.edges !== undefined) return recordsFrom(record);
  return [];
}

export function productRecord(payload: unknown): Record<string, unknown> | null {
  const body = unwrapFunctionData(payload);
  const record = asRecord(body);
  if (record?.product) return normalizeBase44Product(record.product);
  return normalizeBase44Product(body);
}

export function collectionRecords(payload: unknown): Record<string, unknown>[] {
  const body = unwrapFunctionData(payload);
  const connection = asRecord(body);
  const collections = nodes(connection?.collections ?? connection);
  const products: Record<string, unknown>[] = [];
  for (const collection of collections) {
    const title = typeof collection.title === 'string' ? collection.title : '';
    for (const node of nodes(collection.products)) {
      const product = normalizeBase44Product({ ...node, collection: title });
      if (product) products.push(product);
    }
  }
  return products;
}

/** Prefer the row that has variants. Keep a collection name from either row. */
export function mergeCatalogRecords(list: Record<string, unknown>[], extras: Record<string, unknown>[]): Record<string, unknown>[] {
  const byHandle = new Map<string, Record<string, unknown>>();
  for (const extra of extras) {
    const handle = typeof extra.handle === 'string' ? extra.handle : '';
    if (handle) byHandle.set(handle, extra);
  }
  const seen = new Set<string>();
  const merged = list.map((product) => {
    const handle = typeof product.handle === 'string' ? product.handle : '';
    if (handle) seen.add(handle);
    const extra = handle ? byHandle.get(handle) : undefined;
    if (!extra) return product;
    const listVariants = Array.isArray(product.variants) ? product.variants.length : 0;
    const extraVariants = Array.isArray(extra.variants) ? extra.variants.length : 0;
    const chosen = extraVariants > listVariants ? { ...extra } : { ...product };
    const collection = typeof chosen.collection === 'string' && chosen.collection
      ? chosen.collection
      : typeof (extraVariants > listVariants ? product.collection : extra.collection) === 'string'
        ? String(extraVariants > listVariants ? product.collection : extra.collection)
        : '';
    return { ...chosen, collection };
  });
  for (const extra of extras) {
    const handle = typeof extra.handle === 'string' ? extra.handle : '';
    if (handle && !seen.has(handle)) merged.push(extra);
  }
  return merged;
}
