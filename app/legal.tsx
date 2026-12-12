/**
 * Privacy, terms, and account deletion.
 * Signed-out shoppers can open the legal pages. Deletion is available after sign-in.
 */

import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTheme } from '../lib/theme';
import { useAuth } from '../lib/authContext';
import { config } from '../lib/config';
import { authErrorMessage } from '../lib/authSession';
import { Button } from '../components/Button';

export default function LegalScreen() {
  const theme = useTheme();
  const router = useRouter();
  const auth = useAuth();
  const s = styles(theme);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signedIn = auth.status === 'signed_in';

  const open = (url: string) => {
    Linking.openURL(url).catch(() => Alert.alert('Unable to open', 'Could not open that page.'));
  };

  const deleteAccount = () => {
    Alert.alert(
      'Delete account',
      'This permanently deletes your Only The Finest account. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: () => {
            setBusy(true);
            setError(null);
            auth.deleteAccount()
              .then(() => router.replace('/profile'))
              .catch((cause) => setError(authErrorMessage(cause)))
              .finally(() => setBusy(false));
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.headerEyebrow}>Legal</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>Privacy and terms</Text>
        <Text style={s.body}>
          Only The Finest collects the account and order details needed to run the shop. The full policy and terms live on the storefront.
        </Text>
        <Button label="Privacy Policy" icon="shield-checkmark" onPress={() => open(config.privacyPolicyUrl)} />
        <Button label="Terms of Service" icon="document-text" variant="secondary" onPress={() => open(config.termsUrl)} style={{ marginTop: 10 }} />

        <Text style={s.section}>Delete account</Text>
        <Text style={s.body}>
          Accounts created in the app can be deleted here. Deletion asks the server to remove the user, then clears this device only after the server accepts it.
        </Text>
        {error ? <Text style={s.error}>{error}</Text> : null}
        {signedIn ? (
          <Button label="Delete Account" icon="trash-outline" variant="ghost" onPress={deleteAccount} loading={busy} />
        ) : (
          <Button label="Sign in to delete your account" icon="person" variant="secondary" onPress={() => router.push('/profile')} />
        )}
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
    },
    headerEyebrow: {
      color: t.textMuted,
      fontSize: 11,
      letterSpacing: 2.5,
      textTransform: 'uppercase',
      fontFamily: t.fontBodyMedium,
    },
    content: { padding: 20, paddingBottom: 80 },
    title: { color: t.text, fontSize: 34, fontFamily: t.fontHeading, marginBottom: 10 },
    section: { color: t.text, fontSize: 22, fontFamily: t.fontHeadingMedium, marginTop: 28, marginBottom: 8 },
    body: { color: t.textSecondary, fontSize: 14, lineHeight: 21, fontFamily: t.fontBody, marginBottom: 16 },
    error: { color: t.error, fontSize: 13, marginBottom: 12, fontFamily: t.fontBody },
  });
