import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../lib/theme';
import { copy } from '../lib/copy';
import { Button } from '../components/Button';
import { SocialLinks } from '../components/SocialLinks';

const SUPPORT_EMAIL = 'support@shoponlythefinest.com';

export default function ContactScreen() {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.headerEyebrow}>{copy.contact.eyebrow}</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{copy.contact.title}</Text>
        <Text style={s.body}>{copy.contact.body}</Text>
        <Button
          label={copy.contact.email}
          icon="mail"
          onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => Alert.alert(copy.contact.email, copy.contact.mailFailed))}
        />
        <Text style={s.email}>{SUPPORT_EMAIL}</Text>
        <SocialLinks />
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
    title: { color: t.text, fontSize: 36, fontFamily: t.fontHeading, marginBottom: 12 },
    body: { color: t.textSecondary, fontSize: 15, lineHeight: 23, fontFamily: t.fontBody, marginBottom: 18 },
    email: { color: t.textMuted, fontSize: 13, marginTop: 12, fontFamily: t.fontBody },
  });
