import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCheckoutComplete } from '../lib/checkoutComplete';
import { withDiscountQuery } from '../lib/discount';
import { formatPrice, priceIsSellable } from '../lib/shopify';

test('only the Shopify thank-you path completes checkout', () => {
  assert.equal(isCheckoutComplete('https://shop.example/checkouts/cn/abc/thank-you'), true);
  assert.equal(isCheckoutComplete('https://shop.example/checkouts/cn/abc/thank_you'), true);
  assert.equal(isCheckoutComplete('https://shop.example/checkouts/cn/abc/thank-you/'), true);
});

test('prices and discount query stay sellable and https', () => {
  assert.equal(formatPrice(10), '$10.00');
  assert.equal(formatPrice(Number.NaN), '—');
  assert.equal(priceIsSellable(0), false);
  assert.equal(priceIsSellable(12), true);
  assert.equal(withDiscountQuery('https://www.shoponlythefinest.com/cart/1:1', 'OTF10').includes('discount=OTF10'), true);
  assert.equal(withDiscountQuery('https://www.shoponlythefinest.com/cart/1:1?discount=KEEP', 'OTF10').includes('discount=KEEP'), true);
  assert.equal(withDiscountQuery('https://www.shoponlythefinest.com/cart/1:1', null), 'https://www.shoponlythefinest.com/cart/1:1');
});

test('checkout, cart, and order-status URLs do not clear the cart', () => {
  assert.equal(isCheckoutComplete('https://shop.example/cart/123:1'), false);
  assert.equal(isCheckoutComplete('https://shop.example/checkouts/cn/abc'), false);
  assert.equal(isCheckoutComplete('https://shop.example/orders/abc123'), false);
  assert.equal(isCheckoutComplete('https://shop.example/checkout/order/payment'), false);
  assert.equal(isCheckoutComplete('https://shop.example/complete'), false);
  assert.equal(isCheckoutComplete('https://www.shoponlythefinest.com'), false);
  assert.equal(isCheckoutComplete('not a url'), false);
  assert.equal(
    isCheckoutComplete('https://shop.example/checkouts/cn/abc?redirect=thank-you'),
    false,
  );
});
