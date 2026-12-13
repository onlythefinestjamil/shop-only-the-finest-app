import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isAthosMerch } from '../lib/athosCatalog';
import { SEED_PRODUCTS } from '../lib/shopify';
import {
  HEADLESS_CHANNEL_ID,
  HEADLESS_CHANNEL_NAME,
  STOREFRONT_API_VERSION,
  STOREFRONT_SHOP,
  mapStorefrontProduct,
  readCheckoutUrl,
  storefrontEndpoint,
  storefrontToken,
  toVariantGid,
} from '../lib/storefront';

test('the headless channel and a missing token stay out of the source', () => {
  assert.equal(HEADLESS_CHANNEL_NAME, 'Only The Finest Headless');
  assert.equal(HEADLESS_CHANNEL_ID, '177611145366');
  assert.equal(STOREFRONT_SHOP, 'jukethemovement.myshopify.com');
  assert.match(storefrontEndpoint(), new RegExp(`${STOREFRONT_API_VERSION}/graphql.json$`));
  assert.equal(storefrontToken({}), null);
  assert.equal(storefrontToken({ EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN: 'REPLACE_WITH_TOKEN' }), null);
  assert.equal(storefrontToken({ EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN: 'public-token' }), 'public-token');
});

test('storefront products drop Juke and Athos and keep a published product', () => {
  const kept = mapStorefrontProduct({
    id: 'gid://shopify/Product/1',
    handle: 'otf-tee',
    title: 'OTF Tee',
    description: 'Cotton',
    vendor: 'Only The Finest',
    productType: 'T-Shirt',
    tags: [],
    featuredImage: { url: 'https://cdn.shopify.com/s/files/tee.jpg', altText: 'Tee' },
    options: [{ name: 'Size', values: ['M'] }],
    priceRange: { minVariantPrice: { amount: '40.00' } },
    variants: { nodes: [{ id: 'gid://shopify/ProductVariant/9', title: 'M', availableForSale: true, price: { amount: '40.00' }, selectedOptions: [{ name: 'Size', value: 'M' }] }] },
  });
  assert.equal(kept?.handle, 'otf-tee');
  assert.equal(kept?.variants[0].id, 'gid://shopify/ProductVariant/9');
  assert.equal(mapStorefrontProduct({ id: 'gid://1', handle: 'juke-hoodie-mens-tee', title: 'Juke Hoodie Men\'s Tee', tags: [] }), null);
  assert.equal(mapStorefrontProduct({ id: 'gid://2', handle: 'athos-peak-mens-tee', title: 'Athos Peak Tee', vendor: 'Athos Peak', tags: [] }), null);
  assert.equal(isAthosMerch({ title: 'Athos Peak Men\'s Momentum Kit Bundle' }), true);
  assert.equal(SEED_PRODUCTS.some((product) => /athos/i.test(product.title) || /athos/i.test(product.handle)), false);
});

test('checkout urls and variant gids stay on the storefront cart', () => {
  assert.equal(toVariantGid('67578232242326'), 'gid://shopify/ProductVariant/67578232242326');
  assert.equal(toVariantGid('gid://shopify/ProductVariant/1'), 'gid://shopify/ProductVariant/1');
  assert.equal(toVariantGid(''), null);
  assert.equal(readCheckoutUrl({ data: { cartCreate: { cart: { checkoutUrl: 'https://jukethemovement.myshopify.com/cart/c/1' }, userErrors: [] } } }), 'https://jukethemovement.myshopify.com/cart/c/1');
  assert.equal(readCheckoutUrl({ data: { cartCreate: { cart: null, userErrors: [{ message: 'no' }] } } }), null);
});
