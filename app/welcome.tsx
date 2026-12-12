import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { copy } from '../lib/copy';
import { WELCOME_KEY } from '../lib/onboarding';
import { useTheme } from '../lib/theme';

export default function WelcomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);

  const enter = () => {
    AsyncStorage.setItem(WELCOME_KEY, '1')
      .catch(() => {})
      .finally(() => router.replace('/shop'));
  };

  return (
    <SafeAreaView style={s.safe}>
      <Text style={s.eyebrow}>{copy.welcome.eyebrow}</Text>
      <Text style={s.title} maxFontSizeMultiplier={1.4}>{copy.welcome.title}</Text>
      <Text style={s.body}>{copy.welcome.body}</Text>
      <Text style={s.note}>{copy.welcome.alerts}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={copy.welcome.enter} style={s.button} onPress={enter}>
        <Text style={s.buttonText}>{copy.welcome.enter}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.abyss, padding: 24, justifyContent: 'center' },
    eyebrow: { color: t.secondary, letterSpacing: 3, fontSize: 12, fontFamily: t.fontBodyBold, marginBottom: 12 },
    title: { color: t.text, fontSize: 48, fontFamily: t.fontHeading, marginBottom: 16 },
    body: { color: t.textSecondary, fontSize: 16, lineHeight: 24, fontFamily: t.fontBody, marginBottom: 16 },
    note: { color: t.textMuted, fontSize: 13, lineHeight: 20, fontFamily: t.fontBody, marginBottom: 28 },
    button: { backgroundColor: t.primary, borderRadius: t.buttonRadius, paddingVertical: 14, alignItems: 'center' },
    buttonText: { color: t.mode === 'dark' ? '#0a0a0a' : '#f6f3ee', fontSize: 16, fontFamily: t.fontBodyBold },
  });
