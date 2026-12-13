import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collectionChips, filterByCollection } from '../../lib/catalogBrowse';
import { safeRouteKey } from '../../lib/safeUrl';
import { useCatalog } from '../../lib/catalogContext';
import { useTheme } from '../../lib/theme';
import { ProductCard } from '../../components/ProductCard';
import { copy } from '../../lib/copy';

export default function CollectionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const routeKey = safeRouteKey(handle);
  const { products, loading, error } = useCatalog();
  const s = styles(theme);
  const chips = collectionChips(products);
  const collection = chips.find((item) => item.handle === routeKey);
  const list = collection ? filterByCollection(products, collection.handle, chips) : [];
  const openProduct = (handle: string) => {
    router.push({ pathname: '/product/[id]', params: { id: handle } });
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.eyebrow}>Collection</Text>
        <View style={{ width: 24 }} />
      </View>
      <FlashList
        data={list}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.content}
        ListHeaderComponent={
          <View>
            <Text style={s.title}>{collection?.title ?? copy.collections.unknownTitle}</Text>
            {error ? <Text style={s.empty}>{error}</Text> : null}
            {loading && list.length === 0 ? (
              <View style={s.loading}>
                <ActivityIndicator color={theme.text} />
                <Text style={s.empty}>{copy.collections.loading}</Text>
              </View>
            ) : list.length === 0 ? (
              <Text style={s.empty}>{collection ? copy.collections.empty : copy.collections.unknown}</Text>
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
    title: { color: t.text, fontSize: 34, fontFamily: t.fontHeading, marginBottom: 16 },
    empty: { color: t.textSecondary, fontSize: 15, lineHeight: 22, fontFamily: t.fontBody },
    loading: { alignItems: 'center', gap: 8, paddingVertical: 24 },
    cell: { flex: 1, padding: 6 },
  });
