import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  catalogStockLabel,
  compareAtPriceFromAdmin,
  deriveSelectedOptions,
  findVariantForSelection,
  hydrateProduct,
  includeInStorefront,
  mapAdminProduct,
  variantAvailable,
} from '../lib/catalogMapping';

const SHOP = 'https://www.shoponlythefinest.com';

test('untracked inventory is in stock even when quantity is zero', () => {
  assert.equal(
    variantAvailable({ inventory_management: null, inventory_policy: 'deny', inventory_quantity: 0 }),
    true,
  );
  assert.equal(variantAvailable({ inventory_management: '', inventory_quantity: 0, inventory_policy: 'deny' }), true);
});

test('tracked inventory follows quantity and the continue policy', () => {
  assert.equal(
    variantAvailable({ inventory_management: 'shopify', inventory_policy: 'deny', inventory_quantity: 0 }),
    false,
  );
  assert.equal(
    variantAvailable({ inventory_management: 'shopify', inventory_policy: 'continue', inventory_quantity: 0 }),
    true,
  );
  assert.equal(
    variantAvailable({ inventory_management: 'shopify', inventory_policy: 'deny', inventory_quantity: 4 }),
    true,
  );
});

test('storefront availability is used when admin inventory fields are absent', () => {
  assert.equal(variantAvailable({ available: false }), false);
  assert.equal(variantAvailable({ available: true }), true);
});

test('admin mapper keeps untracked variants in stock, keeps compare-at, and drops admin-only fields', () => {
  const mapped = mapAdminProduct(
    {
      id: 1,
      handle: 'tee',
      title: 'Tee',
      body_html: '<p>Soft &amp; heavy</p>',
      product_type: 'T-Shirt',
      vendor: 'OTF',
      status: 'active',
      published_at: '2026-01-01',
      tags: 'drop,core',
      options: [{ name: 'Size', values: ['S', 'M'] }],
      images: [{ src: 'https://cdn.example/tee.jpg', alt: 'Tee' }],
      variants: [
        {
          id: 10,
          title: 'S',
          price: '40.00',
          compare_at_price: '55.00',
          sku: 'SECRET-SKU',
          inventory_item_id: 999,
          inventory_management: null,
          inventory_policy: 'deny',
          inventory_quantity: 0,
          option1: 'S',
        },
      ],
    },
    SHOP,
    'Only The Finest',
  );

  assert.equal(mapped.variants[0].available, true);
  assert.equal(mapped.available, true);
  assert.equal(mapped.compareAtPrice, 55);
  assert.equal(mapped.description, 'Soft & heavy');
  assert.deepEqual(mapped.variants[0].selectedOptions, [{ name: 'Size', value: 'S' }]);
  assert.equal('sku' in mapped.variants[0], false);
  assert.equal(JSON.stringify(mapped).includes('SECRET-SKU'), false);
  assert.equal(JSON.stringify(mapped).includes('inventory_item_id'), false);
});

test('draft and archived admin products are excluded; active published products stay', () => {
  assert.equal(includeInStorefront({ status: 'draft', published_at: '2026-01-01', body_html: '' }), false);
  assert.equal(includeInStorefront({ status: 'archived', published_at: '2026-01-01', product_type: 'Hat' }), false);
  assert.equal(includeInStorefront({ status: 'active', published_at: null, body_html: '' }), false);
  assert.equal(includeInStorefront({ status: 'active', published_at: '2026-01-01', body_html: '' }), true);
  assert.equal(includeInStorefront({ title: 'Storefront shape', variants: [{ available: true }] }), true);
});

test('slash-containing option values are recovered from the variant title', () => {
  const options = [
    { name: 'Size', values: ['XS', 'S', 'M'] },
    { name: 'Colorway', values: ['Black / Volt', 'Black / Summit'] },
  ];
  assert.deepEqual(deriveSelectedOptions('XS / Black / Volt', options), [
    { name: 'Size', value: 'XS' },
    { name: 'Colorway', value: 'Black / Volt' },
  ]);
  assert.deepEqual(deriveSelectedOptions('Black / M', [
    { name: 'color', values: ['Black', 'White'] },
    { name: 'size', values: ['S', 'M'] },
  ]), [
    { name: 'color', value: 'Black' },
    { name: 'size', value: 'M' },
  ]);
});

test('empty selectedOptions do not checkout variant 0', () => {
  const product = hydrateProduct({
    options: [
      { name: 'Size', values: ['S', 'M', 'L'] },
      { name: 'Color', values: ['Black', 'White'] },
    ],
    variants: [
      { id: 'first', title: 'S / Black', available: true, selectedOptions: [] as { name: string; value: string }[] },
      { id: 'second', title: 'M / White', available: true, selectedOptions: [] },
    ],
  });

  const picked = findVariantForSelection(
    product.variants,
    product.options.map((option) => option.name),
    { Size: 'M', Color: 'White' },
  );
  assert.equal(picked?.id, 'second');

  const missing = findVariantForSelection(
    product.variants,
    product.options.map((option) => option.name),
    { Size: 'L', Color: 'Black' },
  );
  assert.equal(missing, null);

  const unparsed = findVariantForSelection(
    [
      { id: '0', selectedOptions: [] },
      { id: '1', selectedOptions: [] },
    ],
    ['Size'],
    { Size: 'M' },
  );
  assert.equal(unparsed, null);
});

test('sample catalog is labeled not for sale, and a missing variant is unavailable', () => {
  assert.equal(catalogStockLabel(false, { available: true }), 'NOT FOR SALE');
  assert.equal(catalogStockLabel(true, null), 'UNAVAILABLE');
  assert.equal(catalogStockLabel(true, { available: false }), 'SOLD OUT');
  assert.equal(catalogStockLabel(true, { available: true }), 'IN STOCK');
});

test('compare-at parses admin strings and ignores blanks', () => {
  assert.equal(compareAtPriceFromAdmin({ compare_at_price: '12.50' }), 12.5);
  assert.equal(compareAtPriceFromAdmin({ compare_at_price: '' }), null);
  assert.equal(compareAtPriceFromAdmin({ compare_at_price: null }), null);
});
