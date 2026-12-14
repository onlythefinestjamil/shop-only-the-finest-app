import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { resolveDeepLink, STATIC_ROUTES, UNIVERSAL_PREFIXES } from '../lib/deepLinks';

const HOSTS = ['https://www.shoponlythefinest.com', 'https://shoponlythefinest.com'];

test('every in-app screen opens from the custom scheme and from the storefront', () => {
  for (const route of STATIC_ROUTES) {
    assert.equal(resolveDeepLink(`onlythefinest:/${route}`), route === '/welcome' ? '/welcome' : route);
    for (const host of HOSTS) {
      assert.equal(resolveDeepLink(`${host}${route}`), route);
    }
  }
  assert.equal(resolveDeepLink('onlythefinest://shop'), '/shop');
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/'), '/shop');
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/product/athos-peak'), '/product/athos-peak');
  assert.equal(resolveDeepLink('https://shoponlythefinest.com/products/athos-peak'), '/product/athos-peak');
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/collections/essentials'), '/collections/essentials');
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/orders/1001'), '/orders/1001');
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/auth'), null);
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/auth/callback?access_token=secret'), null);
  assert.equal(resolveDeepLink('onlythefinest://auth#access_token=secret'), null);
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/auth?access_token=secret', true), '/auth');
  assert.equal(resolveDeepLink('onlythefinest://auth#access_token=secret', true), '/auth');
});

test('other hosts, unsafe keys, and credentials do not open a screen', () => {
  assert.equal(resolveDeepLink('https://evil.example/product/tee'), null);
  assert.equal(resolveDeepLink('http://www.shoponlythefinest.com/cart'), null);
  assert.equal(resolveDeepLink('https://user:pass@www.shoponlythefinest.com/cart'), null);
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/product/../secret'), null);
  assert.equal(resolveDeepLink('https://www.shoponlythefinest.com/product/gid://shopify'), null);
  assert.equal(resolveDeepLink('javascript:alert(1)'), null);
  assert.equal(resolveDeepLink('not a url'), null);
});

test('universal link files and app links name the same paths', () => {
  const app = JSON.parse(fs.readFileSync('app.json', 'utf8'));
  const filters = JSON.stringify(app.expo.android.intentFilters);
  const aasa = fs.readFileSync('docs/site-files/apple-app-site-association', 'utf8');
  for (const prefix of UNIVERSAL_PREFIXES) {
    assert.match(filters, new RegExp(prefix.replace('/', '\\/')));
    assert.match(aasa, new RegExp(prefix.replace('/', '\\/')));
  }
  assert.equal(fs.existsSync('app/products/[handle].tsx'), true);
  assert.equal(fs.existsSync('app/product/[id].tsx'), true);
  assert.equal(fs.existsSync('app/auth/[[...path]].tsx'), true);
  for (const route of STATIC_ROUTES) {
    const file = route === '/shop' || route === '/lookbook' || route === '/cart' || route === '/ambassador' || route === '/profile'
      ? `app/(tabs)${route}.tsx`
      : route === '/collections'
        ? 'app/collections/index.tsx'
        : `app${route}.tsx`;
    assert.equal(fs.existsSync(file), true, file);
  }
});
