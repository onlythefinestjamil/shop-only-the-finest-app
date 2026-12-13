import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCheckoutUrl, filterCatalog, mapServerProduct, readSelectedOptions, type ShopifyProduct } from '../lib/shopify';

const tee = {
  id: '1',
  handle: 'tee',
  title: 'Graphic Tee',
  description: 'Heavy cotton',
  price: 40,
  productType: 'T-Shirt',
  tags: ['hero'],
  collection: 'Hero',
  variants: [],
  options: [],
  images: [],
  image: null,
  vendor: 'Only The Finest',
  available: true,
  url: 'https://www.shoponlythefinest.com/products/tee',
} as ShopifyProduct;

test('server products keep options, prices, and images', () => {
  assert.deepEqual(readSelectedOptions([{ name: 'Size', value: 'M' }, { name: '', value: 'x' }, null]), [{ name: 'Size', value: 'M' }]);
  const product = mapServerProduct({
    id: 12,
    handle: 'tee',
    title: 'Graphic Tee',
    description: 'Heavy',
    price: '40.00',
    compare_at_price: '55.00',
    options: [{ name: 'Size', values: ['M'] }],
    variants: [{ id: 'v', title: 'M', price: '40.00', available: true, selectedOptions: [{ name: 'Size', value: 'M' }] }],
    images: [{ src: 'https://cdn.shopify.com/s/files/tee.jpg', alt: 'Tee' }],
    tags: ['hero'],
    type: 'T-Shirt',
  });
  assert.equal(product.handle, 'tee');
  assert.equal(product.price, 40);
  assert.equal(product.compareAtPrice, 55);
  assert.equal(product.variants[0].selectedOptions[0].value, 'M');
  assert.match(product.url, /\/products\/tee$/);
  assert.equal(product.image?.includes('cdn.shopify.com'), true);
  assert.equal(mapServerProduct({ id: '2', handle: 'plain', title: 'Plain', image: '   ', images: [] }).image, null);
});

test('admin rows and catalog search stay on the storefront shape', () => {
  const admin = mapServerProduct({
    id: 9,
    title: 'Hoodie',
    handle: 'hoodie',
    body_html: '<p>Warm</p>',
    product_type: 'Hoodie',
    status: 'active',
    published_at: '2026-01-01',
    vendor: 'Only The Finest',
    tags: 'hero',
    variants: [{ id: 3, title: 'M', price: '80.00', inventory_management: null, inventory_policy: 'deny' }],
  });
  assert.equal(admin.title, 'Hoodie');
  const found = filterCatalog([tee, admin], 'graphic', '');
  assert.deepEqual(found.map((item) => item.handle), ['tee']);
  assert.deepEqual(filterCatalog([tee], '', 'Hero').map((item) => item.handle), ['tee']);
  assert.deepEqual(filterCatalog([tee], 'missing'), []);
});

test('checkout with no variant does not call the server', async () => {
  assert.equal(await createCheckoutUrl([]), null);
  assert.equal(await createCheckoutUrl([{ variantId: '', quantity: 1 }]), null);
});
