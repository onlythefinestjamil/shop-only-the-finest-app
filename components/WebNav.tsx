import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../lib/theme';

const LINKS = [
  { href: '/shop', label: 'Shop' },
  { href: '/collections', label: 'Collections' },
  { href: '/lookbook', label: 'Lookbook' },
  { href: '/cart', label: 'Cart' },
  { href: '/membership', label: 'Membership' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
] as const;

/** Top navigation for the Expo web build. Native keeps the tab bar. */
export function WebNav() {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);

  return (
    <View style={s.bar}>
      <Text style={s.brand}>Only The Finest</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.links}>
        {LINKS.map((link) => (
          <Pressable
            key={link.href}
            accessibilityRole="link"
            accessibilityLabel={link.label}
            onPress={() => router.push(link.href)}
            style={s.link}
          >
            <Text style={s.linkText}>{link.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    bar: {
      backgroundColor: t.abyss,
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 8,
    },
    brand: { color: t.text, fontFamily: t.fontHeading, fontSize: 22, marginBottom: 8 },
    links: { gap: 16, paddingBottom: 8 },
    link: { minHeight: 44, justifyContent: 'center' },
    linkText: { color: t.textSecondary, fontFamily: t.fontBodyMedium, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase' },
  });
