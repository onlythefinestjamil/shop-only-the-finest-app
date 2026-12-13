/**
 * Profile — customer accounts (sign in / register / OTP verify) and order
 * history. The live Base44 app has no Orders entity, so this screen does not
 * call entities.Orders. Email sign-in shows validation and server errors.
 */

import { useRef, useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../lib/theme';
import { useAuth } from '../../lib/authContext';
import { useCatalog } from '../../lib/catalogContext';
import { Button } from '../../components/Button';
import { SectionHeader } from '../../components/SectionHeader';
import { authErrorMessage } from '../../lib/authSession';
import { copy } from '../../lib/copy';
import { displayMembershipTier } from '../../lib/membershipCatalog';
import { config } from '../../lib/config';
import { emailEntry, iosKeyboardBehavior, newPasswordEntry, otpEntry, passwordEntry } from '../../lib/textEntry';

type Mode = 'login' | 'register' | 'otp' | 'reset';

export default function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const catalog = useCatalog();
  const router = useRouter();
  const s = styles(theme);

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const passwordRef = useRef<TextInput>(null);
  const otpRef = useRef<TextInput>(null);
  const otpPasswordRef = useRef<TextInput>(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const shownError = localError || auth.error;

  const handleLogin = async () => {
    setNotice(null);
    if (!email.trim() || !password) {
      setLocalError('Enter your email and password.');
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      await auth.login(email, password);
    } catch (error) {
      setLocalError(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async () => {
    setNotice(null);
    if (!email.trim() || !password) {
      setLocalError('Enter an email and password to create an account.');
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      await auth.register(email, password);
      setNotice('Account created. Enter the verification code sent to your email.');
      setMode('otp');
    } catch (error) {
      setLocalError(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    setNotice(null);
    if (!email.trim() || !otp.trim() || !password) {
      setLocalError('Enter your email, the verification code, and your password.');
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      await auth.verifyOtp(email, otp, password);
    } catch (error) {
      setLocalError(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setNotice(null);
    if (!email.trim()) {
      setLocalError('Enter your email to resend the code.');
      return;
    }
    setLocalError(null);
    try {
      await auth.resendOtp(email);
      setNotice('A new verification code was sent.');
    } catch (error) {
      setLocalError(authErrorMessage(error));
    }
  };

  const handleSocial = async (provider: 'google' | 'apple' | 'facebook') => {
    if (busy) return;
    setNotice(null);
    setLocalError(null);
    setBusy(true);
    try {
      await auth.loginSocial(provider);
    } catch (error) {
      setLocalError(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setNotice(null);
    if (!email.trim()) {
      setLocalError('Enter the email on your account.');
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      await auth.requestPasswordReset(email);
      setNotice(`If an account exists for ${email.trim()}, a reset link is on its way.`);
    } catch (error) {
      setLocalError(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = () => {
    setLocalError(null);
    Alert.alert(
      copy.legal.deleteSection,
      copy.legal.deleteConfirm,
      [
        { text: copy.legal.cancel, style: 'cancel' },
        {
          text: copy.legal.deleteAction,
          style: 'destructive',
          onPress: () => {
            setBusy(true);
            auth.deleteAccount()
              .catch((error) => setLocalError(authErrorMessage(error)))
              .finally(() => setBusy(false));
          },
        },
      ],
    );
  };

  const handleLogout = async () => {
    await auth.logout();
    setMode('login');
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
            <Pressable accessibilityRole="button" accessibilityLabel="Privacy, terms, and account deletion" onPress={() => router.push('/legal')}>
              <Text style={s.privacyLink}>Privacy, terms, and account deletion</Text>
            </Pressable>
            {shownError ? (
              <View style={s.errorBox}>
                <Ionicons name="alert-circle" size={14} color={theme.error} />
                <Text style={s.errorText}>{shownError}</Text>
              </View>
            ) : null}
            <Button
              label={theme.mode === 'dark' ? copy.profile.light : copy.profile.dark}
              icon="contrast"
              variant="secondary"
              onPress={() => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark')}
            />
            <Button label={copy.profile.signOut} icon="log-out-outline" variant="ghost" onPress={handleLogout} />
            <Button label={copy.profile.delete} icon="trash-outline" variant="ghost" onPress={handleDeleteAccount} loading={busy} />
          </View>
        </ScrollView>
      </View>
    );
  }

  // Signed-out / auth views
  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? iosKeyboardBehavior : undefined}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 96, paddingHorizontal: 20 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable accessible={false} onPress={Keyboard.dismiss} style={{ flexGrow: 1 }}>
        <View style={s.brandMark}>
          <View style={s.logoBox}>
            <Text style={s.logoText}>OTF</Text>
          </View>
        </View>
        <Text style={s.eyebrowCenter}>ONLY THE FINEST</Text>
        <Text style={s.authTitle}>
          {mode === 'login' ? copy.profile.welcome : mode === 'register' ? 'Join The Culture' : mode === 'otp' ? 'Verify Your Email' : 'Reset Password'}
        </Text>
        {catalog.error ? <Text style={[s.authSub, { color: theme.warning }]}>{catalog.error}</Text> : null}
        <Text style={s.authSub}>
          {mode === 'login'
            ? 'Sign in to your account to track orders and unlock member access.'
            : mode === 'register'
              ? 'Create an account to join the finest. Crafted for the chosen.'
              : mode === 'otp'
                ? 'Enter the code we sent to your email to complete registration.'
                : "Enter your email and we'll send you a reset link."}
        </Text>

        <View style={s.authCard}>
          {mode !== 'otp' && mode !== 'reset' && (
            <>
              <Text style={s.inputLabel}>EMAIL</Text>
              <TextInput
                style={s.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.textMuted}
                {...emailEntry}
                blurOnSubmit={false}
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
              <Text style={s.inputLabel}>PASSWORD</Text>
              <TextInput
                ref={passwordRef}
                style={s.input}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={theme.textMuted}
                {...(mode === 'register' ? newPasswordEntry : passwordEntry)}
                onSubmitEditing={mode === 'register' ? handleRegister : handleLogin}
              />
            </>
          )}
          {mode === 'otp' && (
            <>
              <Text style={s.inputLabel}>EMAIL</Text>
              <TextInput
                style={s.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.textMuted}
                {...emailEntry}
                blurOnSubmit={false}
                onSubmitEditing={() => otpRef.current?.focus()}
              />
              <Text style={s.inputLabel}>VERIFICATION CODE</Text>
              <TextInput
                ref={otpRef}
                style={s.input}
                value={otp}
                onChangeText={setOtp}
                placeholder="6-digit code"
                placeholderTextColor={theme.textMuted}
                {...otpEntry}
                blurOnSubmit={false}
                onSubmitEditing={() => otpPasswordRef.current?.focus()}
              />
              <Text style={s.inputLabel}>PASSWORD</Text>
              <TextInput
                ref={otpPasswordRef}
                style={s.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                placeholderTextColor={theme.textMuted}
                {...passwordEntry}
                onSubmitEditing={handleVerify}
              />
            </>
          )}
          {mode === 'reset' && (
            <>
              <Text style={s.inputLabel}>EMAIL</Text>
              <TextInput
                style={s.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.textMuted}
                {...emailEntry}
                returnKeyType="go"
                onSubmitEditing={handleReset}
              />
            </>
          )}

          {shownError ? (
            <View style={s.errorBox}>
              <Ionicons name="alert-circle" size={14} color={theme.error} />
              <Text style={s.errorText}>{shownError}</Text>
            </View>
          ) : null}
          {notice ? <Text style={s.noticeText}>{notice}</Text> : null}

          {(mode === 'login' || mode === 'register') && (
            <View style={s.socialRow}>
              <Pressable accessibilityRole="button" style={s.socialBtn} accessibilityLabel="Sign in with Google" onPress={() => handleSocial('google')} disabled={busy}>
                <Ionicons name="logo-google" size={19} color={theme.text} />
              </Pressable>
              <Pressable accessibilityRole="button" style={s.socialBtn} accessibilityLabel="Sign in with Apple" onPress={() => handleSocial('apple')} disabled={busy}>
                <Ionicons name="logo-apple" size={20} color={theme.text} />
              </Pressable>
              <Pressable accessibilityRole="button" style={s.socialBtn} accessibilityLabel="Sign in with Facebook" onPress={() => handleSocial('facebook')} disabled={busy}>
                <Ionicons name="logo-facebook" size={19} color={theme.text} />
              </Pressable>
            </View>
          )}
          {mode === 'login' && (
            <>
              <Button label={copy.profile.signIn} icon="enter" onPress={handleLogin} loading={busy} style={{ marginTop: 16 }} />
              <View style={s.authSwitchRow}>
                <Pressable onPress={() => setMode('register')}><Text style={s.authSwitchText}>Create account</Text></Pressable>
                <Pressable onPress={() => setMode('reset')}><Text style={s.authSwitchText}>Forgot password?</Text></Pressable>
              </View>
            </>
          )}
          {mode === 'register' && (
            <>
              <Button label="Create Account" icon="person-add" onPress={handleRegister} loading={busy} style={{ marginTop: 16 }} />
              <View style={s.authSwitchRow}>
                <Pressable onPress={() => setMode('login')}><Text style={s.authSwitchText}>← Back to sign in</Text></Pressable>
              </View>
            </>
          )}
          {mode === 'otp' && (
            <>
              <Button label="Verify & Sign In" icon="shield-checkmark" onPress={handleVerify} loading={busy} style={{ marginTop: 16 }} />
              <View style={s.authSwitchRow}>
                <Pressable onPress={handleResend}><Text style={s.authSwitchText}>Resend code</Text></Pressable>
                <Pressable onPress={() => setMode('login')}><Text style={s.authSwitchText}>← Back</Text></Pressable>
              </View>
            </>
          )}
          {mode === 'reset' && (
            <>
              <Button label="Send Reset Link" icon="mail" onPress={handleReset} loading={busy} style={{ marginTop: 16 }} />
              <View style={s.authSwitchRow}>
                <Pressable onPress={() => setMode('login')}><Text style={s.authSwitchText}>← Back to sign in</Text></Pressable>
              </View>
            </>
          )}
        </View>

        <Button
          label={theme.mode === 'dark' ? copy.profile.light : copy.profile.dark}
          icon="contrast"
          variant="secondary"
          onPress={() => theme.setMode(theme.mode === 'dark' ? 'light' : 'dark')}
          style={{ marginTop: 18 }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={copy.profile.privacy} onPress={() => router.push('/legal')} style={{ marginTop: 18 }}>
          <Text style={s.privacyLink}>{copy.profile.privacy}</Text>
        </Pressable>
        <Text style={s.authFooter}>
          By continuing you agree to the Only The Finest{' '}
          <Text style={s.footerLink} onPress={() => Linking.openURL(config.termsUrl).catch(() => {})}>Terms</Text>
          {' '}and{' '}
          <Text style={s.footerLink} onPress={() => Linking.openURL(config.privacyPolicyUrl).catch(() => {})}>Privacy Policy</Text>.
        </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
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
    privacyLink: { color: t.secondary, fontSize: 14, fontWeight: '700', textAlign: 'center', paddingVertical: 8 },
    footerLink: { color: t.secondary, fontSize: 11, fontWeight: '700', textDecorationLine: 'underline' },
    socialRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 14 },
  socialBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, alignItems: 'center', justifyContent: 'center' },
  authSwitchRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, paddingHorizontal: 4 },
    authSwitchText: { color: t.secondary, fontSize: 13, fontWeight: '600' },
    authFooter: { color: t.textTertiary, fontSize: 11, textAlign: 'center', marginTop: 20, lineHeight: 16, paddingHorizontal: 20 },
  });
