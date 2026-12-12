import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MEMBERSHIP_SUBSCRIPTIONS } from '../lib/config';
import { acceptedMembershipPurchase, canStartPurchase, displayMembershipTier, readMembershipOffer, storeSubscriptionIds } from '../lib/membershipCatalog';

test('membership product ids are placeholders and a missing store row cannot be bought', () => {
  assert.equal(MEMBERSHIP_SUBSCRIPTIONS.length, 5);
  assert.equal(MEMBERSHIP_SUBSCRIPTIONS[0].productId, 'com.onlythefinest.shop.membership.inner_circle');
  const offer = readMembershipOffer({
    id: 'com.onlythefinest.shop.membership.inner_circle',
    title: 'Inner Circle',
    displayPrice: '$4.99',
    description: 'Monthly',
    subscriptionOffers: [{ offerTokenAndroid: 'token-1' }],
  });
  assert.equal(offer?.displayPrice, '$4.99');
  assert.equal(canStartPurchase(offer ?? undefined, 'android'), true);
  assert.equal(canStartPurchase(undefined, 'ios'), false);
  assert.equal(acceptedMembershipPurchase('com.onlythefinest.shop.membership.inner_circle'), true);
  assert.equal(acceptedMembershipPurchase('com.example.other'), false);
  assert.equal(acceptedMembershipPurchase(undefined), false);
  assert.equal(canStartPurchase(offer ?? undefined, 'web'), false);
  assert.equal(readMembershipOffer(null), null);
  assert.equal(readMembershipOffer({ id: 'com.onlythefinest.shop.membership.member' })?.displayPrice, '');
  assert.deepEqual(storeSubscriptionIds([{ id: 'com.onlythefinest.shop.membership.vault' }, { productId: 'com.onlythefinest.shop.membership.vault' }]), [
    'com.onlythefinest.shop.membership.vault',
  ]);
  assert.equal(displayMembershipTier('user'), 'Member');
  assert.equal(displayMembershipTier(undefined), 'Member');
  assert.equal(displayMembershipTier('Inner Circle'), 'Inner Circle');
  assert.equal(readMembershipOffer({ id: 'com.example.other' }), null);
  assert.deepEqual(storeSubscriptionIds([{ productId: 'com.onlythefinest.shop.membership.member' }, { productId: 'other' }]), [
    'com.onlythefinest.shop.membership.member',
  ]);
});
