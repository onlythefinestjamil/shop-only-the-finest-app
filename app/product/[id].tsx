/**
 * Product Detail — full product view with image, variant selectors (size/color),
 * price, description, add-to-cart, and buy-now (opens storefront product page).
 */

import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { CachedImage } from '../../components/CachedImage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../lib/theme';
import { useCatalog } from '../../lib/catalogContext';
import { useFavorites } from '../../lib/favoritesContext';
import { track } from '../../lib/analytics';
import { maybePromptForDropAlerts } from '../../lib/pushNotifications';
import { config, SIZE_GUIDE } from '../../lib/config';
import { useCart } from '../../lib/cartContext';
import { catalogStockLabel, findVariantForSelection } from '../../lib/catalogMapping';
import { formatPrice, createCheckoutUrl, priceIsSellable } from '../../lib/shopify';
import { relatedProducts } from '../../lib/catalogBrowse';
import { rememberHandle } from '../../lib/recentlyViewed';
import { ProductCard } from '../../components/ProductCard';
import { Button } from '../../components/Button';
import InAppCheckout from '../../components/InAppCheckout';
import { copy } from '../../lib/copy';
import { allowsMotion } from '../../lib/motion';
import { isHiddenFromShop } from '../../lib/storefront';
import { safeRouteKey, safeStoreUrl } from '../../lib/safeUrl';
import { createSingleFlight } from '../../lib/checkoutGate';

const buyNowFlight = createSingleFlight();

