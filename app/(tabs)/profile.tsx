/**
 * Profile is the settings screen for a guest shopper. There is no sign-in.
 * Account deletion is a mail request. This screen does not delete a website account.
 */

import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../lib/theme';
import { useAuth } from '../../lib/authContext';
import { useCatalog } from '../../lib/catalogContext';
import { Button } from '../../components/Button';
import { GuestPrompt } from '../../components/GuestPrompt';
import { SectionHeader } from '../../components/SectionHeader';
import { rememberGuestReturn } from '../../lib/guestReturn';
import { copy } from '../../lib/copy';
import { displayMembershipTier } from '../../lib/membershipCatalog';
import { config } from '../../lib/config';
import { SocialLinks } from '../../components/SocialLinks';

export default function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const catalog = useCatalog();
  const router = useRouter();
  const s = styles(theme);

  const deleteSignedIn = () => {
    Alert.alert(copy.legal.deleteSection, copy.legal.deleteConfirm, [
      { text: copy.legal.cancel, style: 'cancel' },
      {
        text: copy.profile.deleteRequest,
        style: 'destructive',
        onPress: () => {
          auth.deleteAccount().catch((error: unknown) => {
            Alert.alert(copy.legal.unableTitle, auth.error ?? (error instanceof Error ? error.message : copy.legal.unableBody));
          });
        },
      },
    ]);
  };

  const handleLogout = async () => {
    await auth.logout();
  };

  // Signed-in view
  if (auth.status === 'signed_in' && auth.user) {
    const u = auth.user;
    return (
      <View style={s.screen}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 96 }} showsVerticalScrollIndicator={false}>
          <View style={s.header}>
            <Text style={s.eyebrow}>MEMBER</Text>
            <Text style={s.title}>Profile</Text>
          </View>

          <View style={s.profileCard}>
            <View style={s.profileRow}>
              <View style={s.avatar}>
                <Text style={s.avatarText}>{(u.full_name || u.email || 'U').charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.userName}>{u.full_name || 'Only The Finest Member'}</Text>
                <Text style={s.userEmail} numberOfLines={2}>{u.email}</Text>
              </View>
              <View style={[s.verifiedPill, u.is_verified ? { borderColor: theme.success } : { borderColor: theme.warning }]}>
                <Ionicons name={u.is_verified ? 'checkmark-circle' : 'time'} size={12} color={u.is_verified ? theme.success : theme.warning} />
                <Text style={[s.verifiedText, { color: u.is_verified ? theme.success : theme.warning }]}>{u.is_verified ? 'Verified' : 'Pending'}</Text>
              </View>
            </View>
            <View style={s.statRow}>
              <View style={s.stat}>
                <Text style={s.statValue}>—</Text>
                <Text style={s.statLabel}>Orders</Text>
              </View>
              <View style={s.statDivider} />
              <View style={s.stat}>
                <Text style={s.statValue}>{displayMembershipTier(u.role)}</Text>
                <Text style={s.statLabel}>Tier</Text>
              </View>
            </View>
          </View>

          <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
            <SectionHeader title="Order History" eyebrow="YOUR PURCHASES" />
            <View style={s.emptyOrders}>
              <Ionicons name="cube-outline" size={40} color={theme.textMuted} />
              <Text style={s.emptyOrdersTitle}>{copy.profile.ordersTitle}</Text>
              <Text style={s.emptyOrdersSub}>{copy.profile.ordersBody}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={copy.profile.ordersLink} style={s.shopLink} onPress={() => router.push('/orders')}>
                <Text style={s.shopLinkText}>{copy.profile.ordersLink} →</Text>
              </Pressable>
            </View>
          </View>

          <View style={{ paddingHorizontal: 20, marginTop: 24, gap: 10 }}>
            <Text style={s.settingsLabel}>{copy.profile.settings}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Privacy, terms, and account deletion" onPress={() => router.push('/legal')}>
              <Text style={s.privacyLink}>Privacy, terms, and account deletion</Text>
            </Pressable>
            <Button
              label={theme.mode === 'dark' ? copy.profile.light : copy.profile.dark}
              icon="contrast"
              variant="secondary"
              onPress={() => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark')}
            />
            <Button label={copy.profile.deleteRequest} icon="trash" variant="secondary" onPress={deleteSignedIn} />
            <Button label={copy.profile.signOut} icon="log-out-outline" variant="ghost" onPress={handleLogout} />
            <SocialLinks />
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 96, paddingHorizontal: 20 }}>
      <Text style={s.eyebrowCenter}>ONLY THE FINEST</Text>
      <Text style={s.authTitle}>Your account</Text>
      {catalog.error ? <Text style={[s.authSub, { color: theme.warning }]}>{catalog.error}</Text> : null}
      {auth.error ? <Text style={[s.authSub, { color: theme.warning }]}>{auth.error}</Text> : null}
      <Text style={s.authSub}>
        Sign in with the same shoponlythefinest.com account. Checkout uses the website Base44 cart. Google, Apple, and Facebook buttons stay off.
      </Text>
      <Button
        label={copy.profile.guestEntry}
        icon="log-in-outline"
        onPress={() => {
          rememberGuestReturn('/profile').catch(() => {});
          auth.loginHosted().catch(() => {});
        }}
        style={{ marginTop: 16 }}
      />
      <Text style={s.settingsLabel}>{copy.profile.settings}</Text>
      <Button
        label={theme.mode === 'dark' ? copy.profile.light : copy.profile.dark}
        icon="contrast"
        variant="secondary"
        onPress={() => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark')}
        style={{ marginTop: 8 }}
      />
      <Button label={copy.profile.privacy} icon="shield-checkmark" variant="secondary" onPress={() => router.push('/legal')} style={{ marginTop: 12 }} />
      <GuestPrompt message="Sign in before deleting an account. Browsing stays open without one." returnTo="/profile" />
      <SocialLinks />
      <Text style={s.authFooter}>
        By continuing you agree to the Only The Finest{' '}
        <Text style={s.footerLink} onPress={() => Linking.openURL(config.termsUrl).catch(() => {})}>Terms</Text>
        {' '}and{' '}
        <Text style={s.footerLink} onPress={() => Linking.openURL(config.privacyPolicyUrl).catch(() => {})}>Privacy Policy</Text>.
      </Text>
    </ScrollView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.abyss },
    header: { paddingHorizontal: 20, marginBottom: 18 },
    eyebrow: { color: t.textMuted, letterSpacing: 3, fontWeight: '700', fontSize: 11 },
    title: { color: t.text, fontSize: 34, fontWeight: '900', letterSpacing: -1, marginTop: 6 },
    profileCard: {
      marginHorizontal: 20,
      backgroundColor: t.surface,
      borderRadius: t.cardRadius,
      borderWidth: 1,
      borderColor: t.border,
      padding: 16,
    },
    profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: t.surfaceAccent, alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: t.text, fontSize: 22, fontWeight: '800' },
    userName: { color: t.text, fontSize: 17, fontWeight: '700' },
    userEmail: { color: t.textMuted, fontSize: 13, marginTop: 2 },
    verifiedPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    verifiedText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
    statRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: t.borderSubtle },
    stat: { flex: 1, alignItems: 'center' },
    statDivider: { width: 1, height: 30, backgroundColor: t.borderSubtle },
    statValue: { color: t.text, fontSize: 18, fontWeight: '800' },
    statLabel: { color: t.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 1, marginTop: 2 },
    ordersLoading: { alignItems: 'center', gap: 10, paddingVertical: 30 },
    loadingText: { color: t.textMuted, fontSize: 13 },
    emptyOrders: { marginTop: 8, alignItems: 'center', paddingVertical: 28, backgroundColor: t.surface, borderRadius: t.cardRadius, borderWidth: 1, borderColor: t.border, paddingHorizontal: 20, gap: 8 },
    emptyOrdersTitle: { color: t.text, fontSize: 16, fontWeight: '700', marginTop: 10 },
    emptyOrdersSub: { color: t.textMuted, fontSize: 13, marginTop: 2 },
    shopLink: { marginTop: 12, padding: 8 },
    shopLinkText: { color: t.secondary, fontSize: 13, fontWeight: '700' },
    orderCard: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      backgroundColor: t.surface, borderRadius: t.cardRadius, borderWidth: 1, borderColor: t.border, padding: 14,
    },
    orderNumber: { color: t.text, fontSize: 15, fontWeight: '700' },
    orderDate: { color: t.textMuted, fontSize: 12, marginTop: 2 },
    orderItems: { color: t.textSecondary, fontSize: 11, marginTop: 2 },
    orderTotal: { color: t.text, fontSize: 17, fontWeight: '800' },
    brandMark: { alignItems: 'center', marginBottom: 16 },
    logoBox: { width: 72, height: 72, borderRadius: 16, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: t.border },
    logoText: { color: t.text, fontSize: 22, fontWeight: '900', letterSpacing: 2 },
    eyebrowCenter: { color: t.textMuted, letterSpacing: 4, fontWeight: '700', fontSize: 11, textAlign: 'center' },
    authTitle: { color: t.text, fontSize: 26, fontWeight: '900', letterSpacing: -0.5, textAlign: 'center', marginTop: 8 },
    authSub: { color: t.textMuted, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 8, paddingHorizontal: 12 },
    authCard: {
      marginTop: 20,
      backgroundColor: t.surface,
      borderRadius: t.cardRadius,
      borderWidth: 1,
      borderColor: t.border,
      padding: 20,
    },
    inputLabel: { color: t.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginTop: 14, marginBottom: 6 },
    input: { backgroundColor: t.surfaceMuted, borderColor: t.border, borderWidth: 1, borderRadius: t.buttonRadius, paddingHorizontal: 14, paddingVertical: 13, color: t.text, fontSize: 15, fontWeight: '600' },
    errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${t.error}18`, borderColor: `${t.error}44`, borderWidth: 1, borderRadius: t.buttonRadius, paddingHorizontal: 12, paddingVertical: 10, marginTop: 14 },
    errorText: { color: t.error, fontSize: 12, fontWeight: '600', flex: 1 },
    noticeText: { color: t.textSecondary, fontSize: 13, fontWeight: '600', marginTop: 14, lineHeight: 18 },
    legalRow: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
    settingsLabel: { color: t.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.3, textAlign: 'center', marginTop: 28 },
    privacyLink: { color: t.secondary, fontSize: 14, fontWeight: '700', textAlign: 'center', paddingVertical: 8 },
    footerLink: { color: t.secondary, fontSize: 11, fontWeight: '700', textDecorationLine: 'underline' },
    socialRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 14 },
  socialBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, alignItems: 'center', justifyContent: 'center' },
  authSwitchRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, paddingHorizontal: 4 },
    authSwitchText: { color: t.secondary, fontSize: 13, fontWeight: '600' },
    authFooter: { color: t.textTertiary, fontSize: 11, textAlign: 'center', marginTop: 20, lineHeight: 16, paddingHorizontal: 20 },
  });
