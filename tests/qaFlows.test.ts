import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { hitSlopFor, MIN_HIT_PT } from '../lib/a11y';
import { checkoutBlock, createSingleFlight } from '../lib/checkoutGate';
import { customerAccountGraphqlUrl, customerOrdersResult, mapCustomerAccountOrders, resolveCustomerAccount } from '../lib/customerAccount';
import { dropAlertAction } from '../lib/pushNotifications';
import { allowsMotion, setReducedMotion } from '../lib/motion';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('checkout stops for offline, stock, a bad code, a missing variant, and a bad price', () => {
  const base = { live: true, unavailableCount: 0, unsellableCount: 0, discountDraft: '', lineCount: 1, linesWithVariant: 1 };
  assert.equal(checkoutBlock({ ...base, live: false }), 'offline');
  assert.equal(checkoutBlock({ ...base, unavailableCount: 1 }), 'stock');
  assert.equal(checkoutBlock({ ...base, unsellableCount: 1 }), 'price');
  assert.equal(checkoutBlock({ ...base, discountDraft: 'bad code' }), 'discount');
  assert.equal(checkoutBlock({ ...base, linesWithVariant: 0 }), 'variant');
  assert.equal(checkoutBlock(base), null);
  const flight = createSingleFlight();
  assert.equal(flight.start(), true);
  assert.equal(flight.start(), false);
  flight.finish();
  assert.equal(flight.start(), true);
  const sheet = fs.readFileSync(path.join(ROOT, 'components/InAppCheckout.tsx'), 'utf8');
  assert.equal(sheet.includes('accessibilityViewIsModal'), true);
  const authReturn = fs.readFileSync(path.join(ROOT, 'app/auth/[[...path]].tsx'), 'utf8');
  assert.equal(authReturn.includes('useLocalSearchParams'), false);
  assert.equal(authReturn.includes('access_token'), false);
  assert.equal(authReturn.includes('socialSignInEnabled'), true);
  assert.equal(authReturn.includes('<Redirect href="/shop" />'), true);
  const tabs = fs.readFileSync(path.join(ROOT, 'app/(tabs)/_layout.tsx'), 'utf8');
  assert.equal(tabs.includes("animation: reduced ? 'none' : 'fade'"), true);
});

test('quantity controls grow to a 44pt target', () => {
  assert.equal(28 + hitSlopFor(28) * 2 >= MIN_HIT_PT, true);
  assert.equal(hitSlopFor(44), 0);
});

test('reduce motion can turn press scaling off', () => {
  setReducedMotion(true);
  assert.equal(allowsMotion(), false);
  setReducedMotion(false);
  assert.equal(allowsMotion(), true);
});

test('customer account orders stay empty while the ids are placeholders', () => {
  const config = resolveCustomerAccount({});
  assert.equal(config.configured, false);
  assert.equal(customerOrdersResult(config, null).reason, 'unconfigured');
  assert.match(customerAccountGraphqlUrl('shop-1'), /^https:\/\/shopify\.com\/shop-1\/account\/customer\/api\//);
  const orders = mapCustomerAccountOrders({
    data: { customer: { orders: { nodes: [{ id: 'gid://1', name: '#1001', totalPrice: { amount: '20.00' }, processedAt: '2026-01-01', lineItems: { nodes: [{}, {}] } }] } } },
  });
  assert.equal(orders[0].number, '#1001');
  assert.equal(orders[0].total, 20);
  assert.equal(orders[0].items, 2);
  const configured = { shopId: 'shop-1', clientId: 'client-1', configured: true };
  const payload = { data: { customer: { orders: { nodes: [{ id: 'gid://1', name: '#1001', totalPrice: { amount: '20.00' }, lineItems: { nodes: [{}] } }] } } } };
  assert.equal(customerOrdersResult(resolveCustomerAccount({}), 'token', payload).orders.length, 0);
  assert.equal(customerOrdersResult(configured, 'token', payload).reason, 'ready');
  assert.equal(customerOrdersResult(configured, 'token', payload).orders[0].number, '#1001');
  const screen = fs.readFileSync(path.join(ROOT, 'app/orders.tsx'), 'utf8');
  assert.equal(screen.includes('entities.Orders'), false);
  assert.equal(screen.includes('fetch('), false);
});

test('drop alerts do not prompt or post while the flag is off', () => {
  assert.equal(dropAlertAction(false), 'skip');
  const source = fs.readFileSync(path.join(ROOT, 'lib/pushNotifications.ts'), 'utf8');
  assert.equal(source.includes('fetch('), false);
  assert.equal(source.includes('getExpoPushTokenAsync({ projectId })'), true);
  const appJson = fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8');
  assert.equal(appJson.includes('"expo-notifications"'), true);
  assert.equal(appJson.includes('APNs'), false);
});
