/**
 * Athos Peaks stays on its own site. Jamil hid it from shoponlythefinest.com.
 * The app drops any row whose vendor, type, title, handle, collection, or tags
 * contain "athos". This is client-side, on top of what the headless channel publishes.
 */

import type { JukeFields } from './jukeCatalog';

export function isAthosMerch(product: JukeFields): boolean {
  const fields = [
    product.vendor,
    product.productType,
    product.title,
    product.handle,
    product.collection,
    product.url,
    ...(product.tags ?? []),
  ];
  return fields.some((field) => typeof field === 'string' && /athos/i.test(field));
}
