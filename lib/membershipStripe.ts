/**
 * Shared Stripe membership. The website's createStripeCheckout and
 * membershipAccount functions stay the source of truth. This module does not
 * call Stripe and does not contain a secret or publishable key. Price ids
 * stay in Base44 secrets.
 */

import { EXTERNAL_MEMBERSHIP_CHECKOUT } from './launchFlags';

export const WEBSITE_MEMBERSHIP_URL = 'https://shoponlythefinest.com/membership';
export const STRIPE_CHECKOUT_HOSTS = new Set(['checkout.stripe.com', 'billing.stripe.com']);
const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]+$/;

export type StripeTierId = 'inner_circle' | 'otf_member' | 'certified_finest' | 'legacy_dropbox' | 'elite_vault';

export type StripeTier = {
  id: StripeTierId;
  name: string;
  tagline: string;
  priceLabel: string;
  period: string;
  paid: boolean;
  recommended?: boolean;
  perks: string[];
};

/** Display copy from the website membership page. Stripe charges the server price. */
export const STRIPE_MEMBERSHIP_TIERS: StripeTier[] = [
  {
    id: 'inner_circle',
    name: 'Inner Circle',
    tagline: 'Start your journey',
    priceLabel: 'Free',
    period: '',
    paid: false,
    perks: [
      'Early drop notifications via email',
      'Access to the full editorial lookbook',
      'OTF style guides and editorial content',
      'Community access',
    ],
  },
  {
    id: 'otf_member',
    name: 'OTF Member',
    tagline: 'For the culturally elite',
    priceLabel: '$9.99',
    period: '/mo',
    paid: true,
    perks: [
      '48-hour early drop access',
      'Exclusive member-only colorways',
      'Member discounts on all collections',
      'First-look content before anyone else',
      'Priority customer support',
    ],
  },
  {
    id: 'certified_finest',
    name: 'Certified Finest',
    tagline: 'The verified standard',
    priceLabel: '$24.99',
    period: '/mo',
    paid: true,
    recommended: true,
    perks: [
      '24-hour exclusive pre-drop access',
      'Certified Finest badge and recognition',
      'Free shipping on every order',
      'Annual exclusive gift drop',
      'Direct line to the brand team',
      'Archive member pieces',
    ],
  },
  {
    id: 'legacy_dropbox',
    name: 'Legacy Dropbox',
    tagline: 'Curated street culture, delivered monthly',
    priceLabel: '$49.99',
    period: '/mo',
    paid: true,
    perks: [
      'Monthly curated merch drop shipped to your door',
      'Legacy-exclusive colorways never sold publicly',
      '72-hour early access before all other tiers',
      '15% discount on additional purchases',
      'Exclusive unboxing content and drop previews',
      'Dedicated style advisor',
    ],
  },
  {
    id: 'elite_vault',
    name: 'OTF Elite Vault',
    tagline: 'The pinnacle. The unreachable standard.',
    priceLabel: '$129.99',
    period: '/mo',
    paid: true,
    perks: [
      'First access to every drop, before all tiers',
      'Vault-exclusive lookbooks and unreleased content',
      '20% discount on all purchases',
      'Free shipping on every order',
      'Direct line to the brand founders',
      'Elite Vault badge',
      'VIP invite to brand events and virtual drop reveals',
      'Quarterly curated physical box',
      'Annual exclusive archive gift',
    ],
  },
];

export type SharedMembership = {
  tier: string;
  label: string;
  membershipStatus: string;
  validUntil: string;
};

export type MembershipPlan =
  | { action: 'stripe'; tierId: StripeTierId }
  | { action: 'join'; tierId: StripeTierId }
  | { action: 'website-login' }
  | { action: 'website' }
  | { action: 'blocked'; reason: string };

/** Live createStripeCheckout sends the shopper to the www membership URL, which redirects to the apex. */
export function stripeCheckoutRequest(tierId: string): { tier: string; returnTo: 'app' } {
  return { tier: tierId, returnTo: 'app' };
}

export function stripeTier(id: string | null | undefined): StripeTier | null {
  return STRIPE_MEMBERSHIP_TIERS.find((tier) => tier.id === id) ?? null;
}

/**
 * Web always uses the website's Stripe checkout.
 * Native link-out is only for a known US storefront while the flag is `us`.
 * A missing storefront fails closed so a non-US device never sees the link.
 */
export function externalMembershipAllowed(
  platform: string,
  storefrontCountry: string | null,
  mode: string = EXTERNAL_MEMBERSHIP_CHECKOUT,
): boolean {
  if (mode === 'off') return false;
  if (platform === 'web') return mode === 'us' || mode === 'on';
  if (mode !== 'us') return false;
  return (storefrontCountry ?? '').trim().toUpperCase() === 'US';
}

export function planMembershipCheckout(input: {
  tierId: string;
  platform: string;
  storefrontCountry: string | null;
  authenticated: boolean;
}): MembershipPlan {
  const tier = stripeTier(input.tierId);
  if (!tier) return { action: 'blocked', reason: 'That membership is not offered.' };
  if (!externalMembershipAllowed(input.platform, input.storefrontCountry)) {
    return {
      action: 'blocked',
      reason: 'Membership checkout is limited to the US storefront. A separate store subscription is not offered.',
    };
  }
  if (!input.authenticated) return { action: input.platform === 'web' ? 'website-login' : 'website' };
  if (tier.paid) return { action: 'stripe', tierId: tier.id };
  return { action: 'join', tierId: tier.id };
}

export function isStripeCheckoutUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && STRIPE_CHECKOUT_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

export function isWebsiteMembershipUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const path = url.pathname.replace(/\/+$/, '') || '/';
    return url.protocol === 'https:'
      && !url.username
      && !url.password
      && (host === 'shoponlythefinest.com' || host === 'www.shoponlythefinest.com')
      && path === '/membership';
  } catch {
    return false;
  }
}

/** Accept only a Stripe Checkout session id. Tokens and other query keys are ignored. */
export function parseMembershipSessionId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const direct = raw.trim();
  if (SESSION_ID.test(direct)) return direct;
  try {
    const url = new URL(raw);
    const id = url.searchParams.get('session_id');
    if (id && SESSION_ID.test(id)) return id;
  } catch {
    return null;
  }
  return null;
}

export function readSharedMembership(value: unknown): SharedMembership | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as { member?: unknown };
  const member = 'member' in record ? record.member : value;
  if (!member || typeof member !== 'object') return null;
  const row = member as Record<string, unknown>;
  const tier = typeof row.tier === 'string' ? row.tier : '';
  const membershipStatus = typeof row.membership_status === 'string' ? row.membership_status : '';
  if (!tier || !membershipStatus) return null;
  return {
    tier,
    label: stripeTier(tier)?.name ?? tier,
    membershipStatus,
    validUntil: typeof row.membership_valid_until === 'string' ? row.membership_valid_until : '',
  };
}

/** Never show a billing credential if a function error includes one. */
export function safeMembershipError(error: unknown, fallback: string): string {
  const message = error instanceof Error && error.message ? error.message : fallback;
  if (/sk_|rk_|whsec_|price_|api[_-]?key|secret/i.test(message)) return fallback;
  return message.slice(0, 240);
}
