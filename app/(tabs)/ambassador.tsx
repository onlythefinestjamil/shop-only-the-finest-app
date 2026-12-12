/**
 * Ambassador tab — hub for the brand's community programs.
 * Ambassador and affiliate open the matching site pages.
 * Inner Circle and Membership stay on the in-app description until purchase is decided.
 */

import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../lib/theme';
import { useRouter } from 'expo-router';

const APPLY_URL = 'https://www.shoponlythefinest.com/ambassador';
const FAQ = [
  { q: 'What does an ambassador do?', a: 'Wear the brand, share your link, and bring people to the shop. Commission is paid from the website program, not inside this app.' },
  { q: 'Where do I apply?', a: 'The application form stays on the website because it needs the brand’s account service. This app does not collect that form.' },
  { q: 'Is membership the same thing?', a: 'No. Inner Circle is an in-app subscription. Ambassador and affiliate sign-up stay on the website.' },
];

const SECTIONS = [
  {
    icon: 'diamond',
    title: 'Inner Circle',
    sub: 'The private community. Membership is an in-app subscription, not a website checkout.',
    route: '/membership',
  },
  {
    icon: 'card',
    title: 'Membership',
    sub: 'Open the tier list to subscribe or restore a purchase. The store products are not configured yet.',
    route: '/membership',
  },
  {
    icon: 'trending-up',
    title: 'Affiliate Dashboard',
    sub: 'Track your links, referrals, and payouts in real time.',
    url: 'https://www.shoponlythefinest.com/affiliate-dashboard',
  },
];

export default function AmbassadorScreen() {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={s.headerTitle}>Ambassador</Text>
        <Text style={s.headerSub}>Represent the brand, share your link, and earn commission. The application form stays on the website.</Text>

        <Text style={s.headerSub}>Apply on the website. The form is not stored in the app.</Text>
        {FAQ.map((item) => (
          <View key={item.q} style={s.card}>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>{item.q}</Text>
              <Text style={s.cardSub}>{item.a}</Text>
            </View>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Apply on the website"
          style={[s.card, s.cardFeatured]}
          onPress={() => Linking.openURL(APPLY_URL).catch(() => {})}
        >
          <View style={[s.iconWrap, s.iconWrapFeatured]}>
            <Ionicons name="open-outline" size={22} color={theme.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>Apply on the website</Text>
            <Text style={s.cardSub}>Opens the ambassador form in the browser.</Text>
          </View>
        </Pressable>

        {SECTIONS.map((section) => (
          <Pressable
            key={section.title}
            accessibilityRole="button"
            accessibilityLabel={section.title}
            style={s.card}
            onPress={() => {
              if (section.route) router.push(section.route as never);
              else if (section.url) Linking.openURL(section.url).catch(() => {});
            }}
          >
            <View style={s.iconWrap}>
              <Ionicons name={section.icon as never} size={20} color={theme.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>{section.title}</Text>
              <Text style={s.cardSub}>{section.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.abyss },
    scroll: { flex: 1 },
    content: { paddingVertical: 24, paddingBottom: 120 },
    headerTitle: {
      color: t.text,
      fontSize: 28,
      fontWeight: '700',
      fontFamily: t.fontBodyBold,
      marginHorizontal: 20,
      marginBottom: 4,
    },
    headerSub: { color: t.textMuted, fontSize: 13, fontFamily: t.fontBody, marginHorizontal: 20, marginBottom: 24 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      marginHorizontal: 20,
      marginBottom: 12,
      backgroundColor: t.surface,
      borderColor: t.border,
      borderWidth: 1,
      borderRadius: t.cardRadius,
      padding: 16,
    },
    cardFeatured: { borderColor: t.secondary, borderWidth: 1.5 },
    iconWrap: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: `${t.secondary}14`,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconWrapFeatured: { width: 50, height: 50, borderRadius: 14 },
    cardTitle: { color: t.text, fontSize: 15, fontWeight: '600', fontFamily: t.fontBodySemiBold, marginBottom: 3 },
    cardSub: { color: t.textMuted, fontSize: 12.5, lineHeight: 17, fontFamily: t.fontBody },
  });
