import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { PageMeta } from '../../components/PageMeta';
import { collectionChips } from '../../lib/catalogBrowse';
import { copy } from '../../lib/copy';
import { useCatalog } from '../../lib/catalogContext';
import { useTheme } from '../../lib/theme';

export default function CollectionsIndexScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { products } = useCatalog();
  const s = styles(theme);
  const chips = collectionChips(products);

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <PageMeta path="/collections" />
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.eyebrow}>{copy.collections.indexEyebrow}</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{copy.collections.indexTitle}</Text>
        <Text style={s.body}>{copy.collections.indexBody}</Text>
        {chips.map((collection) => (
          <Pressable
            key={collection.handle}
            accessibilityRole="button"
            accessibilityLabel={collection.title}
            style={s.card}
            onPress={() => router.push({ pathname: '/collections/[handle]', params: { handle: collection.handle } })}
          >
            <Text style={s.cardTitle}>{collection.title}</Text>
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
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
    eyebrow: { color: t.textMuted, fontSize: 11, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: t.fontBodyMedium },
    content: { padding: 20, paddingBottom: 80 },
    title: { color: t.text, fontSize: 36, fontFamily: t.fontHeading, marginBottom: 8 },
    body: { color: t.textSecondary, fontSize: 15, lineHeight: 22, fontFamily: t.fontBody, marginBottom: 18 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderColor: t.border,
      borderWidth: 1,
      borderRadius: t.cardRadius,
      paddingHorizontal: 16,
      paddingVertical: 18,
      marginBottom: 10,
      minHeight: 56,
    },
    cardTitle: { color: t.text, fontSize: 18, fontFamily: t.fontHeadingMedium },
  });
