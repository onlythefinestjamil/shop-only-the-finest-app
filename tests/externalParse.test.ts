import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExternalResponseError, parseAuthCallback, parseCatalogProducts, parseCheckoutUrl } from '../lib/externalParse';

test('catalog parser keeps product objects and rejects a bad envelope', () => {
  const products = parseCatalogProducts({ products: [{ id: 1, title: 'Tee', extra: true }, 'nope'] });
  assert.equal(products.length, 1);
  assert.equal(products[0].title, 'Tee');
  assert.throws(() => parseCatalogProducts({ items: [] }), ExternalResponseError);
});

test('checkout parser accepts only http urls', () => {
  assert.equal(parseCheckoutUrl({ checkoutUrl: 'https://shop.example/checkouts/1' }), 'https://shop.example/checkouts/1');
  assert.equal(parseCheckoutUrl({ url: 'javascript:alert(1)' }), null);
  assert.throws(() => parseCheckoutUrl(['nope']), ExternalResponseError);
});

test('auth callback parser requires a token', () => {
  assert.equal(parseAuthCallback('https://shop.example/auth#access_token=abc'), 'abc');
  assert.throws(() => parseAuthCallback('https://shop.example/auth'), (error: unknown) => {
    assert.ok(error instanceof ExternalResponseError);
    assert.equal(error.source, 'auth');
    return true;
  });
});
