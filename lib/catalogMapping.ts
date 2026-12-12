/**
 * Pure catalog rules shared by the Shopify mappers and the product screen.
 * Kept free of React Native and the Base44 SDK so the critical paths can be tested in Node.
 */

export type OptionDef = { name: string; values: string[] };
export type SelectedOption = { name: string; value: string };

export type MappedVariant = {
  id: string;
  title: string;
  available: boolean;
  price: number;
  selectedOptions: SelectedOption[];
};

export type MappedProduct = {
  id: string;
  handle: string;
  title: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  images: { url: string; altText: string | null; width?: number; height?: number }[];
  variants: MappedVariant[];
  options: OptionDef[];
  productType: string;
  tags: string[];
  vendor: string;
  available: boolean;
  url: string;
  collection: string;
};

/** Admin variants with untracked inventory are sellable. Tracked stock uses quantity and inventory policy. */
export function variantAvailable(variant: Record<string, unknown>): boolean {
  const management = variant.inventory_management;
  const tracked = management != null && String(management).trim() !== '';

  if ('inventory_management' in variant || 'inventory_quantity' in variant || 'inventory_policy' in variant) {
    if (!tracked) return true;
    if (String(variant.inventory_policy ?? '') === 'continue') return true;
    const qty = typeof variant.inventory_quantity === 'number' ? variant.inventory_quantity : 0;
    return qty > 0;
  }

  if (typeof variant.available === 'boolean') return variant.available;
  return true;
}

export function compareAtPriceFromAdmin(variant: Record<string, unknown>): number | null {
  const raw = variant.compare_at_price ?? variant.compareAtPrice;
  if (raw == null || raw === '') return null;
  const value = typeof raw === 'number' ? raw : Number.parseFloat(String(raw));
  return Number.isFinite(value) ? value : null;
}

/**
 * Fill selected options from a variant title.
 * Option values are matched longest-first so "Black / Volt" is not split on the slash.
 * Returns [] when the title cannot be aligned to every option — callers must not guess a variant.
 */
export function deriveSelectedOptions(title: string, options: OptionDef[]): SelectedOption[] {
  if (!title.trim() || options.length === 0) return [];
  let rest = title.trim();
  const selected: SelectedOption[] = [];

  for (let index = 0; index < options.length; index += 1) {
    const option = options[index];
    const isLast = index === options.length - 1;
    const values = [...option.values].filter(Boolean).sort((a, b) => b.length - a.length);
    const match = values.find((value) => {
      const lowerRest = rest.toLowerCase();
      const lowerValue = value.toLowerCase();
      if (lowerRest === lowerValue) return true;
      if (isLast) return false;
      return lowerRest.startsWith(`${lowerValue} / `) || lowerRest.startsWith(`${lowerValue}/`);
    });
    if (!match) return [];
    selected.push({ name: option.name, value: match });
    if (rest.toLowerCase() === match.toLowerCase()) {
      rest = '';
    } else {
      rest = rest.slice(match.length).replace(/^\s*\/\s*/, '');
    }
  }

  return rest.trim() ? [] : selected;
}

export function hydrateProductOptions<T extends { title: string; selectedOptions: SelectedOption[] }>(
  variant: T,
  options: OptionDef[],
): T {
  if (variant.selectedOptions.length > 0) return variant;
  const derived = deriveSelectedOptions(variant.title, options);
  if (derived.length === 0) return variant;
  return { ...variant, selectedOptions: derived };
}

export function hydrateProduct<
  P extends { options: OptionDef[]; variants: { title: string; selectedOptions: SelectedOption[] }[] },
>(product: P): P {
  return {
    ...product,
    variants: product.variants.map((variant) => hydrateProductOptions(variant, product.options)),
  };
}

/**
 * Resolve the variant the shopper selected.
 * An empty selectedOptions list does not match (Array.every on [] is true and used to buy variant 0).
 * No match returns null instead of the first variant.
 */
export function findVariantForSelection<T extends { selectedOptions: SelectedOption[] }>(
  variants: T[],
  optionNames: string[],
  selected: Record<string, string>,
): T | null {
  if (variants.length === 0) return null;
  const names = optionNames.filter(Boolean);
  if (names.length === 0) return variants.length === 1 ? variants[0] : null;
  return (
    variants.find((variant) => {
      if (variant.selectedOptions.length === 0) return false;
      return names.every((name) => {
        const wanted = selected[name];
        if (!wanted) return false;
        return variant.selectedOptions.some((option) => option.name === name && option.value === wanted);
      });
    }) ?? null
  );
}

