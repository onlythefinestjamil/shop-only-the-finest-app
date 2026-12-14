import { secrets } from 'base44:runtime';
import { membershipTiers } from './membershipTiers.ts';
import { writeShopifyMembership } from './shopifyMembershipAdmin.ts';

export { membershipTiers };

export async function stripeRequest(path, form = null) {
  const key = secrets.get('STRIPE_SECRET_KEY');
  if (!key) throw new Error('Secure billing credentials are not configured.');
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    signal: AbortSignal.timeout(10000),
    method: form ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Stripe-Version': '2024-06-20', ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    ...(form ? { body: new URLSearchParams(form) } : {}),
  });
  if (!response.ok) {
    // Stripe's raw authentication errors can contain part of an API key. Never return them.
    const error = new Error(response.status === 401
      ? 'Stripe rejected the saved billing credentials. Please update the secure Stripe key.'
      : `Billing verification failed (${response.status}). Your paid membership has not been changed.`);
    error.status = 503;
    throw error;
  }
  return response.json();
}

async function allStripePages(path, parameters) {
  const results = [];
  let cursor = null;
  do {
    const query = new URLSearchParams({ ...parameters, limit: '100', ...(cursor ? { starting_after: cursor } : {}) });
    const page = await stripeRequest(`${path}?${query}`);
    results.push(...page.data);
    cursor = page.has_more ? page.data.at(-1)?.id : null;
    if (page.has_more && !cursor) throw new Error('Billing returned an incomplete page.');
  } while (cursor);
  return results;
}

export function subscriptionMembership(subscription) {
  // A subscription remains entitled while its status is active/trialing AND its current
  // billing period has not ended. cancel_at_period_end / cancel_at do NOT revoke access
  // immediately — Stripe keeps the subscription active until current_period_end, then
  // transitions the status to canceled/expired, which is handled by the status check below.
  // pause_collection suspends entitlement immediately (paused = no access).
  if (!['active', 'trialing'].includes(subscription.status) || subscription.pause_collection) return null;
  let best = null;
  for (const item of subscription.items?.data || []) {
    const tier = Object.keys(membershipTiers).find(name => membershipTiers[name].priceSecret && secrets.get(membershipTiers[name].priceSecret) === item.price?.id);
    const end = subscription.current_period_end || item.current_period_end;
    if (!tier || !end || end * 1000 <= Date.now()) continue;
    if (!best || membershipTiers[tier].rank > membershipTiers[best.tier].rank) {
      best = { tier, membership_status: 'active', membership_valid_until: new Date(end * 1000).toISOString(), stripe_subscription_id: subscription.id, stripe_customer_id: typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id, subscription_item_id: item.id };
    }
  }
  return best;
}

export async function resolveStripeMembership(email, userId) {
  const customers = await allStripePages('customers', { email });
  let best = null;
  for (const customer of customers) {
    if (customer.email?.toLowerCase() !== email.toLowerCase()) continue;
    if (customer.metadata?.base44_user_id && customer.metadata.base44_user_id !== userId) continue;
    const subscriptions = await allStripePages('subscriptions', { customer: customer.id, status: 'all' });
    for (const subscription of subscriptions) {
      if (subscription.metadata?.base44_user_id && subscription.metadata.base44_user_id !== userId) continue;
      const candidate = subscriptionMembership(subscription);
      if (candidate && (!best || membershipTiers[candidate.tier].rank > membershipTiers[best.tier].rank)) best = candidate;
    }
  }
  return best || { tier: 'inner_circle', membership_status: 'free', membership_valid_until: '', stripe_subscription_id: '', stripe_customer_id: customers.find(customer => customer.email?.toLowerCase() === email.toLowerCase() && (!customer.metadata?.base44_user_id || customer.metadata.base44_user_id === userId))?.id || '' };
}

export async function findMember(client, user) {
  const owned = await client.asServiceRole.entities.MemberSubscriber.filter({ member_user_id: user.id }, { sort: '-updated_date', limit: 1 });
  if (owned.items[0]) return owned.items[0];
  const escaped = user.email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const page = await client.asServiceRole.entities.MemberSubscriber.filter({ email: { $regex: `^${escaped}$`, $options: 'i' } }, { sort: '-updated_date', limit: 1 });
  const member = page.items[0] || null;
  if (member?.member_user_id && member.member_user_id !== user.id) throw new Error('This membership belongs to another account.');
  return member;
}

export async function saveVerifiedMembership(client, user, existing, entitlement, name) {
  const data = {
    email: user.email.toLowerCase(), name: String(name || existing?.name || user.full_name || '').slice(0, 200),
    member_user_id: user.id, tier: entitlement.tier, membership_status: entitlement.membership_status,
    membership_verified_at: new Date().toISOString(), membership_valid_until: entitlement.membership_valid_until,
    stripe_customer_id: entitlement.stripe_customer_id || '', stripe_subscription_id: entitlement.stripe_subscription_id || '',
    shopify_sync_status: 'pending',
  };
  const entity = client.asServiceRole.entities.MemberSubscriber;
  return existing ? entity.update(existing.id, data) : entity.create({ ...data, notify_drops: true });
}

export async function synchronizeVerifiedMembership(client, member) {
  const value = membershipTiers[member.tier].value;
  const entity = client.asServiceRole.entities.MemberSubscriber;
  try {
    const id = await writeShopifyMembership(member, value);
    return await entity.update(member.id, { shopify_customer_id: id, shopify_membership_tier: value, shopify_sync_status: 'synced', shopify_sync_error: '', shopify_synced_at: new Date().toISOString() });
  } catch (error) {
    // Keep a retryable state; a failed Shopify write must never masquerade as a completed sync.
    return await entity.update(member.id, { shopify_sync_status: 'blocked', shopify_sync_error: String(error.message).slice(0, 1000) });
  }
}

export function publicMembership(member) {
  if (!member) return null;
  const tier = membershipTiers[member.tier];
  return { id: member.id, email: member.email, name: member.name, tier: member.tier, membership_status: member.membership_status, membership_valid_until: member.membership_valid_until, discount_percent: tier.percent, shopify_membership_tier: tier.value, shopify_customer_id: member.shopify_customer_id || null, shopify_sync_status: member.shopify_sync_status, shopify_sync_error: member.shopify_sync_error || null };
}