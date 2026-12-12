import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCartLine, setCartQuantity } from '../lib/cartMath';
import { relatedProducts } from '../lib/catalogBrowse';
import { cartPermalink, sanitizeDiscountCode, shippingMessage, shippingQualified } from '../lib/discount';
import { rememberHandle } from '../lib/recentlyViewed';
import type { ShopifyProduct } from '../lib/shopify';

test('discount codes and free shipping stay within the config', () => {
  assert.equal(sanitizeDiscountCode('fin est'), null);
  assert.equal(sanitizeDiscountCode('OTF10'), 'OTF10');
  assert.equal(sanitizeDiscountCode('otf_10'), 'otf_10');
  assert.equal(sanitizeDiscountCode(''), null);
  assert.equal(sanitizeDiscountCode('x'.repeat(41)), null);
  assert.match(cartPermalink([{ variantId: '99', quantity: 1 }], 'OTF10'), /\/discount\/OTF10\?redirect=%2Fcart%2F99%3A1$/);
  assert.equal(shippingMessage(40), 'Add $60.00 for free shipping.');
  assert.equal(shippingQualified(40), false);
  assert.equal(shippingMessage(100), 'This order qualifies for free shipping.');
  assert.equal(shippingQualified(100), true);
});

test('cart lines cap quantity and related products skip the current one', () => {
  const lines = addCartLine([{ key: 'a', price: 10, quantity: 8 }], { key: 'a', price: 10, quantity: 5 });
  assert.equal(lines[0].quantity, 10);
  assert.equal(setCartQuantity(lines, 'a', 99)[0].quantity, 10);
  const current = { id: '1', handle: 'tee', title: 'Tee', productType: 'T-Shirt', collection: 'Tees', tags: [] } as ShopifyProduct;
  const other = { id: '2', handle: 'tee-2', title: 'Tee 2', productType: 'T-Shirt', collection: 'Tees', tags: [] } as ShopifyProduct;
  const hoodie = { id: '3', handle: 'hood', title: 'Hood', productType: 'Hoodie', collection: 'Warm', tags: [] } as ShopifyProduct;
  assert.deepEqual(relatedProducts([current, other, hoodie], current).map((item) => item.id), ['2']);
  assert.deepEqual(rememberHandle(['a', 'b'], 'b'), ['b', 'a']);
});
