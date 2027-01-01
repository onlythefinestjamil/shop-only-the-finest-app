/**
 * Shop — product catalog with hero, search, collection filters, and product grid.
 * Pulls from the Base44/Shopify catalog with seed fallback.
 */

import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../lib/theme';
import { useCatalog } from '../../lib/catalogContext';
import { config } from '../../lib/config';
import { copy } from '../../lib/copy';
import { catalogStatusLabel, collectionChips, filterByCollection, heroProducts, sortProducts, type SortKey } from '../../lib/catalogBrowse';
import { safeStoreUrl } from '../../lib/safeUrl';
import { useCart } from '../../lib/cartContext';
import { SectionHeader } from '../../components/SectionHeader';
import { ProductCard } from '../../components/ProductCard';
import { CachedImage } from '../../components/CachedImage';
import { iosKeyboardBehavior, searchEntry } from '../../lib/textEntry';
import { track } from '../../lib/analytics';
import { hitSlopFor } from '../../lib/a11y';
import { PageMeta } from '../../components/PageMeta';
import { SocialLinks } from '../../components/SocialLinks';

export default function ShopScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { products, loading, live, error, search, refresh } = useCatalog();
  const { count } = useCart();
  const s = styles(theme);

  const [query, setQuery] = useState('');
  const [activeCollection, setActiveCollection] = useState<string>('all');
  const [sort, setSort] = useState<SortKey>('featured');

  const filtered = useMemo(() => {
    const searched = search(query);
    return sortProducts(filterByCollection(searched, activeCollection), sort);
  }, [search, query, activeCollection, sort]);

  const chips = useMemo(() => collectionChips(products), [products]);
  const hero = useMemo(() => heroProducts(products), [products]);
  const openProduct = useCallback((handle: string) => {
    Keyboard.dismiss();
    router.push({ pathname: '/product/[id]', params: { id: handle } });
  }, [router]);

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? iosKeyboardBehavior : undefined}>
      <PageMeta path="/shop" />
      <FlashList
        data={filtered}
        numColumns={2}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 96 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={theme.text} />}
        ListHeaderComponent={
          <>
        {/* Brand header */}
        <Pressable accessible={false} onPress={Keyboard.dismiss}>
          <View style={s.header}>
            <Text style={s.eyebrow}>{copy.shop.eyebrow}</Text>
            <Text style={s.brandTitle}>{copy.shop.title}</Text>
            <Text style={s.subtitle}>{copy.shop.subtitle}</Text>
          </View>
        </Pressable>

        {/* Search bar */}
        <View style={s.searchWrap}>
          <Ionicons name="search" size={18} color={theme.textMuted} style={s.searchIcon} />
          <TextInput
            accessibilityLabel={copy.shop.searchLabel}
            style={s.searchInput}
            placeholder={copy.shop.search}
            placeholderTextColor={theme.textMuted}
            value={query}
            onChangeText={setQuery}
            {...searchEntry}
            onSubmitEditing={() => {
              track('search', { length: query.trim().length });
              Keyboard.dismiss();
            }}
          />
          {query.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel={copy.shop.clearSearch} onPress={() => setQuery('')} hitSlop={hitSlopFor(18)}>
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Collection filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="All collections" accessibilityState={{ selected: activeCollection === 'all' }} style={[s.chip, activeCollection === 'all' && s.chipActive]} onPress={() => setActiveCollection('all')}>
            <Text style={[s.chipText, activeCollection === 'all' && s.chipTextActive]}>{copy.shop.all}</Text>
          </Pressable>
          {chips.map((col) => (
            <Pressable
              key={col.handle}
              accessibilityRole="button"
              accessibilityLabel={col.title}
              accessibilityState={{ selected: activeCollection === col.handle }}
              style={[s.chip, activeCollection === col.handle && s.chipActive]}
              onPress={() => setActiveCollection(col.handle)}
            >
              <Text style={[s.chipText, activeCollection === col.handle && s.chipTextActive]}>{col.title}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>
          {(['featured', 'price-asc', 'price-desc', 'name'] as SortKey[]).map((key) => (
            <Pressable key={key} accessibilityRole="button" accessibilityLabel={key === 'featured' ? copy.shop.featured : key === 'price-asc' ? copy.shop.priceLow : key === 'price-desc' ? copy.shop.priceHigh : copy.shop.name} accessibilityState={{ selected: sort === key }} style={[s.chip, sort === key && s.chipActive]} onPress={() => setSort(key)}>
              <Text style={[s.chipText, sort === key && s.chipTextActive]}>{key === 'featured' ? copy.shop.featured : key === 'price-asc' ? copy.shop.priceLow : key === 'price-desc' ? copy.shop.priceHigh : copy.shop.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={s.heroRow}>
          {hero.products.map((product) => (
            <Pressable
              key={product.id}
              accessibilityRole="button"
              accessibilityLabel={`Featured ${product.title}`}
              style={s.heroCard}
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.handle } })}
            >
              <CachedImage uri={product.image} width={480} style={s.heroImage} />
              <Text style={s.heroKicker}>{hero.fallback ? copy.shop.heroFallback : copy.shop.hero}</Text>
              <Text style={s.heroTitle} numberOfLines={2}>{product.title}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Status row */}
        <View style={s.statusRow}>
          <View style={[s.statusDot, { backgroundColor: live ? theme.success : theme.textTertiary }]} />
          <Text style={s.statusText}>
            {catalogStatusLabel({ configured: config.configured, staging: config.appEnv === 'staging', live })}
          </Text>
          <Text style={s.statusCount}>· {filtered.length} items</Text>
        </View>
        {error ? <Text style={s.errorBanner}>{error}</Text> : null}

        {/* Design Studio — make your own designs (site feature) */}
        <Pressable accessibilityRole="button" accessibilityLabel="Open Design Studio" style={s.studioCard} onPress={() => router.push('/design-studio')}>
          <View style={s.studioIconWrap}>
            <Ionicons name="color-palette" size={22} color={theme.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.studioTitle}>{copy.shop.studioTitle}</Text>
            <Text style={s.studioSub}>{copy.shop.studioBody}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
        </Pressable>

          </>
        }
        renderItem={({ item }) => (
          <View style={s.gridCell}>
            <ProductCard product={item} onOpen={openProduct} />
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={s.loadingWrap}>
              <ActivityIndicator size="large" color={theme.text} />
              <Text style={s.loadingText}>{copy.shop.loading}</Text>
            </View>
          ) : (
            <View style={s.emptyWrap}>
              <Ionicons name="search-outline" size={48} color={theme.textMuted} />
              <Text style={s.emptyText}>{copy.shop.emptyTitle}</Text>
              <Text style={s.emptySub}>{copy.shop.emptyBody}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={copy.shop.seeHero} onPress={() => { setQuery(''); setActiveCollection('all'); }}>
                <Text style={s.heroKicker}>{copy.shop.seeHero}</Text>
              </Pressable>
            </View>
          )
        }
        ListFooterComponent={
          <>
        {/* Discover — every other section of shoponlythefinest.com */}
        <SectionHeader title="Discover" eyebrow="The World of OTF" style={{ marginTop: 28, paddingHorizontal: 20 }} />
        <View style={s.discoverGrid}>
          {[
            { label: 'Lookbook', icon: 'book', route: '/lookbook' },
            { label: 'Inner Circle', icon: 'diamond', route: '/membership' },
            { label: 'Membership', icon: 'card', route: '/membership' },
            { label: 'Ambassador', icon: 'ribbon', route: '/ambassador' },
            { label: 'Favorites', icon: 'heart', route: '/favorites' },
            { label: 'Track Order', icon: 'locate', route: '/orders' },
            { label: 'Affiliate', icon: 'trending-up', url: 'https://www.shoponlythefinest.com/affiliate-dashboard' },
            { label: 'About', icon: 'information-circle', route: '/about' },
            { label: 'Contact', icon: 'mail', route: '/contact' },
            { label: 'FAQ', icon: 'help-circle', route: '/faq' },
          ].map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={s.discoverCard}
              onPress={() => {
                if ('route' in item && item.route) {
                  router.push(item.route as never);
                  return;
                }
                const url = 'url' in item ? safeStoreUrl(item.url) : null;
                if (url) Linking.openURL(url).catch(() => {});
              }}
            >
              <Ionicons name={item.icon as any} size={19} color={theme.secondary} />
              <Text style={s.discoverLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ paddingHorizontal: 20 }}>
          <SocialLinks />
        </View>
        <Text style={s.footer}>{copy.shop.footer}</Text>
          </>
        }
      />

      {/* Floating cart FAB */}
      {count > 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`} style={({ pressed }) => [s.fab, pressed && s.fabPressed]} onPress={() => router.push('/cart')}>
          <Ionicons name="bag" size={22} color={theme.abyss} />
          <View style={s.fabBadge}>
            <Text style={s.fabBadgeText}>{count > 99 ? '99+' : count}</Text>
          </View>
        </Pressable>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.abyss },
    header: { paddingHorizontal: 20, marginBottom: 16 },
    eyebrow: { color: t.textMuted, letterSpacing: 3, fontWeight: '700', fontSize: 11, fontFamily: t.fontBodyBold },
    brandTitle: { color: t.text, fontSize: 38, fontWeight: '300', fontFamily: t.fontHeading, letterSpacing: 0.5, marginTop: 6 },
    subtitle: { color: t.textMuted, fontSize: 14, fontWeight: '500', lineHeight: 20, marginTop: 8, fontFamily: t.fontBody },
    searchWrap: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      marginHorizontal: 20, marginBottom: 14,
      backgroundColor: t.surface, borderColor: t.border, borderWidth: 1,
      borderRadius: t.buttonRadius, paddingHorizontal: 14, paddingVertical: 12,
    },
    searchIcon: { marginRight: 2 },
    searchInput: { flex: 1, color: t.text, fontSize: 15, fontWeight: '600', padding: 0 },
    chipRow: { paddingHorizontal: 20, paddingBottom: 14, gap: 8 },
    chip: {
      backgroundColor: t.surface, borderColor: t.border, borderWidth: 1,
      borderRadius: t.buttonRadius, paddingVertical: 8, paddingHorizontal: 16,
    },
    chipActive: {
      backgroundColor: t.text, borderColor: t.text,
    },
    chipText: { color: t.textMuted, fontSize: 13, fontWeight: '700' },
    chipTextActive: { color: t.abyss, fontSize: 13, fontWeight: '800' },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, marginBottom: 12 },
    statusDot: { width: 7, height: 7, borderRadius: 3.5 },
    statusText: { color: t.textTertiary, fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
    statusCount: { color: t.textTertiary, fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
    errorBanner: { color: t.warning, fontSize: 13, lineHeight: 18, paddingHorizontal: 20, marginBottom: 12, fontFamily: t.fontBody },
    gridCell: { flex: 1, paddingHorizontal: 6, paddingBottom: 12 },
    heroRow: { paddingHorizontal: 20, gap: 12 },
    heroCard: { width: 240, backgroundColor: t.surface, borderColor: t.border, borderWidth: 1, borderRadius: t.cardRadius, overflow: 'hidden', minHeight: 180 },
    heroImage: { width: '100%', height: 120 },
    heroKicker: { color: t.secondary, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: t.fontBodyBold, marginBottom: 8, paddingHorizontal: 14, paddingTop: 12 },
    heroTitle: { color: t.text, fontSize: 18, fontFamily: t.fontHeadingMedium, paddingHorizontal: 14, paddingBottom: 14 },
    studioCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      marginHorizontal: 20, marginBottom: 16,
      backgroundColor: `${t.secondary}0D`, borderColor: `${t.secondary}40`, borderWidth: 1,
      borderRadius: t.cardRadius, padding: 16,
    },
    studioIconWrap: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: `${t.secondary}1A`, alignItems: 'center', justifyContent: 'center',
    },
    studioTitle: { color: t.text, fontSize: 16, fontWeight: '700', fontFamily: t.fontHeadingMedium },
    studioSub: { color: t.textMuted, fontSize: 11.5, fontWeight: '500', lineHeight: 16, marginTop: 3, fontFamily: t.fontBody },
    discoverGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 20, marginTop: 4 },
    discoverCard: {
      width: '30.5%', backgroundColor: t.surface, borderColor: t.border, borderWidth: 1,
      borderRadius: t.cardRadius, paddingVertical: 14, alignItems: 'center', gap: 7,
    },
    discoverLabel: { color: t.text, fontSize: 11, fontWeight: '600', fontFamily: t.fontBodySemiBold },
    loadingWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
    loadingText: { color: t.textMuted, fontSize: 13, fontWeight: '600' },
    emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 8 },
    emptyText: { color: t.text, fontSize: 16, fontWeight: '700' },
    emptySub: { color: t.textMuted, fontSize: 13 },
    footer: { color: t.textTertiary, fontSize: 11, textAlign: 'center', marginTop: 24, letterSpacing: 1 },
    fab: {
      position: 'absolute', bottom: 88, right: 20, width: 56, height: 56, borderRadius: 28,
      backgroundColor: t.text, alignItems: 'center', justifyContent: 'center',
      shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8,
    },
    fabPressed: { transform: [{ scale: 0.92 }], opacity: 0.85 },
    fabBadge: {
      position: 'absolute', top: -4, right: -4, backgroundColor: t.error, borderRadius: 12, minWidth: 22, height: 22,
      alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.abyss, paddingHorizontal: 5,
    },
    fabBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: '900' },
  });
