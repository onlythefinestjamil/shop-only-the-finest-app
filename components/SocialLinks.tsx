import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/theme';
import { copy } from '../lib/copy';
import { SHOP_SOCIAL_LINKS } from '../lib/socialLinks';

/** Instagram for Shop Only The Finest. No TikTok or YouTube links. */
export function SocialLinks() {
  const theme = useTheme();
  const s = styles(theme);

  return (
    <View style={s.wrap}>
      <Text style={s.eyebrow}>{copy.social.follow}</Text>
      {SHOP_SOCIAL_LINKS.map((link) => (
        <Pressable
          key={link.id}
          accessibilityRole="link"
          accessibilityLabel={copy.social.instagram}
          style={s.row}
          onPress={() => Linking.openURL(link.url).catch(() => {})}
        >
          <Ionicons name="logo-instagram" size={18} color={theme.secondary} />
          <Text style={s.label}>{link.handle}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    wrap: { marginTop: 20, gap: 8 },
    eyebrow: {
      color: t.textMuted,
      fontSize: 11,
      letterSpacing: 2.5,
      textTransform: 'uppercase',
      fontFamily: t.fontBodyMedium,
    },
    row: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    label: {
      color: t.secondary,
      fontSize: 15,
      fontFamily: t.fontBodyMedium,
    },
  });
