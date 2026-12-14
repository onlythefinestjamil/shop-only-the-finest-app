import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copy } from '../lib/copy';

test('english copy keeps the strings Maestro and review notes look for', () => {
  assert.equal(copy.welcome.enter, 'Enter the shop');
  assert.equal(copy.product.addToCart, 'Add to Cart');
  assert.equal(copy.profile.welcome, 'Welcome Back');
  assert.equal(copy.profile.signIn, 'Sign In');
  assert.equal(copy.profile.privacy, 'Privacy and terms');
  assert.equal(copy.shop.seeHero, 'Show the catalog');
  assert.equal(copy.cart.emptyTitle, 'Your cart is empty');
  assert.equal(copy.favorites.emptyTitle, 'No favorites yet');
  assert.equal(copy.studio.retry, 'Try again');
  assert.match(copy.about.catalog, /same Stripe subscription/);
  assert.equal(copy.welcome.title, 'Wear The Culture');
  const text = JSON.stringify(copy);
  assert.equal(text.includes('getOrderTracking'), false);
  assert.equal(text.includes('Orders entity'), false);
  assert.equal(text.includes('Favorite entity'), false);
});
