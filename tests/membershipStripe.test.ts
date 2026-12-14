import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { FREE_SHIPPING_THRESHOLD } from '../lib/config';
import { copy } from '../lib/copy';
import { metaForPath } from '../lib/pageMeta';
import { STORE_POLICIES } from '../lib/policies';
import {
  STRIPE_MEMBERSHIP_TIERS,
  WEBSITE_MEMBERSHIP_URL,
  externalMembershipAllowed,
  isStripeCheckoutUrl,
  isWebsiteMembershipUrl,
  parseMembershipSessionId,
  planMembershipCheckout,
  readSharedMembership,
  safeMembershipError,
} from '../lib/membershipStripe';

test('paid tiers match the website and carry no Stripe price or secret', () => {
  assert.deepEqual(STRIPE_MEMBERSHIP_TIERS.map((tier) => tier.id), [
    'inner_circle',
    'otf_member',
    'certified_finest',
    'legacy_dropbox',
    'elite_vault',
  ]);
  assert.equal(STRIPE_MEMBERSHIP_TIERS.filter((tier) => tier.paid).length, 4);
  assert.equal(STRIPE_MEMBERSHIP_TIERS[0].paid, false);
  const source = fs.readFileSync('lib/membershipStripe.ts', 'utf8') + fs.readFileSync('lib/membershipClient.ts', 'utf8');
  assert.equal(source.includes('sk_live'), false);
  assert.equal(source.includes('sk_test'), false);
  assert.equal(/price_[A-Za-z0-9]{6,}/.test(source), false);
  assert.equal(/STRIPE_SECRET_KEY\s*=/.test(source), false);
});

test('external checkout is the website on web and a US storefront on native', () => {
  assert.equal(externalMembershipAllowed('web', null), true);
  assert.equal(externalMembershipAllowed('web', 'DE'), true);
  assert.equal(externalMembershipAllowed('ios', 'US'), true);
  assert.equal(externalMembershipAllowed('ios', 'us'), true);
  assert.equal(externalMembershipAllowed('android', 'US'), true);
  assert.equal(externalMembershipAllowed('ios', 'GB'), false);
  assert.equal(externalMembershipAllowed('ios', null), false);
  assert.equal(externalMembershipAllowed('ios', ''), false);
  assert.equal(externalMembershipAllowed('web', 'US', 'off'), false);
  assert.equal(externalMembershipAllowed('ios', 'US', 'off'), false);
});

test('a signed-in US shopper opens Stripe and a guest opens the website', () => {
  assert.deepEqual(planMembershipCheckout({ tierId: 'otf_member', platform: 'ios', storefrontCountry: 'US', authenticated: true }), {
    action: 'stripe',
    tierId: 'otf_member',
  });
  assert.deepEqual(planMembershipCheckout({ tierId: 'inner_circle', platform: 'web', storefrontCountry: null, authenticated: true }), {
    action: 'join',
    tierId: 'inner_circle',
  });
  assert.equal(planMembershipCheckout({ tierId: 'otf_member', platform: 'ios', storefrontCountry: 'US', authenticated: false }).action, 'website');
  assert.equal(planMembershipCheckout({ tierId: 'otf_member', platform: 'web', storefrontCountry: null, authenticated: false }).action, 'website-login');
  assert.equal(planMembershipCheckout({ tierId: 'elite_vault', platform: 'android', storefrontCountry: 'CA', authenticated: true }).action, 'blocked');
  assert.equal(planMembershipCheckout({ tierId: 'nope', platform: 'web', storefrontCountry: null, authenticated: true }).action, 'blocked');
});

test('checkout urls and session ids stay on the allowlist', () => {
  assert.equal(isStripeCheckoutUrl('https://checkout.stripe.com/c/pay/cs_test_abc'), true);
  assert.equal(isStripeCheckoutUrl('https://billing.stripe.com/p/session/test'), true);
  assert.equal(isStripeCheckoutUrl('https://evil.stripe.com/c/pay/cs_test_abc'), false);
  assert.equal(isStripeCheckoutUrl('http://checkout.stripe.com/c/pay/cs_test_abc'), false);
  assert.equal(isStripeCheckoutUrl('https://user:pass@checkout.stripe.com/c/pay/cs_test_abc'), false);
  assert.equal(isWebsiteMembershipUrl(WEBSITE_MEMBERSHIP_URL), true);
  assert.equal(isWebsiteMembershipUrl('https://www.shoponlythefinest.com/membership'), true);
  assert.equal(isWebsiteMembershipUrl('https://shoponlythefinest.com/membership?session_id=cs_test_abc'), true);
  assert.equal(isWebsiteMembershipUrl('https://shoponlythefinest.com/cart'), false);
  assert.equal(parseMembershipSessionId('https://shoponlythefinest.com/membership?session_id=cs_live_abc123&access_token=nope'), 'cs_live_abc123');
  assert.equal(parseMembershipSessionId('cs_test_abc'), 'cs_test_abc');
  assert.equal(parseMembershipSessionId('https://shoponlythefinest.com/membership?access_token=secret'), null);
  assert.equal(parseMembershipSessionId('not-a-session'), null);
});

test('membership status reads the website payload and hides billing errors', () => {
  assert.deepEqual(readSharedMembership({ member: { tier: 'otf_member', membership_status: 'active', membership_valid_until: '2027-01-01' } }), {
    tier: 'otf_member',
    label: 'OTF Member',
    membershipStatus: 'active',
    validUntil: '2027-01-01',
  });
  assert.equal(readSharedMembership({ member: null }), null);
  assert.equal(readSharedMembership(null), null);
  assert.equal(safeMembershipError(new Error('Select a valid paid membership tier.'), 'fallback'), 'Select a valid paid membership tier.');
  assert.equal(safeMembershipError(new Error('bad sk_live_value'), 'fallback'), 'fallback');
});

test('ported policies and web titles cover the storefront pages', () => {
  assert.deepEqual(STORE_POLICIES.map((policy) => policy.path), [
    '/shipping-policy',
    '/return-policy',
    '/refund-policy',
    '/privacy-policy',
    '/terms-of-service',
  ]);
  const shipping = STORE_POLICIES[0].blocks.map((block) => block.text).join(' ');
  assert.match(shipping, new RegExp(String(FREE_SHIPPING_THRESHOLD)));
  const refundText = STORE_POLICIES.filter((policy) => policy.path === '/return-policy' || policy.path === '/refund-policy')
    .flatMap((policy) => policy.blocks.map((block) => block.text))
    .join(' ');
  assert.match(refundText, /within 10 business days/);
  assert.equal(refundText.includes('5–7'), false);
  assert.equal(refundText.includes('5-7'), false);
  assert.match(copy.faq.shippingA, /10 business days/);
  assert.equal(shipping.toLowerCase().includes('juke'), false);
  assert.equal(metaForPath('/membership').title.includes('Membership'), true);
  assert.equal(metaForPath('/collections/essentials').title.includes('Collections'), true);
  assert.equal(metaForPath('/products/tee').title.includes('Product'), true);
  const readme = fs.readFileSync('legacy/web-storefront/README.md', 'utf8');
  assert.match(readme, /not deployed/i);
  assert.match(readme, /only-the-finest-app/);
  assert.equal(fs.existsSync('legacy/web-storefront/base44/functions/createStripeCheckout/entry.ts'), true);
  assert.equal(fs.existsSync('legacy/web-storefront/docs/ios-launch-plan.md'), true);
});
