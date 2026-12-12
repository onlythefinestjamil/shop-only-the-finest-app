import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../lib/theme';
import { useCatalog } from '../lib/catalogContext';
import { useFavorites } from '../lib/favoritesContext';
import { ProductCard } from '../components/ProductCard';
import { favoritesSyncEnabled } from '../lib/launchFlags';
import { copy } from '../lib/copy';

export default function FavoritesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { products } = useCatalog();
  const favorites = useFavorites();
  const s = styles(theme);
  const saved = products.filter((product) => favorites.has(product));
  const openProduct = (handle: string) => {
    router.push({ pathname: '/product/[id]', params: { id: handle } });
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.eyebrow}>Saved</Text>
        <View style={{ width: 24 }} />
      </View>
      <FlashList
        data={favorites.ready ? saved : []}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.content}
        ListHeaderComponent={
          <View>
            <Text style={s.title}>{copy.favorites.title}</Text>
            <Text style={s.body}>{favoritesSyncEnabled() ? copy.favorites.synced : copy.favorites.local}</Text>
            {!favorites.ready ? (
              <View style={s.empty}>
                <ActivityIndicator color={theme.text} />
                <Text style={s.emptyBody}>{copy.favorites.loading}</Text>
              </View>
            ) : saved.length === 0 ? (
              <View style={s.empty}>
                <Ionicons name="heart-outline" size={42} color={theme.textMuted} />
                <Text style={s.emptyTitle}>{copy.favorites.emptyTitle}</Text>
                <Text style={s.emptyBody}>{copy.favorites.emptyBody}</Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={s.cell}>
            <ProductCard product={item} onOpen={openProduct} />
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.abyss },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
    eyebrow: { color: t.textMuted, fontSize: 11, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: t.fontBodyMedium },
    content: { padding: 20, paddingBottom: 100 },
    title: { color: t.text, fontSize: 36, fontFamily: t.fontHeading, marginBottom: 8 },
    body: { color: t.textSecondary, fontSize: 14, lineHeight: 21, fontFamily: t.fontBody, marginBottom: 18 },
    empty: { alignItems: 'center', paddingVertical: 36, gap: 8 },
    emptyTitle: { color: t.text, fontSize: 18, fontFamily: t.fontBodySemiBold },
    emptyBody: { color: t.textMuted, fontSize: 14, textAlign: 'center', fontFamily: t.fontBody },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    cell: { width: '47%', flexGrow: 1 },
  });