/** Shopify Admin rows: only active, published products belong on the storefront. */
export function isStorefrontAdminProduct(product: Record<string, unknown>): boolean {
  const status = typeof product.status === 'string' ? product.status.toLowerCase() : '';
  if (status === 'draft' || status === 'archived') return false;
  if (product.published_at == null || product.published_at === '') return false;
  return status === '' || status === 'active';
}

export function isAdminCatalogProduct(product: Record<string, unknown>): boolean {
  if ('body_html' in product || 'product_type' in product) return true;
  if (!Array.isArray(product.variants)) return false;
  return product.variants.some((variant) => {
    if (!variant || typeof variant !== 'object') return false;
    const record = variant as Record<string, unknown>;
    return 'inventory_management' in record || 'inventory_quantity' in record || 'option1' in record;
  });
}

export function includeInStorefront(product: Record<string, unknown>): boolean {
  if (!isAdminCatalogProduct(product)) return true;
  return isStorefrontAdminProduct(product);
}

export type StockLabel = 'IN STOCK' | 'SOLD OUT' | 'NOT FOR SALE' | 'UNAVAILABLE';

/** Sample rows are not live stock. A missing variant is not the same as a tracked zero. */
export function catalogStockLabel(live: boolean, variant: { available: boolean } | null): StockLabel {
  if (!live) return 'NOT FOR SALE';
  if (!variant) return 'UNAVAILABLE';
  return variant.available ? 'IN STOCK' : 'SOLD OUT';
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function readOptionValues(option: Record<string, unknown> | undefined): string[] {
  if (!option || !Array.isArray(option.values)) return [];
  return option.values.map(String);
}

/** Map a Shopify Admin product. Inventory ids, SKUs, and raw quantities are not copied onto the result. */
export function mapAdminProduct(product: Record<string, unknown>, shopDomain: string, brand: string): MappedProduct {
  const handle = typeof product.handle === 'string' ? product.handle : '';
  const rawVariants = (Array.isArray(product.variants) ? product.variants : []) as Record<string, unknown>[];
  const rawOptions = (Array.isArray(product.options) ? product.options : []) as Record<string, unknown>[];
  const rawImages = (Array.isArray(product.images) ? product.images : []) as Record<string, unknown>[];
  const optionNames = rawOptions.map((option) => String(option.name ?? ''));

  const images = rawImages.map((image) => ({
    url: String(image.src ?? ''),
    altText: (image.alt as string | null) ?? null,
    width: typeof image.width === 'number' ? image.width : undefined,
    height: typeof image.height === 'number' ? image.height : undefined,
  }));

  const variants: MappedVariant[] = rawVariants.map((variant) => {
    const optionValues = [variant.option1, variant.option2, variant.option3].map((value) =>
      value == null ? null : String(value),
    );
    const selectedOptions = optionNames
      .map((name, index) => ({ name, value: optionValues[index] ?? '' }))
      .filter((option) => option.name && option.value);
    return {
      id: String(variant.id ?? ''),
      title: String(variant.title ?? ''),
      available: variantAvailable(variant),
      price: Number.parseFloat(String(variant.price ?? '0')) || 0,
      selectedOptions,
    };
  });

  const hydrated = variants.map((variant) => hydrateProductOptions(variant, optionNames.map((name, index) => ({
    name,
    values: readOptionValues(rawOptions[index]),
  }))));

  const firstAvailable = hydrated.find((variant) => variant.available) ?? hydrated[0];
  const compareSource = rawVariants[hydrated.indexOf(firstAvailable)] ?? rawVariants[0];
  const rawTags = product.tags;
  const tags = Array.isArray(rawTags)
    ? rawTags.map(String)
    : typeof rawTags === 'string' && rawTags
      ? rawTags.split(',').map((tag) => tag.trim()).filter(Boolean)
      : [];
  const bodyHtml = typeof product.body_html === 'string' ? product.body_html : '';
  const productType = typeof product.product_type === 'string' ? product.product_type : '';

  return {
    id: String(product.id ?? ''),
    handle,
    title: String(product.title ?? ''),
    description: bodyHtml ? stripHtml(bodyHtml) : '',
    price: firstAvailable?.price ?? 0,
    compareAtPrice: compareSource ? compareAtPriceFromAdmin(compareSource) : null,
    image: images[0]?.url ?? null,
    images,
    variants: hydrated,
    options: optionNames.map((name, index) => ({ name, values: readOptionValues(rawOptions[index]) })),
    productType,
    tags,
    vendor: typeof product.vendor === 'string' && product.vendor ? product.vendor : brand,
    available: hydrated.some((variant) => variant.available),
    url: handle ? `${shopDomain}/products/${handle}` : shopDomain,
    collection: productType,
  };
}
