import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decideNavigation } from '../lib/webViewPolicy';

test('checkout stays on shopify and the store, and sends other sites out', () => {
  assert.equal(decideNavigation('https://www.shoponlythefinest.com/cart/1:1', { surface: 'checkout', isTopFrame: true }), 'allow');
  assert.equal(decideNavigation('https://checkout.shopify.com/c/abc', { surface: 'checkout', isTopFrame: true }), 'allow');
  assert.equal(decideNavigation('https://shop.app/pay', { surface: 'checkout', isTopFrame: true }), 'allow');
  assert.equal(decideNavigation('https://example.com/phish', { surface: 'checkout', isTopFrame: true }), 'external');
  assert.equal(decideNavigation('javascript:alert(1)', { surface: 'checkout', isTopFrame: true }), 'block');
  assert.equal(decideNavigation('https://user:pass@checkout.shopify.com/c', { surface: 'checkout', isTopFrame: true }), 'block');
  assert.equal(decideNavigation('https://checkout.shopify.com/c?access_token=secret', { surface: 'checkout', isTopFrame: true }), 'block');
  assert.equal(decideNavigation('https://evil.example/iframe', { surface: 'checkout', isTopFrame: false }), 'block');
});

test('design studio stays on the storefront and its asset hosts', () => {
  assert.equal(decideNavigation('https://www.shoponlythefinest.com/design-studio', { surface: 'studio', isTopFrame: true }), 'allow');
  assert.equal(decideNavigation('https://cdn.shopify.com/s/files/theme.css', { surface: 'studio', isTopFrame: false }), 'allow');
  assert.equal(decideNavigation('https://example.com/apply', { surface: 'studio', isTopFrame: true }), 'external');
  assert.equal(decideNavigation('about:blank', { surface: 'studio', isTopFrame: true }), 'allow');
});
