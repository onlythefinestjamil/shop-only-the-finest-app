/**
 * Inner Circle membership is an in-app subscription.
 * There is no web checkout. Store product ids are placeholders until Jamil
 * creates them. A store receipt does not unlock the tier; see
 * docs/backend/membership-iap.md.
 */

import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '../components/Button';
import { MEMBERSHIP_SUBSCRIPTIONS } from '../lib/config';
import { loadMembershipOffers, purchaseMembership, restoreMembership } from '../lib/membershipIap';
import type { MembershipOffer } from '../lib/membershipCatalog';
import { useTheme } from '../lib/theme';

type Tier = {
  name: string;
  tagline: string;
  features: string[];
  recommended?: boolean;
};

const TIERS: Tier[] = [
  {
    name: 'Inner Circle',
    tagline: 'Start your journey',
    features: [
      'Early drop notifications via email',
      'Access to the full editorial lookbook',
      'OTF style guides & editorial content',
      'Community access',
    ],
  },
  {
    name: 'OTF Member',
    tagline: 'For the culturally elite',
    features: [
      '48-hour early drop access',
      'Exclusive member-only colorways',
      'Member discounts on all collections',
      'First-look content before anyone else',
      'Priority customer support',
    ],
  },
  {
    name: 'Certified Finest',
    tagline: 'The verified standard',
    features: [
      '24-hour exclusive pre-drop access',
      'Certified Finest badge & recognition',
      'Free shipping on every order',
      'Annual exclusive gift drop',
      'Direct line to the brand team',
      'Archive member pieces',
    ],
    recommended: true,
  },
  {
    name: 'Legacy Dropbox',
    tagline: 'Curated street culture, delivered monthly',
    features: [
      'Monthly curated merch drop shipped to your door',
      'Legacy-exclusive colorways never sold publicly',
      '72-hour early access before all other tiers',
      '15% discount on additional purchases',
      'Exclusive unboxing content & drop previews',
      'Dedicated style advisor',
    ],
  },
  {
    name: 'OTF Elite Vault',
    tagline: 'The pinnacle. The unreachable standard.',
    features: [
      'First access to every drop — before all tiers',
      'Vault-exclusive digital lookbooks & unreleased content',
      '20% discount on all purchases',
      'Free shipping on every order, always',
      'Direct line to OTF brand founders',
      'Elite Vault badge & permanent recognition',
      'VIP invite to brand events & virtual drop reveals',
      'Quarterly curated physical box',
      'Annual exclusive premium archive gift',
    ],
  },
];

