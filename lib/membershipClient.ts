/**
 * Client of the website's existing membership functions.
 * createStripeCheckout and membershipAccount already run on Base44.
 * This file does not deploy them and does not send a Stripe secret.
 */

import { Linking, Platform } from 'react-native';
import { getBase44Client } from './base44';
import {
  stripeCheckoutRequest,
  WEBSITE_MEMBERSHIP_URL,
  isStripeCheckoutUrl,
  isWebsiteMembershipUrl,
  parseMembershipSessionId,
  readSharedMembership,
  type MembershipPlan,
  type SharedMembership,
} from './membershipStripe';

function payload(response: unknown): unknown {
  if (response && typeof response === 'object' && 'data' in response) {
    return (response as { data?: unknown }).data;
  }
  return response;
}

export async function membershipAuthenticated(): Promise<boolean> {
  try {
    return await getBase44Client().auth.isAuthenticated();
  } catch {
    return false;
  }
}

export async function readMembershipStatus(): Promise<SharedMembership | null> {
  if (!(await membershipAuthenticated())) return null;
  const response = await getBase44Client().functions.invoke('membershipAccount', { action: 'status' });
  return readSharedMembership(payload(response));
}

export async function confirmMembershipReturn(raw: string | null | undefined): Promise<SharedMembership | null> {
  const sessionId = parseMembershipSessionId(raw);
  if (!sessionId || !(await membershipAuthenticated())) return null;
  const response = await getBase44Client().functions.invoke('membershipAccount', { action: 'confirm', sessionId });
  return readSharedMembership(payload(response));
}

async function openAllowed(url: string): Promise<void> {
  if (!isStripeCheckoutUrl(url) && !isWebsiteMembershipUrl(url)) {
    throw new Error('Unable to open membership payment.');
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.assign(url);
    return;
  }
  await Linking.openURL(url);
}

/**
 * Paid tiers open Stripe Checkout. Signed-out native shoppers open the website
 * membership page, which calls the same function. Expo web uses the website's
 * hosted login, then the same checkout. Profile social buttons stay off.
 */
export async function runMembershipPlan(plan: MembershipPlan): Promise<void> {
  if (plan.action === 'blocked') throw new Error(plan.reason);
  if (plan.action === 'website') {
    await openAllowed(WEBSITE_MEMBERSHIP_URL);
    return;
  }
  if (plan.action === 'website-login') {
    const href = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.href : WEBSITE_MEMBERSHIP_URL;
    try {
      getBase44Client().auth.redirectToLogin(href);
      return;
    } catch {
      await openAllowed(WEBSITE_MEMBERSHIP_URL);
      return;
    }
  }
  const base44 = getBase44Client();
  if (plan.action === 'join') {
    await base44.functions.invoke('membershipAccount', { action: 'join' });
    return;
  }
  const response = await base44.functions.invoke('createStripeCheckout', stripeCheckoutRequest(plan.tierId));
  const data = payload(response);
  const url = data && typeof data === 'object' && typeof (data as { url?: unknown }).url === 'string'
    ? (data as { url: string }).url
    : '';
  if (!isStripeCheckoutUrl(url)) throw new Error('Unable to open membership payment.');
  await openAllowed(url);
}

/** Storefront country from the store, when the billing module can read it. Missing means not US. */
export async function readStorefrontCountry(platform: string): Promise<string | null> {
  if (platform === 'web') return null;
  try {
    const iap = await import('expo-iap');
    const reader = (iap as { getStorefront?: () => Promise<unknown> }).getStorefront;
    if (typeof reader !== 'function') return null;
    const value = await reader();
    if (typeof value === 'string') return value;
    if (value && typeof value === 'object' && typeof (value as { countryCode?: unknown }).countryCode === 'string') {
      return (value as { countryCode: string }).countryCode;
    }
    return null;
  } catch {
    return null;
  }
}
