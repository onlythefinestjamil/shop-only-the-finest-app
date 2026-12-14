import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogStatusLabel, collectionChips, filterByCollection, heroProducts, isHiddenCollectionTile, productMatchesCollection, sortProducts } from '../lib/catalogBrowse';
import { SHOP_COLLECTIONS } from '../lib/config';
import { shopifyCdnWidth } from '../lib/images';
import { mapStoreOrder } from '../lib/orders';
import { isFavorite, migrateFavoriteIds, toggleFavorite, toggleFavoriteId } from '../lib/favoritesStore';
import { unavailableLineKeys } from '../lib/cartMath';
import type { ShopifyProduct } from '../lib/shopify';

const tee = {
  id: '1',
  handle: 'tee',
  title: 'Graphic Tee',
  productType: 'T-Shirt',
  collection: 'T-Shirt',
  tags: [],
  price: 40,
  image: 'https://cdn.shopify.com/s/files/tee.jpg',
  variants: [{ id: 'v', available: true }],
} as unknown as ShopifyProduct;

const set = {
  ...tee,
  id: '2',
  handle: 'set',
  title: 'Tracksuit Set',
  productType: 'Tracksuit Set',
  collection: 'Tracksuit Set',
  price: 120,
  image: 'https://cdn.shopify.com/s/files/set.jpg',
} as unknown as ShopifyProduct;

test('collection handles live in config and match product text', () => {
  assert.deepEqual(SHOP_COLLECTIONS.map((item) => item.handle), ['signature-graphics', 'sets', 'essentials', 'hero']);
  const graphics = SHOP_COLLECTIONS.find((item) => item.handle === 'signature-graphics')!;
  const sets = SHOP_COLLECTIONS.find((item) => item.handle === 'sets')!;
  assert.equal(productMatchesCollection(tee, graphics), true);
  assert.equal(productMatchesCollection(set, sets), true);
  assert.equal(filterByCollection([tee, set], 'sets').map((item) => item.id).join(), '2');
});

test('catalog status stays in shopper language', () => {
  assert.match(catalogStatusLabel({ configured: false, staging: true, live: false }), /not connected/);
  assert.equal(catalogStatusLabel({ configured: true, staging: true, live: true }), 'Staging inventory');
  assert.match(catalogStatusLabel({ configured: true, staging: false, live: false }), /Sample catalog/);
  assert.equal(catalogStatusLabel({ configured: true, staging: false, live: true }), 'Live inventory');
});

test('a new collection name becomes a chip and a missing price sorts last', () => {
  const fresh = { ...tee, id: '9', handle: 'cap', title: 'Cap', collection: 'Headwear', productType: 'Hat', price: Number.NaN } as ShopifyProduct;
  const chips = collectionChips([tee, fresh]);
  assert.equal(chips.some((item) => item.handle === 'headwear'), true);
  const juke = { ...tee, id: 'j', handle: 'otf-polo', title: 'OTF Polo', collection: 'Juke The Movement Merch', productType: 'Polo' } as ShopifyProduct;
  const athos = { ...tee, id: 'a', handle: 'peaks-tee', title: 'Peaks Tee', collection: 'Athos Merch', productType: 'Tee' } as ShopifyProduct;
  const hidden = collectionChips([tee, juke, athos]);
  assert.equal(hidden.some((item) => /juke|athos/i.test(item.title)), false);
  assert.equal(isHiddenCollectionTile('juke-the-movement-merch', 'Juke The Movement Merch'), true);
  assert.equal(filterByCollection([fresh], 'headwear', chips).length, 1);
  assert.equal(sortProducts([fresh, tee], 'price-asc')[0].id, '1');
});

test('hero falls back until a hero tag exists', () => {
  const result = heroProducts([tee, set], 1);
  assert.equal(result.fallback, true);
  assert.equal(result.products.length, 1);
});

test('sort orders by price and name', () => {
  assert.deepEqual(sortProducts([set, tee], 'price-asc').map((item) => item.id), ['1', '2']);
  assert.deepEqual(sortProducts([set, tee], 'name').map((item) => item.title), ['Graphic Tee', 'Tracksuit Set']);
});

test('shopify cdn urls gain a width and other hosts do not', () => {
  assert.equal(
    shopifyCdnWidth('https://cdn.shopify.com/s/files/tee.jpg?v=1', 480),
    'https://cdn.shopify.com/s/files/tee.jpg?v=1&width=480',
  );
  assert.equal(shopifyCdnWidth('https://example.com/a.jpg', 100), 'https://example.com/a.jpg');
  assert.equal(shopifyCdnWidth(null, 100), null);
});

test('order mapper keeps tracking fields when the entity has them', () => {
  const order = mapStoreOrder({
    id: 'o1',
    order_number: '1001',
    total_price: 80,
    fulfillment_status: 'shipped',
    tracking_number: '1Z',
    tracking_url: 'https://carrier.example/1Z',
    item_count: 2,
  });
  assert.equal(order.trackingNumber, '1Z');
  assert.equal(order.number, '1001');
  assert.equal(mapStoreOrder({ id: 'o2' }).trackingUrl, null);
});

test('favorites toggle and stock check', () => {
  assert.deepEqual(toggleFavoriteId(['a'], 'b'), ['a', 'b']);
  assert.deepEqual(toggleFavoriteId(['a', 'b'], 'a'), ['b']);
  assert.deepEqual(toggleFavorite([], { id: 'gid://1', handle: 'heavyweight-tee' }), ['heavyweight-tee', 'gid://1']);
  assert.equal(isFavorite(['gid://1'], { id: 'gid://1', handle: 'renamed-tee' }), true);
  assert.equal(isFavorite(['heavyweight-tee'], { id: 'gid://live', handle: 'heavyweight-tee' }), true);
  assert.equal(isFavorite(['gid://seed'], { id: 'gid://live', handle: 'heavyweight-tee' }), false);
  assert.equal(isFavorite(['gid://seed'], { id: 'gid://seed', handle: 'heavyweight-tee' }), true);
  assert.deepEqual(toggleFavorite(['gid://seed'], { id: 'gid://seed', handle: 'heavyweight-tee' }), []);
  assert.deepEqual(
    migrateFavoriteIds(['gid://seed', 'heavyweight-tee'], [{ id: 'gid://seed', handle: 'heavyweight-tee' }]),
    ['heavyweight-tee'],
  );
  assert.equal(isFavorite(['heavyweight-tee'], { id: 'gid://live', handle: 'heavyweight-tee' }), true);
  const blocked = unavailableLineKeys(
    [{ key: 'k', productId: '1', variantId: 'missing' }],
    [{ id: '1', variants: [{ id: 'v', available: true }] }],
    true,
  );
  assert.deepEqual(blocked, ['k']);
  assert.deepEqual(
    unavailableLineKeys([{ key: 'k', productId: 'gone', variantId: 'v' }], [], false),
    [],
  );
});