export default function MembershipScreen() {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);
  const [offers, setOffers] = useState<MembershipOffer[]>([]);
  const [storeIds, setStoreIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = () => {
    loadMembershipOffers(Platform.OS).then(setOffers).catch(() => setOffers([]));
    restoreMembership().then(setStoreIds).catch(() => setStoreIds([]));
  };

  useEffect(() => {
    loadMembershipOffers(Platform.OS).then(setOffers).catch(() => setOffers([]));
    restoreMembership().then(setStoreIds).catch(() => setStoreIds([]));
  }, []);

  const buy = async (productId: string) => {
    const offer = offers.find((item) => item.productId === productId);
    setBusyId(productId);
    const outcome = await purchaseMembership(offer, Platform.OS);
    setBusyId(null);
    if (outcome.status === 'cancelled') return;
    if (outcome.status === 'received') {
      setNotice('The store accepted the purchase. Inner Circle stays locked until the account service confirms the receipt.');
      refresh();
      return;
    }
    setNotice(outcome.message);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.headerEyebrow}>Exclusive Membership</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>
          The Inner{' '}
          <Text style={s.titleAccent}>Circle</Text>
        </Text>
        <Text style={s.sub}>
          Membership is an in-app subscription. It is not sold on the website. Prices appear after App Store Connect and Play Console have the products.
        </Text>
        {notice ? <Text style={s.notice}>{notice}</Text> : null}
        {offers.length === 0 ? (
          <Text style={s.notice}>Subscription products are not available from the store yet, so purchase and restore do nothing and nothing is charged.</Text>
        ) : null}
        {storeIds.length > 0 ? (
          <Text style={s.notice}>This store account has a subscription. The app does not unlock it until the account service confirms the receipt.</Text>
        ) : null}

        {TIERS.map((tier) => {
          const product = MEMBERSHIP_SUBSCRIPTIONS.find((item) => item.tier === tier.name);
          const offer = offers.find((item) => item.productId === product?.productId);
          const onStore = product ? storeIds.includes(product.productId) : false;
          return (
          <View key={tier.name} style={[s.tierCard, tier.recommended && s.tierRecommended]}>
            {tier.recommended && (
              <View style={s.recommendedBadge}>
                <Text style={s.recommendedText}>RECOMMENDED</Text>
              </View>
            )}
            <View style={s.tierHead}>
              <View style={{ flex: 1 }}>
                <Text style={s.tierName}>{tier.name}</Text>
                <Text style={s.tierTagline}>{tier.tagline}</Text>
              </View>
              {offer?.displayPrice ? <Text style={s.tierTagline}>{offer.displayPrice}</Text> : null}
            </View>

            {tier.features.map((feature) => (
              <View key={feature} style={s.featureRow}>
                <Ionicons name="checkmark" size={14} color={theme.secondary} />
                <Text style={s.featureText}>{feature}</Text>
              </View>
            ))}
            <Button
              label={onStore ? 'Subscribed on this store account' : 'Subscribe'}
              icon="card"
              variant={tier.recommended ? 'primary' : 'secondary'}
              disabled={!offer || onStore}
              loading={busyId === product?.productId}
              onPress={() => {
                if (product) buy(product.productId).catch(() => setNotice('The store could not start the subscription.'));
              }}
              style={{ marginTop: 8 }}
            />
          </View>
          );
        })}
        <Button label="Restore purchases" icon="refresh" variant="ghost" onPress={() => restoreMembership().then((ids) => {
          setStoreIds(ids);
          setNotice(ids.length > 0
            ? 'A previous subscription was found on this store account. It stays locked until the account service confirms the receipt.'
            : 'No membership subscription was found on this store account.');
        }).catch(() => setNotice('Restore is not available in this build.'))} style={{ marginHorizontal: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.abyss },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 4,
    },
    headerEyebrow: {
      color: t.textMuted,
      fontSize: 11,
      letterSpacing: 2.5,
      textTransform: 'uppercase',
      fontFamily: t.fontBodyMedium,
    },
    scroll: { flex: 1 },
    content: { paddingVertical: 18, paddingBottom: 120 },
    title: {
      color: t.text,
      fontSize: 38,
      lineHeight: 44,
      fontFamily: t.fontHeading,
      marginHorizontal: 20,
      marginBottom: 10,
    },
    titleAccent: { color: t.secondary, fontFamily: t.fontHeadingMedium },
    sub: { color: t.textMuted, fontSize: 13, lineHeight: 19, fontFamily: t.fontBody, marginHorizontal: 20, marginBottom: 12 },
    notice: { color: t.warning, fontSize: 13, lineHeight: 18, fontFamily: t.fontBody, marginHorizontal: 20, marginBottom: 14 },
    tierCard: {
      marginHorizontal: 20,
      marginBottom: 18,
      backgroundColor: t.surface,
      borderColor: t.border,
      borderWidth: 1,
      borderRadius: t.cardRadius,
      padding: 18,
    },
    tierRecommended: { borderColor: t.secondary, borderWidth: 1.5 },
    recommendedBadge: {
      position: 'absolute',
      top: -9,
      right: 16,
      backgroundColor: t.secondary,
      borderRadius: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    recommendedText: { color: t.mode === 'dark' ? t.abyss : t.void, fontSize: 9, fontWeight: '800', letterSpacing: 1.5, fontFamily: t.fontBodyBold },
    tierHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 },
    tierName: { color: t.text, fontSize: 22, fontFamily: t.fontHeadingMedium, marginBottom: 3 },
    tierTagline: { color: t.textMuted, fontSize: 12, fontFamily: t.fontBody },
    featureRow: { flexDirection: 'row', gap: 9, alignItems: 'flex-start', marginBottom: 8 },
    featureText: { color: t.textSecondary, fontSize: 12.5, lineHeight: 17, flex: 1, fontFamily: t.fontBody },
  });
