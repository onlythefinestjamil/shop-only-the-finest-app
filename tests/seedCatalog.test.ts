import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findVariantForSelection } from '../lib/catalogMapping';
import { SEED_PRODUCTS } from '../lib/shopify';

test('seed variants recover selectedOptions and do not match a different variant', () => {
  assert.ok(SEED_PRODUCTS.length > 0);
  for (const product of SEED_PRODUCTS) {
    const expected = product.options.reduce((count, option) => count * Math.max(option.values.length, 1), product.options.length ? 1 : 0);
    if (expected > 12) {
      assert.notEqual(product.variants.length, 12, `${product.handle} is still capped at 12 variants`);
    }
    const names = product.options.map((option) => option.name);
    for (const variant of product.variants) {
      if (names.length === 0) continue;
      assert.ok(variant.selectedOptions.length > 0, `${product.handle} ${variant.title}`);
      const selected = Object.fromEntries(variant.selectedOptions.map((option) => [option.name, option.value]));
      const found = findVariantForSelection(product.variants, names, selected);
      assert.equal(found?.id, variant.id, `${product.handle} ${variant.title}`);
    }
  }
});
