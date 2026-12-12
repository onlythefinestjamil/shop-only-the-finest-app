import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SHOP_COLLECTIONS } from '../../lib/config';
import { safeRouteKey } from '../../lib/safeUrl';
import { filterByCollection } from '../../lib/catalogBrowse';
import { useCatalog } from '../../lib/catalogContext';
import { useTheme } from '../../lib/theme';
import { ProductCard } from '../../components/ProductCard';

export default function CollectionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const routeKey = safeRouteKey(handle);
  const { products } = useCatalog();
  const s = styles(theme);
  const collection = SHOP_COLLECTIONS.find((item) => item.handle === routeKey);
  const list = collection ? filterByCollection(products, collection.handle) : [];

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.eyebrow}>Collection</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{collection?.title ?? 'Collection'}</Text>
        {list.length === 0 ? (
          <Text style={s.empty}>Nothing in this collection yet.</Text>
        ) : (
          <View style={s.grid}>
            {list.map((product) => (
              <View key={product.id} style={s.cell}>
                <ProductCard product={product} onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.handle } })} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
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
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    cell: { width: '47%', flexGrow: 1 },
  });
