import { MEMBERSHIP_SUBSCRIPTIONS } from './config';

export type MembershipOffer = {
  productId: string;
  title: string;
  description: string;
  displayPrice: string;
  offerTokenAndroid?: string;
};

const PRODUCT_IDS = new Set<string>(MEMBERSHIP_SUBSCRIPTIONS.map((item) => item.productId));

export function membershipProductIds(): string[] {
  return MEMBERSHIP_SUBSCRIPTIONS.map((item) => item.productId);
}

export function isMembershipProduct(productId: string): boolean {
  return PRODUCT_IDS.has(productId);
}

/** A store callback for some other product is not an Inner Circle purchase. */
export function acceptedMembershipPurchase(productId: string | undefined): boolean {
  return typeof productId === 'string' && isMembershipProduct(productId);
}

/** Profile shows a membership tier name. A Base44 role such as "user" stays "Member". */
export function displayMembershipTier(role: string | undefined): string {
  const names: readonly string[] = MEMBERSHIP_SUBSCRIPTIONS.map((item) => item.tier);
  if (role && names.includes(role)) return role;
  return 'Member';
}

/** Read a store product without assuming every expo-iap field is present. */
export function readMembershipOffer(value: unknown): MembershipOffer | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const productId = typeof record.id === 'string' ? record.id : '';
  if (!isMembershipProduct(productId)) return null;
  const offers = Array.isArray(record.subscriptionOffers) ? record.subscriptionOffers : [];
  const first = offers.find((item) => item && typeof item === 'object') as Record<string, unknown> | undefined;
  const token = first && typeof first.offerTokenAndroid === 'string' ? first.offerTokenAndroid : undefined;
  return {
    productId,
    title: typeof record.title === 'string' ? record.title : productId,
    description: typeof record.description === 'string' ? record.description : '',
    displayPrice: typeof record.displayPrice === 'string' ? record.displayPrice : '',
    offerTokenAndroid: token,
  };
}

export function canStartPurchase(offer: MembershipOffer | undefined, platform: string): boolean {
  if (!offer) return false;
  if (platform === 'android') return Boolean(offer.offerTokenAndroid);
  return platform === 'ios';
}

/** Store product ids the device reports. This is not an app entitlement. */
export function storeSubscriptionIds(purchases: { productId?: string; id?: string }[]): string[] {
  const ids = purchases.flatMap((item) => {
    const id = item.productId || item.id || '';
    return isMembershipProduct(id) ? [id] : [];
  });
  return [...new Set(ids)];
}
