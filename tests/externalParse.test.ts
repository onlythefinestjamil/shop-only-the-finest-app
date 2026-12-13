import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSocialAttemptGate } from '../lib/authToken';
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

test('auth callback parser accepts only an openAuthSessionAsync result', () => {
  const token = 'abcdefghijklmnopqrstuvwxyz';
  const state = '0123456789abcdef0123456789abcdef';
  const now = 50;
  const bytes = Uint8Array.from(Buffer.from(state, 'hex'));
  const attempt = () => {
    const gate = createSocialAttemptGate();
    gate.begin(now, bytes);
    return gate;
  };
  const result = (url: string) => ({ type: 'success', url, source: 'openAuthSessionAsync' });
  assert.equal(parseAuthCallback(result(`https://www.shoponlythefinest.com/auth#access_token=${token}&state=${state}`), attempt(), now), token);
  assert.equal(parseAuthCallback(result(`https://shoponlythefinest.com/auth/?access_token=${token}&state=${state}`), attempt(), now), token);
  assert.equal(
    parseAuthCallback(result(`https://www.shoponlythefinest.com/auth?access_token=querytokenquerytoken&state=other#access_token=${token}&state=${state}`), attempt(), now),
    token,
  );
  assert.throws(() => parseAuthCallback(`https://www.shoponlythefinest.com/auth#access_token=${token}&state=${state}`, attempt(), now), ExternalResponseError);
  assert.throws(() => parseAuthCallback(result('https://shop.example/auth#access_token=abcdefghijklmnopqrstuvwxyz&state=' + state), attempt(), now), ExternalResponseError);
  assert.throws(() => parseAuthCallback(result(`https://user:pass@www.shoponlythefinest.com/auth#access_token=${token}&state=${state}`), attempt(), now), ExternalResponseError);
  assert.throws(() => parseAuthCallback(result(`http://www.shoponlythefinest.com/auth#access_token=${token}&state=${state}`), attempt(), now), ExternalResponseError);
  assert.throws(() => parseAuthCallback(result(`https://www.shoponlythefinest.com/auth#access_token=short&state=${state}`), attempt(), now), ExternalResponseError);
  assert.throws(() => parseAuthCallback('not a url', attempt(), now), ExternalResponseError);
  assert.throws(() => parseAuthCallback(result('https://shop.example/auth'), attempt(), now), (error: unknown) => {
    assert.ok(error instanceof ExternalResponseError);
    assert.equal(error.source, 'auth');
    return true;
  });
});
