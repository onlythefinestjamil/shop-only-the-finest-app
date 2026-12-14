import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  SCREEN_ACCESS,
  gateGuestAction,
  guestCheckoutBody,
  launchRoute,
  safeGuestReturn,
} from '../lib/guestMode';
import { MEMBERSHIP_IAP, STOREFRONT_DIRECT } from '../lib/launchFlags';

test('launch opens the shop and checkout omits buyer identity', () => {
  assert.equal(launchRoute(), '/shop');
  assert.equal(STOREFRONT_DIRECT, 'off');
  assert.equal(MEMBERSHIP_IAP, 'off');
  const body = guestCheckoutBody([
    { variantId: 'gid://shopify/ProductVariant/9', quantity: 1 },
    { variantId: '', quantity: 2 },
  ]);
  assert.deepEqual(body, { lineItems: [{ variantId: 'gid://shopify/ProductVariant/9', quantity: 1 }] });
  assert.equal('buyerIdentity' in body, false);
  assert.equal('email' in body, false);
  assert.equal(gateGuestAction('checkout', false), 'allow');
  assert.equal(gateGuestAction('browse', false), 'allow');
});

test('membership, orders, and account actions ask a guest to sign in', () => {
  assert.equal(gateGuestAction('membership', false), 'sign-in');
  assert.equal(gateGuestAction('orders', false), 'sign-in');
  assert.equal(gateGuestAction('account', false), 'sign-in');
  assert.equal(gateGuestAction('delete-account', false), 'sign-in');
  assert.equal(gateGuestAction('membership', true), 'allow');
  assert.equal(gateGuestAction('orders', true), 'allow');
  assert.equal(gateGuestAction('delete-account', true), 'allow');
  assert.equal(safeGuestReturn('/membership'), '/membership');
  assert.equal(safeGuestReturn('/orders/1001'), '/orders/1001');
  assert.equal(safeGuestReturn('/membership?access_token=secret'), null);
  assert.equal(safeGuestReturn('https://evil.example/shop'), null);
  const labels = new Set(SCREEN_ACCESS.map((row) => row.access));
  assert.equal(labels.has('works as guest'), true);
  assert.equal(labels.has('needs login (when used)'), true);
  assert.equal(SCREEN_ACCESS.find((row) => row.screen === 'Home')?.access, 'works as guest');
  assert.equal(SCREEN_ACCESS.find((row) => row.screen === 'Cart')?.access, 'works as guest');
  assert.equal(SCREEN_ACCESS.find((row) => row.screen === 'Membership')?.access, 'needs login (when used)');
  assert.equal(SCREEN_ACCESS.find((row) => row.screen === 'Orders')?.access, 'needs login (when used)');
});
