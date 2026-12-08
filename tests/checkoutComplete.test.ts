import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCheckoutComplete } from '../lib/checkoutComplete';

test('only the Shopify thank-you path completes checkout', () => {
  assert.equal(isCheckoutComplete('https://shop.example/checkouts/cn/abc/thank-you'), true);
  assert.equal(isCheckoutComplete('https://shop.example/checkouts/cn/abc/thank_you'), true);
  assert.equal(isCheckoutComplete('https://shop.example/checkouts/cn/abc/thank-you/'), true);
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
