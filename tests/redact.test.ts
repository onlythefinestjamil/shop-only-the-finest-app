import assert from 'node:assert/strict';
import { test } from 'node:test';
import { redactSensitive } from '../lib/redact';
import { safeImageUrl, safeRouteKey, safeStoreUrl, viewerTitle } from '../lib/safeUrl';

test('crash and auth text do not keep access tokens', () => {
  assert.equal(redactSensitive('failed access_token=abc.def&next=1'), 'failed access_token=[redacted]&next=1');
  assert.equal(redactSensitive('Bearer abc.def'), 'Bearer [redacted]');
});

test('lookbook images stay on shopify https and route keys stay plain', () => {
  assert.equal(safeImageUrl('https://cdn.shopify.com/s/files/tee.jpg'), 'https://cdn.shopify.com/s/files/tee.jpg');
  assert.equal(safeImageUrl('http://cdn.shopify.com/s/files/tee.jpg'), null);
  assert.equal(safeImageUrl('https://evil.example/tee.jpg'), null);
  assert.equal(safeRouteKey('athos-peak-mens-momentum-kit-bundle'), 'athos-peak-mens-momentum-kit-bundle');
  assert.equal(safeRouteKey('../etc'), null);
  assert.equal(safeRouteKey('gid://shopify/Product/1'), null);
  assert.equal(safeStoreUrl('https://www.shoponlythefinest.com/products/tee'), 'https://www.shoponlythefinest.com/products/tee');
  assert.equal(safeStoreUrl('https://evil.example/products/tee'), null);
  assert.equal(viewerTitle("Men's Hoodie"), "Men's Hoodie");
  assert.equal(viewerTitle(''), 'Lookbook');
  assert.equal(viewerTitle('<script>'), 'script');
});
