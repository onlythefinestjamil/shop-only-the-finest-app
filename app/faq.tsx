import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../lib/theme';

const ITEMS = [
  {
    q: 'How do sizes work?',
    a: 'Each product lists its own sizes. Pick every option before adding to the cart. If a combination is missing, that variant is not available.',
  },
  {
    q: 'When does the cart clear?',
    a: 'The cart clears after Shopify reaches its thank-you page. Closing checkout early leaves the cart as it was.',
  },
  {
    q: 'Can I delete my account?',
    a: 'Yes. Profile, then Privacy and terms, then Delete account. You need to be signed in. The app clears this device only after the server accepts the deletion.',
  },
  {
    q: 'Where are shipping and returns?',
    a: 'The full shipping, return, and refund policies are on the website. Open Privacy and terms from Profile for the policy links.',
  },
];

export default function FaqScreen() {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.headerEyebrow}>FAQ</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>Questions</Text>
        {ITEMS.map((item) => (
          <View key={item.q} style={s.card}>
            <Text style={s.q}>{item.q}</Text>
            <Text style={s.a}>{item.a}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.abyss },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
    headerEyebrow: { color: t.textMuted, fontSize: 11, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: t.fontBodyMedium },
    content: { padding: 20, paddingBottom: 80 },
    title: { color: t.text, fontSize: 36, fontFamily: t.fontHeading, marginBottom: 16 },
    card: { backgroundColor: t.surface, borderRadius: t.cardRadius, borderWidth: 1, borderColor: t.border, padding: 16, marginBottom: 12 },
    q: { color: t.text, fontSize: 16, fontFamily: t.fontBodySemiBold, marginBottom: 6 },
    a: { color: t.textSecondary, fontSize: 14, lineHeight: 21, fontFamily: t.fontBody },
  });
