import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExternalResponseError, parseAuthCallback, parseCatalogProducts, parseCheckoutUrl } from '../lib/externalParse';

test('catalog parser keeps product objects and rejects a bad envelope', () => {
  const products = parseCatalogProducts({ products: [{ id: 1, title: 'Tee', extra: true }, 'nope'] });
  assert.equal(products.length, 1);
  assert.equal(products[0].title, 'Tee');
  assert.throws(() => parseCatalogProducts({ items: [] }), ExternalResponseError);
});

test('checkout parser accepts only https store and shopify urls', () => {
  assert.equal(parseCheckoutUrl({ checkoutUrl: 'https://checkout.shopify.com/checkouts/1' }), 'https://checkout.shopify.com/checkouts/1');
  assert.equal(parseCheckoutUrl({ url: 'https://shop.example/checkouts/1' }), null);
  assert.equal(parseCheckoutUrl({ url: 'javascript:alert(1)' }), null);
  assert.throws(() => parseCheckoutUrl(['nope']), ExternalResponseError);
});

test('auth callback parser requires a storefront token', () => {
  const token = 'abcdefghijklmnopqrstuvwxyz';
  assert.equal(parseAuthCallback(`https://www.shoponlythefinest.com/auth#access_token=${token}`), token);
  assert.equal(parseAuthCallback(`https://shoponlythefinest.com/auth/?access_token=${token}`), token);
  assert.equal(parseAuthCallback(`https://www.shoponlythefinest.com/auth?access_token=querytokenquerytoken#access_token=${token}`), token);
  assert.throws(() => parseAuthCallback('https://shop.example/auth#access_token=abcdefghijklmnopqrstuvwxyz'), ExternalResponseError);
  assert.throws(() => parseAuthCallback('https://user:pass@www.shoponlythefinest.com/auth#access_token=abcdefghijklmnopqrstuvwxyz'), ExternalResponseError);
  assert.throws(() => parseAuthCallback('http://www.shoponlythefinest.com/auth#access_token=abcdefghijklmnopqrstuvwxyz'), ExternalResponseError);
  assert.throws(() => parseAuthCallback('https://www.shoponlythefinest.com/auth#access_token=short'), ExternalResponseError);
  assert.throws(() => parseAuthCallback('not a url'), ExternalResponseError);
  assert.throws(() => parseAuthCallback('https://shop.example/auth'), (error: unknown) => {
    assert.ok(error instanceof ExternalResponseError);
    assert.equal(error.source, 'auth');
    return true;
  });
});
