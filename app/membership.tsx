/**
 * Membership uses the same Stripe subscription as shoponlythefinest.com.
 * Expo web calls the website's functions. Native US storefronts open Stripe
 * Checkout in the browser. Store billing stays off.
 */

import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import * as ExpoLinking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button } from '../components/Button';
import { GuestPrompt } from '../components/GuestPrompt';
import { gateGuestAction } from '../lib/guestMode';
import { PageMeta } from '../components/PageMeta';
import { copy } from '../lib/copy';
import {
  confirmMembershipReturn,
  membershipAuthenticated,
  readMembershipStatus,
  readStorefrontCountry,
  runMembershipPlan,
} from '../lib/membershipClient';
import {
  STRIPE_MEMBERSHIP_TIERS,
  externalMembershipAllowed,
  parseMembershipSessionId,
  planMembershipCheckout,
  safeMembershipError,
  type SharedMembership,
} from '../lib/membershipStripe';
import { useTheme } from '../lib/theme';

export default function MembershipScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ session_id?: string }>();
  const linked = ExpoLinking.useURL();
  const s = styles(theme);
  const sessionId = parseMembershipSessionId(params.session_id) ?? parseMembershipSessionId(linked);
  const [country, setCountry] = useState<string | null>(null);
  const [ready, setReady] = useState(Platform.OS === 'web');
  const [member, setMember] = useState<SharedMembership | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const storefront = Platform.OS === 'web' ? null : await readStorefrontCountry(Platform.OS);
    setCountry(storefront);
    setReady(true);
    const signedIn = await membershipAuthenticated();
    if (sessionId && !signedIn) {
      setNotice(copy.membership.returnUnsigned);
      setMember(null);
      return;
    }
    try {
      const next = sessionId ? await confirmMembershipReturn(sessionId) : await readMembershipStatus();
      setMember(next);
      if (sessionId && next?.membershipStatus === 'active') setNotice(copy.membership.active);
      else if (sessionId && signedIn && next?.membershipStatus !== 'active') setNotice(copy.membership.notActive);
    } catch (error) {
      setNotice(safeMembershipError(error, copy.membership.failed));
    }
  }, [sessionId]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (!active) return;
      refresh().catch(() => {
        if (active) setReady(true);
      });
    }, 0);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh().catch(() => {});
    });
    return () => {
      active = false;
      clearTimeout(timer);
      subscription.remove();
    };
  }, [refresh]);

  const allowed = externalMembershipAllowed(Platform.OS, country);

  const buy = async (tierId: string) => {
    setBusyId(tierId);
    setNotice(null);
    try {
      const authenticated = await membershipAuthenticated();
      if (gateGuestAction('membership', authenticated) === 'sign-in') {
        setNotice(copy.membership.signIn);
        return;
      }
      const plan = planMembershipCheckout({
        tierId,
        platform: Platform.OS,
        storefrontCountry: country,
        authenticated,
      });
      if (plan.action === 'blocked') {
        setNotice(plan.reason);
        return;
      }
      await runMembershipPlan(plan);
      if (plan.action === 'join') {
        setNotice(copy.membership.joined);
        const next = await readMembershipStatus();
        setMember(next);
      }
    } catch (error) {
      setNotice(safeMembershipError(error, copy.membership.failed));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <PageMeta path="/membership" />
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
        <Text style={s.sub}>{copy.membership.intro}</Text>
        {member ? (
          <Text style={s.notice}>
            {copy.membership.current} {member.label}. {member.membershipStatus === 'active' ? copy.membership.active : member.membershipStatus}
          </Text>
        ) : null}
        {notice ? <Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text> : null}
        {notice === copy.membership.signIn ? <GuestPrompt message={copy.membership.signIn} returnTo="/membership" /> : null}
        {ready && !allowed ? <Text style={s.notice}>{copy.membership.notUs}</Text> : null}

        {STRIPE_MEMBERSHIP_TIERS.map((tier) => {
          const current = member?.tier === tier.id && (member.membershipStatus === 'active' || !tier.paid);
          return (
            <View key={tier.id} style={[s.tierCard, tier.recommended && s.tierRecommended]}>
              {tier.recommended ? (
                <View style={s.recommendedBadge}>
                  <Text style={s.recommendedText}>RECOMMENDED</Text>
                </View>
              ) : null}
              <View style={s.tierHead}>
                <View style={{ flex: 1 }}>
                  <Text style={s.tierName}>{tier.name}</Text>
                  <Text style={s.tierTagline}>{tier.tagline}</Text>
                </View>
                <Text style={s.tierTagline}>{tier.priceLabel}{tier.period}</Text>
              </View>
              {tier.perks.map((perk) => (
                <View key={perk} style={s.featureRow}>
                  <Ionicons name="checkmark" size={14} color={theme.secondary} />
                  <Text style={s.featureText}>{perk}</Text>
                </View>
              ))}
              <Button
                label={current ? copy.membership.currentTier : tier.paid ? copy.membership.pay : copy.membership.join}
                icon={tier.paid ? 'open-outline' : 'person-add'}
                variant={tier.recommended ? 'primary' : 'secondary'}
                disabled={!ready || !allowed || current}
                loading={busyId === tier.id}
                onPress={() => { buy(tier.id).catch(() => setNotice(copy.membership.failed)); }}
                style={{ marginTop: 8 }}
              />
            </View>
          );
        })}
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
