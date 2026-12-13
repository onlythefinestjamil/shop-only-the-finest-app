import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JUKE_PRODUCTS, isJukeMerch } from '../lib/jukeCatalog';
import { SEED_PRODUCTS } from '../lib/shopify';

test('all 24 Juke products are excluded and the seed no longer contains them', () => {
  assert.equal(JUKE_PRODUCTS.length, 24);
  const titles = JUKE_PRODUCTS.map((item) => item.title);
  assert.equal(new Set(titles).size, 24);
  for (const item of JUKE_PRODUCTS) {
    assert.equal(isJukeMerch(item), true, item.title);
    assert.equal(isJukeMerch({ handle: item.handle }), true, item.handle);
    assert.equal(isJukeMerch({ id: item.id }), true, item.id);
    assert.equal(isJukeMerch({ url: `https://www.shoponlythefinest.com/products/${item.handle}` }), true, item.handle);
    assert.equal(SEED_PRODUCTS.some((product) => product.handle === item.handle || product.id === item.id || product.title === item.title), false, item.title);
  }
  assert.equal(
    isJukeMerch({ vendor: 'Jukethemovement', title: 'Future Juke drop', handle: 'future-drop', productType: 'Hoodie', tags: [] }),
    true,
  );
  assert.equal(isJukeMerch({ title: 'Only The Finest Men\'s Slim Fit Short Sleeve Polo', handle: 'only-the-finest-mens-slim-fit-short-sleeve-polo', vendor: 'Only the finest', collection: 'Juke The Movement' }), false);
  assert.equal(isJukeMerch({ title: 'Petty Profits OTF DDA', handle: 'petty-profits-otf-dda', vendor: 'ODMPOD', collection: 'Juke The Movement' }), false);
});

test('a tag that says juke is enough, and an OTF polo is not', () => {
  assert.equal(isJukeMerch({ title: 'Plain Tee', tags: ['Juke'] }), true);
  assert.equal(isJukeMerch({ title: 'Petty Profits OTF X DDA — Cotton Tee', vendor: 'ODMPOD', tags: [] }), false);
  assert.equal(isJukeMerch({}), false);
  assert.equal(isJukeMerch({ title: '  ', handle: '  ', collection: 'Juke The Movement' }), false);
  assert.equal(isJukeMerch({ url: 'https://www.shoponlythefinest.com/products/%' }), false);
  assert.equal(isJukeMerch({ url: 'https://www.shoponlythefinest.com/products/juke%2Dhoodie-mens-tee' }), true);
  assert.equal(isJukeMerch({ url: 'https://www.shoponlythefinest.com/products/juke-hoodie-mens-tee' }), true);
  assert.equal(SEED_PRODUCTS.some((product) => isJukeMerch(product)), false);
});
