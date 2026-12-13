/**
 * Ambassador tab. Program details are native. The application form stays on the website.
 */

import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../lib/theme';
import { useRouter } from 'expo-router';
import { AMBASSADOR_APPLY_URL, AMBASSADOR_FAQ, AMBASSADOR_LINKS, AMBASSADOR_PERKS } from '../../lib/ambassadorContent';

export default function AmbassadorScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const s = styles(theme);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView style={s.scroll} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 96 }]} showsVerticalScrollIndicator={false}>
        <Text style={s.headerTitle}>Ambassador</Text>
        <Text style={s.headerSub}>Represent the brand, share your link, and earn commission. The application form stays on the website.</Text>
        {AMBASSADOR_PERKS.map((perk) => (
          <Text key={perk} style={s.perk} accessibilityRole="text">{perk}</Text>
        ))}

        {AMBASSADOR_FAQ.map((item) => (
          <View key={item.q} style={s.card} accessibilityRole="summary">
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
          onPress={() => Linking.openURL(AMBASSADOR_APPLY_URL).catch(() => {})}
        >
          <View style={[s.iconWrap, s.iconWrapFeatured]}>
            <Ionicons name="open-outline" size={22} color={theme.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>Apply on the website</Text>
            <Text style={s.cardSub}>Opens the ambassador form in the browser.</Text>
          </View>
        </Pressable>

        {AMBASSADOR_LINKS.map((section) => (
          <Pressable
            key={section.title}
            accessibilityRole="button"
            accessibilityLabel={section.title}
            style={s.card}
            onPress={() => {
              if ('route' in section) router.push(section.route as never);
              else Linking.openURL(section.url).catch(() => {});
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
    headerSub: { color: t.textMuted, fontSize: 13, fontFamily: t.fontBody, marginHorizontal: 20, marginBottom: 12 },
    perk: { color: t.text, fontSize: 15, fontFamily: t.fontBody, marginHorizontal: 20, marginBottom: 6 },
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
