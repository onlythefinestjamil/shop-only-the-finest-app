import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { mapCustomerOrderList, orderHistoryFromStatus } from '../lib/customerOrders';
import { HOSTED_AUTH_RETURN } from '../lib/authToken';
import { stripeCheckoutRequest } from '../lib/membershipStripe';

test('listCustomerOrders maps the live rows and does not take an email', () => {
  const orders = mapCustomerOrderList({
    data: {
      orders: [{
        id: 'gid://shopify/Order/1',
        order_number: '1001',
        total_price: 80,
        fulfillment_status: 'shipped',
        created_date: '2026-12-01',
        item_count: 2,
        tracking_number: '1Z',
        tracking_url: 'https://carrier.example/1Z',
      }],
    },
  });
  assert.equal(orders.length, 1);
  assert.equal(orders[0].number, '1001');
  assert.equal(orders[0].total, 80);
  assert.equal(orders[0].trackingNumber, '1Z');
  assert.deepEqual(orderHistoryFromStatus(401), { status: 'signed-out' });
  assert.deepEqual(orderHistoryFromStatus(503), { status: 'unavailable' });
  assert.deepEqual(orderHistoryFromStatus(500), { status: 'failed' });
  const source = fs.readFileSync('lib/customerOrders.ts', 'utf8');
  assert.equal(source.includes('email:'), false);
  assert.match(source, /listCustomerOrders', \{\}/);
});

test('membership asks for the app return and login comes back on the apex', () => {
  assert.deepEqual(stripeCheckoutRequest('otf_member'), { tier: 'otf_member', returnTo: 'app' });
  assert.equal(HOSTED_AUTH_RETURN, 'https://shoponlythefinest.com/auth');
  const app = JSON.parse(fs.readFileSync('app.json', 'utf8')) as { expo: { ios: { associatedDomains: string[] } } };
  assert.equal(app.expo.ios.associatedDomains[0], 'applinks:shoponlythefinest.com');
  assert.equal(app.expo.ios.buildNumber, '1');
});