export default function ProductDetailScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const routeKey = safeRouteKey(id) ?? '';
  const { getById, getByHandle, products, live, refresh, loading } = useCatalog();
  const favorites = useFavorites();
  const { addItem } = useCart();
  const s = styles(theme);

  const product = routeKey ? getById(routeKey) ?? getByHandle(routeKey) : undefined;

  const [picked, setPicked] = useState<{ productId: string; options: Record<string, string> } | null>(null);
  const [busy, setBusy] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [recentHandles, setRecentHandles] = useState<string[]>([]);

  useEffect(() => {
    if (!product) return;
    track('view_item', { item_id: product.id, item_name: product.title, price: product.price });
    const handle = product.handle;
    AsyncStorage.getItem('@otf/recent')
      .then((raw) => {
        try {
          const current = raw ? JSON.parse(raw) as unknown : [];
          const handles = Array.isArray(current) ? current.filter((item): item is string => typeof item === 'string') : [];
          const next = rememberHandle(handles, handle);
          setRecentHandles(next.filter((item) => item !== handle));
          AsyncStorage.setItem('@otf/recent', JSON.stringify(next)).catch(() => {});
        } catch {
          /* ignore a bad saved list */
        }
      })
      .catch(() => {});
  }, [product]);
  const defaultSelection = (() => {
    if (!product) return {};
    const withOptions = product.variants.find((variant) => variant.selectedOptions.length > 0);
    const init: Record<string, string> = {};
    if (withOptions) {
      withOptions.selectedOptions.forEach((option) => {
        init[option.name] = option.value;
      });
      return init;
    }
    product.options.forEach((option) => {
      if (option.values[0]) init[option.name] = option.values[0];
    });
    return init;
  })();

  const selectedOptions = picked && product && picked.productId === product.id ? picked.options : defaultSelection;

  const selectedVariant = product
    ? findVariantForSelection(
      product.variants,
      product.options.map((option) => option.name),
      selectedOptions,
    )
    : null;

  if (isHiddenFromShop({ id: routeKey, handle: routeKey, title: routeKey }) || (product && isHiddenFromShop(product))) {
    return (
      <View style={s.notFound}>
        <Ionicons name="shirt-outline" size={48} color={theme.textMuted} />
        <Text style={s.notFoundText}>{copy.product.notHereTitle}</Text>
        <Text style={[s.notFoundText, { fontWeight: '500', textAlign: 'center', paddingHorizontal: 28 }]}>{copy.product.notHereBody}</Text>
        <Button label="Back to Shop" icon="arrow-back" variant="secondary" onPress={() => router.replace('/shop')} style={{ marginTop: 16, width: 200 }} />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={s.notFound}>
        <Ionicons name="alert-circle-outline" size={48} color={theme.textMuted} />
        <Text style={s.notFoundText}>{copy.product.notFound}</Text>
        <Button label="Back to Shop" icon="arrow-back" variant="secondary" onPress={() => router.back()} style={{ marginTop: 16, width: 200 }} />
      </View>
    );
  }

  const onSale = product.compareAtPrice && product.compareAtPrice > product.price;
  const stockLabel = catalogStockLabel(live, selectedVariant);
  const canBuy = stockLabel === 'IN STOCK' && priceIsSellable(selectedVariant?.price ?? product.price);
  const stockColor = canBuy ? theme.success : stockLabel === 'SOLD OUT' ? theme.error : theme.warning;
  const actionLabel = canBuy
    ? copy.product.addToCart
    : stockLabel === 'NOT FOR SALE'
      ? copy.product.notForSale
      : stockLabel === 'UNAVAILABLE'
        ? copy.product.unavailable
        : copy.product.soldOut;

  const handleAdd = () => {
    if (!live) {
      Alert.alert(copy.product.sampleTitle, copy.product.sampleBody);
      return;
    }
    if (!selectedVariant || !selectedVariant.available) {
      Alert.alert(copy.product.stockTitle, copy.product.stockBody);
      return;
    }
    addItem(product, selectedVariant, 1);
    track('add_to_cart', { item_id: product.id, item_name: product.title, price: selectedVariant.price });
    if (allowsMotion()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    maybePromptForDropAlerts('add_to_cart').catch(() => {});
    Alert.alert(copy.product.addedTitle, `${product.title} was added to your cart.`);
  };

  const handleBuyNow = async () => {
    if (!buyNowFlight.start()) return;
    if (!live) {
      buyNowFlight.finish();
      Alert.alert(copy.product.sampleTitle, copy.product.sampleCheckout);
      return;
    }
    if (!selectedVariant || !selectedVariant.available || !priceIsSellable(selectedVariant.price)) {
      buyNowFlight.finish();
      Alert.alert(copy.product.stockTitle, copy.product.stockBody);
      return;
    }
    setBusy(true);
    const url = await createCheckoutUrl([{ variantId: selectedVariant.id, quantity: 1 }]).catch(() => null);
    setBusy(false);
    buyNowFlight.finish();
    if (!url) {
      Alert.alert(copy.product.checkoutTitle, copy.product.checkoutFailed);
      return;
    }
    setCheckoutUrl(url);
  };

  const setOption = (name: string, value: string) => {
    if (!product) return;
    setPicked({ productId: product.id, options: { ...selectedOptions, [name]: value } });
  };

  const related = product ? relatedProducts(products, product) : [];
  const openProduct = (handle: string) => {
    router.push({ pathname: '/product/[id]', params: { id: handle } });
  };

  return (
    <View style={s.screen}>
      {/* Top bar */}
      <View style={[s.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" style={s.backBtn} onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color={theme.text} />
        </Pressable>
        <Text style={s.topBarTitle} numberOfLines={1}>{product.collection || product.vendor}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={favorites.has(product) ? 'Remove from favorites' : 'Save to favorites'}
            style={s.backBtn}
            onPress={() => favorites.toggle(product)}
            hitSlop={10}
          >
            <Ionicons name={favorites.has(product) ? 'heart' : 'heart-outline'} size={22} color={theme.secondary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.product.share}
            style={s.backBtn}
            onPress={() => {
              const link = `${config.appBaseUrl}/product/${product.handle}`;
              Share.share({ message: `${product.title}\n${link}`, url: link }).catch(() => {});
            }}
            hitSlop={10}
          >
            <Ionicons name="share-outline" size={22} color={theme.text} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Open cart" style={s.backBtn} onPress={() => router.push('/cart')} hitSlop={10}>
            <Ionicons name="cart-outline" size={24} color={theme.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={theme.text} />}
      >
        {/* Hero image */}
        <View style={s.heroWrap}>
          {product.image ? (
            <CachedImage uri={product.image} style={s.heroImage} accessibilityLabel={product.title} />
          ) : (
            <LinearGradient colors={['#1a1a1a', '#0f0f0f']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.heroImage} />
          )}
          <View style={s.heroBadges}>
            {onSale && (
              <View style={s.salePill}>
                <Text style={s.salePillText}>SALE</Text>
              </View>
            )}
            <View style={s.brandPill}>
              <Text style={s.brandPillText}>{product.vendor}</Text>
            </View>
          </View>
        </View>

        <View style={s.content}>
          {/* Title + price */}
          <Text style={s.eyebrow}>{product.productType || product.collection || 'PREMIUM'}</Text>
          <Text style={s.title} numberOfLines={4}>{product.title}</Text>
          {!priceIsSellable(selectedVariant?.price ?? product.price) ? <Text style={s.sampleBanner}>{copy.product.priceUnavailable}</Text> : null}
          {!live ? <Text style={s.sampleBanner}>{copy.product.sampleBanner}</Text> : null}
          <View style={s.priceRow}>
            <Text style={s.price}>{formatPrice(selectedVariant?.price ?? product.price)}</Text>
            {onSale && <Text style={s.compareAt}>{formatPrice(product.compareAtPrice!)}</Text>}
            <View style={[s.stockPill, { borderColor: stockColor }]}>
              <Text style={[s.stockPillText, { color: stockColor }]}>{stockLabel}</Text>
            </View>
          </View>

          {/* Variant selectors */}
          {product.options.map((option) => (
            <View key={option.name} style={s.optionGroup}>
              <Text style={s.optionLabel}>{option.name.toUpperCase()}</Text>
              <View style={s.optionValues}>
                {option.values.map((value) => {
                  const active = selectedOptions[option.name] === value;
                  const valueAvailable = product.variants.some(
                    (v) => v.selectedOptions.some((o) => o.name === option.name && o.value === value) && v.available,
                  );
                  return (
                    <Pressable
                      key={value}
                      accessibilityRole="button"
                      accessibilityLabel={`${option.name} ${value}${active ? ', selected' : ''}${valueAvailable ? '' : ', unavailable'}`}
                      accessibilityState={{ selected: active, disabled: !valueAvailable }}
                      disabled={!valueAvailable}
                      style={[
                        s.optionChip,
                        active && s.optionChipActive,
                        !valueAvailable && s.optionChipDisabled,
                      ]}
                      onPress={() => {
                        if (valueAvailable) setOption(option.name, value);
                      }}
                    >
                      <Text style={[s.optionChipText, active && s.optionChipTextActive, !valueAvailable && s.optionChipTextDisabled]}>
                        {value}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}

          {/* Description */}
          {product.description ? (
            <View style={s.descWrap}>
              <Text style={s.descLabel}>{copy.product.description.toUpperCase()}</Text>
              <Text style={s.desc}>{product.description}</Text>
            </View>
          ) : null}

          {/* Tags */}
          {product.tags.length > 0 && (
            <View style={s.tagsRow}>
              {product.tags.slice(0, 5).map((tag) => (
                <View key={tag} style={s.tagPill}>
                  <Text style={s.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={s.descWrap}>
            <Text style={s.descLabel}>{SIZE_GUIDE.title.toUpperCase()}</Text>
            <Text style={s.desc}>{SIZE_GUIDE.note}</Text>
            {SIZE_GUIDE.rows.map((row) => (
              <Text key={row.size} style={s.desc}>{row.size} · chest {row.chest} · waist {row.waist}</Text>
            ))}
          </View>

          {related.length > 0 ? (
            <View style={s.descWrap}>
              <Text style={s.descLabel}>{copy.product.related.toUpperCase()}</Text>
              {related.map((item) => (
                <View key={item.id} style={{ marginBottom: 12 }}>
                  <ProductCard product={item} onOpen={openProduct} />
                </View>
              ))}
            </View>
          ) : null}

          {recentHandles.length > 0 ? (
            <View style={s.descWrap}>
              <Text style={s.descLabel}>{copy.product.recent.toUpperCase()}</Text>
              {recentHandles.flatMap((handle) => {
                const item = products.find((entry) => entry.handle === handle);
                return item ? [(
                  <View key={item.id} style={{ marginBottom: 12 }}>
                    <ProductCard product={item} onOpen={openProduct} />
                  </View>
                )] : [];
              })}
            </View>
          ) : null}

          {/* Actions */}
          <View style={s.actions}>
            <Button
              label={actionLabel}
              icon={canBuy ? 'cart' : 'ban-outline'}
              variant={canBuy ? 'primary' : 'ghost'}
              onPress={handleAdd}
              disabled={!canBuy}
              style={{ flex: 1 }}
            />
            <Button
              label={copy.product.buyNow}
              icon="flash"
              variant="secondary"
              onPress={handleBuyNow}
              loading={busy}
              disabled={!canBuy}
              style={{ flex: 1, marginTop: 10 }}
            />
          </View>

          {safeStoreUrl(product.url) ? (
            <Pressable accessibilityRole="link" accessibilityLabel="View on shoponlythefinest.com" style={s.viewOnSite} onPress={() => Linking.openURL(safeStoreUrl(product.url)!).catch(() => {})}>
              <Ionicons name="open-outline" size={14} color={theme.secondary} />
              <Text style={s.viewOnSiteText}>{copy.product.viewOnSite}</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
      <InAppCheckout url={checkoutUrl} onClose={() => setCheckoutUrl(null)} onComplete={() => {}} />
    </View>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.abyss },
    notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: t.abyss },
    notFoundText: { color: t.textMuted, fontSize: 16, fontWeight: '600' },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 8, zIndex: 10 },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: t.border },
    topBarTitle: { color: t.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase' },
    heroWrap: { width: '100%', height: 420, backgroundColor: t.surfaceMuted, overflow: 'hidden', position: 'relative' },
    heroImage: { width: '100%', height: '100%' },
    heroBadges: { position: 'absolute', top: 16, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
    salePill: { backgroundColor: t.error, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
    salePillText: { color: '#ffffff', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
    brandPill: { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
    brandPillText: { color: '#f5f5f5', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
    content: { padding: 20, paddingTop: 22 },
    eyebrow: { color: t.textMuted, letterSpacing: 2, fontWeight: '700', fontSize: 11 },
    title: { color: t.text, fontSize: 26, fontWeight: '900', letterSpacing: -0.5, marginTop: 6 },
    sampleBanner: { color: t.warning, fontSize: 13, fontWeight: '700', marginTop: 8 },
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
    price: { color: t.text, fontSize: 28, fontWeight: '800' },
    compareAt: { color: t.textMuted, fontSize: 16, fontWeight: '500', textDecorationLine: 'line-through' },
    stockPill: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 4 },
    stockPillText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
    optionGroup: { marginTop: 22 },
    optionLabel: { color: t.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 10 },
    optionValues: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    optionChip: {
      backgroundColor: t.surface, borderColor: t.border, borderWidth: 1, borderRadius: t.buttonRadius,
      paddingVertical: 11, paddingHorizontal: 18, minWidth: 54, alignItems: 'center',
    },
    optionChipActive: {
      backgroundColor: t.text, borderColor: t.text, borderWidth: 1.5,
    },
    optionChipDisabled: { opacity: 0.5 },
    optionChipText: { color: t.textMuted, fontSize: 14, fontWeight: '700' },
    optionChipTextActive: { color: t.abyss, fontSize: 14, fontWeight: '800' },
    optionChipTextDisabled: { textDecorationLine: 'line-through', opacity: 0.45 },
    descWrap: { marginTop: 22 },
    descLabel: { color: t.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
    desc: { color: t.text, fontSize: 14, lineHeight: 22, fontWeight: '500' },
    tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 16 },
    tagPill: { backgroundColor: t.surfaceAccent, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: t.borderSubtle },
    tagText: { color: t.textSecondary, fontSize: 10, fontWeight: '600' },
    actions: { marginTop: 24 },
    viewOnSite: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 18, padding: 10 },
    viewOnSiteText: { color: t.secondary, fontSize: 13, fontWeight: '600' },
  });
