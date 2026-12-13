import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setAnalyticsProvider, track } from '../lib/analytics';
import { prefetchProductImages } from '../lib/images';

test('analytics events reach a provider and the default records nothing', () => {
  const seen: string[] = [];
  setAnalyticsProvider({ track: (event) => { seen.push(event); } });
  track('purchase', { value: 10, items: 1 });
  track('search', { length: 4 });
  assert.deepEqual(seen, ['purchase', 'search']);
  setAnalyticsProvider(null);
  track('login', { method: 'email' });
  assert.deepEqual(seen, ['purchase', 'search']);
});

test('prefetch keeps twelve sized shopify urls and does not invent hosts', () => {
  const urls = Array.from({ length: 20 }, (_, index) => `https://cdn.shopify.com/s/files/${index}.jpg`);
  const sized = prefetchProductImages(urls, 480, 12);
  assert.equal(sized.length, 12);
  assert.match(sized[0], /width=480/);
  assert.equal(prefetchProductImages(['https://example.com/a.jpg'], 480, 12)[0], 'https://example.com/a.jpg');
});
