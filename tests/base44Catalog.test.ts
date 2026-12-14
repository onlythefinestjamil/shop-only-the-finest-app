import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import {
  catalogRecords,
  collectionRecords,
  mergeCatalogRecords,
  productRecord,
  unwrapFunctionData,
} from '../lib/base44Catalog';
import { buildHostedLoginUrl } from '../lib/authToken';
import { directStorefrontEnabled } from '../lib/launchFlags';
import { isAthosMerch } from '../lib/athosCatalog';
import { isJukeMerch } from '../lib/jukeCatalog';
import { mapServerProduct } from '../lib/shopify';

const STATE = '0123456789abcdef0123456789abcdef';

test('live edges and a flat products array both normalize, and Juke and Athos stay hidden', () => {
  const fromEdges = catalogRecords({
    edges: [{
      node: {
        id: 'gid://shopify/Product/1',
        title: 'OTF Tee',
        handle: 'otf-tee',
        priceRange: { minVariantPrice: { amount: '48.00' }, maxVariantPrice: { amount: '48.00' } },
        images: { edges: [{ node: { url: 'https://cdn.shopify.com/tee.jpg', altText: 'Tee' } }] },
        variants: {
          edges: [{
            node: {
              id: 'gid://shopify/ProductVariant/9',
              title: 'M',
              availableForSale: true,
              selectedOptions: [{ name: 'Size', value: 'M' }],
              price: { amount: '48.00' },
            },
          }],
        },
      },
    }],
  });
  assert.equal(fromEdges[0].price, 48);
  assert.equal((fromEdges[0].variants as { id: string }[])[0].id, 'gid://shopify/ProductVariant/9');
  assert.equal((fromEdges[0].images as { url: string }[])[0].url, 'https://cdn.shopify.com/tee.jpg');

  const records = catalogRecords({
    data: {
      products: [
        { id: 'gid://shopify/Product/1', title: 'OTF Tee', handle: 'otf-tee', price: '48.00', image: 'https://cdn.shopify.com/tee.jpg', category: 'T-Shirt' },
        { id: '2', title: 'Juke Hoodie', handle: 'juke-hoodie', price: '90.00', image: '', category: 'Hoodie' },
        { id: '3', title: 'Athos Peak', handle: 'athos-peak', price: '70', image: '', category: 'Tee' },
      ],
    },
  });
  const products = records.map((record) => mapServerProduct(record));
  assert.equal(products[0].price, 48);
  assert.equal(products[0].productType, 'T-Shirt');
  assert.equal(products[0].image, 'https://cdn.shopify.com/tee.jpg');
  assert.equal(isJukeMerch(products[1]), true);
  assert.equal(isAthosMerch(products[2]), true);
  assert.equal(directStorefrontEnabled(), false);
});

test('collection variants merge onto the thin list and a handle lookup flattens edges', () => {
  const list = catalogRecords({
    products: [{ id: '1', title: 'OTF Tee', handle: 'otf-tee', price: '48.00', category: 'T-Shirt' }],
  });
  const extras = collectionRecords({
    edges: [{
      node: {
        title: 'Essentials',
        handle: 'essentials',
        products: {
          edges: [{
            node: {
              id: 'gid://shopify/Product/1',
              title: 'OTF Tee',
              handle: 'otf-tee',
              variants: {
                edges: [{
                  node: {
                    id: 'gid://shopify/ProductVariant/9',
                    title: 'M',
                    availableForSale: true,
                    selectedOptions: [{ name: 'Size', value: 'M' }],
                    price: { amount: '48.00' },
                  },
                }],
              },
            },
          }],
        },
      },
    }],
  });
  const merged = mergeCatalogRecords(list, extras);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].collection, 'Essentials');
  const variants = merged[0].variants as { id: string; price: number }[];
  assert.equal(variants[0].id, 'gid://shopify/ProductVariant/9');
  assert.equal(variants[0].price, 48);

  const detail = productRecord({
    data: {
      id: 'gid://shopify/Product/1',
      title: 'OTF Tee',
      handle: 'otf-tee',
      description: 'Heavyweight',
      images: { edges: [{ node: { url: 'https://cdn.shopify.com/tee.jpg', altText: 'Tee' } }] },
      variants: { edges: [{ node: { id: 'gid://shopify/ProductVariant/9', title: 'M', availableForSale: false, price: { amount: '48.00' }, selectedOptions: [] } }] },
    },
  });
  assert.equal(detail?.description, 'Heavyweight');
  assert.equal((detail?.variants as { available: boolean }[])[0].available, false);
  const checkout = unwrapFunctionData({ data: { checkoutUrl: 'https://shoponlythefinest.com/cart/c/1' } }) as { checkoutUrl: string };
  assert.equal(checkout.checkoutUrl, 'https://shoponlythefinest.com/cart/c/1');
  const shopify = fs.readFileSync('lib/shopify.ts', 'utf8');
  assert.equal(shopify.includes('discountCode'), true);
  assert.match(shopify, /ignores discountCode/);
});

test('hosted login returns to https /auth and does not use a custom scheme', () => {
  const url = new URL(buildHostedLoginUrl('https://www.shoponlythefinest.com/', STATE));
  assert.equal(url.origin + url.pathname, 'https://www.shoponlythefinest.com/login');
  const from = new URL(url.searchParams.get('from_url') ?? '');
  assert.equal(from.origin + from.pathname, 'https://www.shoponlythefinest.com/auth');
  assert.equal(from.searchParams.get('state'), STATE);
  assert.equal(url.toString().includes('onlythefinest://'), false);
  assert.throws(() => buildHostedLoginUrl('https://www.shoponlythefinest.com', 'short'), /state/);
  const source = fs.readFileSync('lib/shopify.ts', 'utf8');
  assert.match(source, /getShopifyProducts/);
  assert.match(source, /getShopifyCollections/);
  assert.match(source, /getShopifyProductByHandle/);
  assert.match(source, /createCheckout/);
  assert.match(source, /directStorefrontEnabled\(\)/);
});
