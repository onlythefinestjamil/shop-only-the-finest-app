/**
 * Inner Circle uses expo-iap (OpenIAP) on a dev-client or store build.
 * RevenueCat was not used: it needs a vendor account and a public SDK key.
 * react-native-iap 17 also pulls react-native-nitro-modules. expo-iap 6.7.3
 * ships an Expo config plugin and talks to StoreKit and Play Billing directly.
 * It does not run inside Expo Go. No API key is required or committed.
 *
 * A store purchase is not an app entitlement. Base44 grants membership only
 * after the receipt function in docs/backend/membership-iap.md exists.
 */

import { acceptedMembershipPurchase, canStartPurchase, membershipProductIds, readMembershipOffer, storeSubscriptionIds, type MembershipOffer } from './membershipCatalog';

export type PurchaseOutcome =
  | { status: 'received'; productId: string }
  | { status: 'cancelled' }
  | { status: 'unavailable'; message: string }
  | { status: 'failed'; message: string };

const NOT_READY = 'These subscriptions are not in the store yet, so nothing was charged.';
const STORE_CLOSED = 'In-app purchase is not available in this build. A dev-client or store build is required.';
const IN_PROGRESS = 'A membership purchase is already in progress.';
let purchaseInFlight = false;

type IapModule = typeof import('expo-iap');

async function loadIap(): Promise<IapModule | null> {
  try {
    return await import('expo-iap');
  } catch {
    return null;
  }
}

export async function loadMembershipOffers(platform: string): Promise<MembershipOffer[]> {
  const iap = await loadIap();
  if (!iap) return [];
  try {
    await iap.initConnection();
    const products = await iap.fetchProducts({ skus: membershipProductIds(), type: 'subs' });
    const list = Array.isArray(products) ? products : [];
    return list.flatMap((item) => {
      const offer = readMembershipOffer(item);
      if (!offer) return [];
      if (platform === 'android' && !offer.offerTokenAndroid) return [];
      return [offer];
    });
  } catch {
    return [];
  }
}

export async function readStoreMemberships(): Promise<string[]> {
  const iap = await loadIap();
  if (!iap) return [];
  try {
    await iap.initConnection();
    const active = await iap.getActiveSubscriptions(membershipProductIds());
    const rows = Array.isArray(active) ? active : [];
    return storeSubscriptionIds(rows.map((item) => ({ productId: item.productId, id: item.productId })));
  } catch {
    return [];
  }
}

export async function purchaseMembership(offer: MembershipOffer | undefined, platform: string): Promise<PurchaseOutcome> {
  if (!canStartPurchase(offer, platform) || !offer) {
    return { status: 'unavailable', message: NOT_READY };
  }
  if (purchaseInFlight) return { status: 'unavailable', message: IN_PROGRESS };
  purchaseInFlight = true;
  try {
    const iap = await loadIap();
    if (!iap) return { status: 'unavailable', message: STORE_CLOSED };
    try {
      await iap.initConnection();
    } catch {
      return { status: 'unavailable', message: STORE_CLOSED };
    }
    return await new Promise((resolve) => {
    let settled = false;
    const finish = (outcome: PurchaseOutcome) => {
      if (settled) return;
      settled = true;
      updated.remove();
      failed.remove();
      resolve(outcome);
    };
    const updated = iap.purchaseUpdatedListener(async (purchase) => {
      if (!acceptedMembershipPurchase(purchase.productId)) return;
      await iap.finishTransaction({ purchase, isConsumable: false }).catch(() => {});
      finish({ status: 'received', productId: purchase.productId });
    });
    const failed = iap.purchaseErrorListener((error) => {
      if (iap.isUserCancelledError(error)) {
        finish({ status: 'cancelled' });
        return;
      }
      finish({ status: 'failed', message: NOT_READY });
    });
    const google = offer.offerTokenAndroid
      ? { skus: [offer.productId], subscriptionOffers: [{ sku: offer.productId, offerToken: offer.offerTokenAndroid }] }
      : { skus: [offer.productId] };
    iap.requestPurchase({
      type: 'subs',
      request: {
        apple: { sku: offer.productId },
        google,
      },
    }).catch(() => finish({ status: 'unavailable', message: NOT_READY }));
    });
  } finally {
    purchaseInFlight = false;
  }
}

export async function restoreMembership(): Promise<string[]> {
  return readStoreMemberships();
}
