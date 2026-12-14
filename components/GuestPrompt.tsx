import { StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { useAuth } from '../lib/authContext';
import { rememberGuestReturn } from '../lib/guestReturn';
import { useTheme } from '../lib/theme';

/** Asks for the website account and comes back to the same screen. */
export function GuestPrompt({ message, returnTo }: { message: string; returnTo: string }) {
  const theme = useTheme();
  const auth = useAuth();
  const s = styles(theme);
  if (auth.status === 'signed_in') return null;

  return (
    <View style={s.box}>
      <Text style={s.message}>{message}</Text>
      <Button
        label="Log In / Sign Up"
        icon="log-in-outline"
        onPress={() => {
          rememberGuestReturn(returnTo).catch(() => {});
          auth.loginHosted().catch(() => {});
        }}
      />
    </View>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    box: {
      marginHorizontal: 20,
      marginBottom: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: t.cardRadius,
      backgroundColor: t.surface,
      gap: 12,
    },
    message: { color: t.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: t.fontBody },
  });
