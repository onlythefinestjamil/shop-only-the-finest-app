/**
 * Cart — shopping cart with quantity controls, subtotal, and checkout.
 * Checkout creates a Shopify checkout URL via the Base44 server function and
 * opens it in the in-app checkout. Falls back to a cart permalink.
 */

import React, { useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CachedImage } from '../../components/CachedImage';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../lib/theme';
import { useCart } from '../../lib/cartContext';
import { createCheckoutUrl, formatPrice, priceIsSellable } from '../../lib/shopify';
import { sanitizeDiscountCode, shippingMessage, shippingQualified } from '../../lib/discount';
import { lineTotal, unavailableLineKeys } from '../../lib/cartMath';
import { checkoutBlock, createSingleFlight } from '../../lib/checkoutGate';
import { hitSlopFor } from '../../lib/a11y';
import { useCatalog } from '../../lib/catalogContext';
import { track } from '../../lib/analytics';
import { copy } from '../../lib/copy';
import type { CartLine } from '../../lib/cartContext';
import { Button } from '../../components/Button';
import InAppCheckout from '../../components/InAppCheckout';
import { discountEntry, iosKeyboardBehavior } from '../../lib/textEntry';

const checkoutFlight = createSingleFlight();

export default function CartScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { lines, subtotal, count, updateQuantity, removeItem, restoreLine, clear, jukeDropped, dismissJukeNotice } = useCart();
  const { products, live } = useCatalog();
  const s = styles(theme);
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [undo, setUndo] = useState<CartLine | null>(null);
  const [discountDraft, setDiscountDraft] = useState('');

  const handleRemove = (key: string) => {
    const line = lines.find((item) => item.key === key);
    removeItem(key);
    if (line) setUndo(line);
  };

  const handleCheckout = async () => {
    if (lines.length === 0 || !checkoutFlight.start()) return;
    const lineItems = lines
      .filter((l) => l.variantId)
      .map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
    const block = checkoutBlock({
      live,
      unavailableCount: unavailableLineKeys(lines, products, live).length,
      unsellableCount: lines.filter((line) => !priceIsSellable(line.price)).length,
      discountDraft,
      lineCount: lines.length,
      linesWithVariant: lineItems.length,
    });
    if (block === 'offline') {
      checkoutFlight.finish();
      Alert.alert('Offline', copy.cart.offline);
      return;
    }
    if (block === 'stock' || block === 'variant') {
      checkoutFlight.finish();
      Alert.alert('Stock check', copy.cart.stock);
      return;
    }
    if (block === 'price') {
      checkoutFlight.finish();
      Alert.alert('Price', copy.cart.price);
      return;
    }
    if (block === 'discount') {
      checkoutFlight.finish();
      Alert.alert('Discount', 'Use letters, numbers, or a hyphen.');
      return;
    }
    track('begin_checkout', { value: subtotal, items: count });
    setCheckingOut(true);
    const url = await createCheckoutUrl(lineItems, sanitizeDiscountCode(discountDraft)).catch(() => null);
    setCheckingOut(false);
    checkoutFlight.finish();
    if (url) {
      setCheckoutUrl(url);
    } else {
      Alert.alert('Checkout', 'Could not start checkout. Try again in a moment.');
    }
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? iosKeyboardBehavior : undefined}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingBottom: 120 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable accessible={false} onPress={Keyboard.dismiss} style={{ flexGrow: 1 }}>
        <View style={s.header}>
          <Text style={s.eyebrow}>YOUR SELECTION</Text>
          <Text style={s.title}>Cart</Text>
          <Text style={s.subtitle}>{count} {count === 1 ? 'item' : 'items'} ready for checkout</Text>
          {jukeDropped ? (
            <Pressable accessibilityRole="button" accessibilityLabel={copy.cart.jukeDropped} onPress={dismissJukeNotice}>
              <Text style={s.jukeNotice}>{copy.cart.jukeDropped}</Text>
            </Pressable>
          ) : null}
        </View>

        {lines.length === 0 ? (
          <View style={s.emptyCard}>
            <Ionicons name="bag-outline" size={56} color={theme.textMuted} />
            <Text style={s.emptyTitle}>{copy.cart.emptyTitle}</Text>
            <Text style={s.emptySub}>{copy.cart.emptyBody}</Text>
          </View>
        ) : (
          <View style={s.list}>
            {lines.map((line) => (
              <View key={line.key} style={s.line}>
                <View style={s.lineImageWrap}>
                  {line.image ? (
                    <CachedImage uri={line.image} style={s.lineImage} accessibilityLabel={line.title} />
                  ) : (
                    <View style={[s.lineImage, { backgroundColor: theme.surfaceMuted, alignItems: 'center', justifyContent: 'center' }]}>
                      <Ionicons name="image-outline" size={22} color={theme.textMuted} />
                    </View>
                  )}
                </View>
                <View style={s.lineInfo}>
                  <Text style={s.lineTitle} numberOfLines={2}>{line.title}</Text>
                  {line.variantTitle && line.variantTitle !== line.title && (
                    <Text style={s.lineVariant}>{line.variantTitle}</Text>
                  )}
                  <View style={s.lineOptions}>
                    {Object.entries(line.options).map(([name, value]) => (
                      <View key={name} style={s.optionPill}>
                        <Text style={s.optionPillText}>{name}: {value}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={s.linePrice}>{formatPrice(lineTotal(line.price, line.quantity))}</Text>
                </View>
                <View style={s.lineControls}>
                  <View style={s.qtyRow}>
                    <PressableQty label="−" product={line.title} onPress={() => updateQuantity(line.key, line.quantity - 1)} />
                    <Text style={s.qtyValue}>{line.quantity}</Text>
                    <PressableQty label="+" product={line.title} onPress={() => updateQuantity(line.key, line.quantity + 1)} />
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${line.title}`} onPress={() => handleRemove(line.key)} hitSlop={8} style={{ padding: 6 }}>
                    <Ionicons name="trash-outline" size={20} color={theme.error} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {lines.length > 0 && (
          <View style={s.footer}>
            <View style={s.subtotalRow}>
              <Text style={s.subtotalLabel}>Subtotal</Text>
              <Text style={s.subtotalValue}>{formatPrice(subtotal)}</Text>
            </View>
            <Text style={[s.shippingNote, !shippingQualified(subtotal) && { color: theme.textMuted }]}>{shippingMessage(subtotal)}</Text>
            <TextInput
              value={discountDraft}
              onChangeText={setDiscountDraft}
              placeholder="Discount code"
              placeholderTextColor={theme.textMuted}
              accessibilityLabel="Discount code"
              style={s.discount}
              {...discountEntry}
              onSubmitEditing={Keyboard.dismiss}
            />
            {discountDraft.trim() && !sanitizeDiscountCode(discountDraft) ? (
              <Text style={s.shippingNote}>Use letters, numbers, or a hyphen.</Text>
            ) : null}
            <Button label="Proceed to Checkout" icon="card" variant="primary" onPress={handleCheckout} loading={checkingOut} style={{ marginTop: 12 }} />
            <Button label="Clear Cart" icon="trash-outline" variant="ghost" onPress={clear} style={{ marginTop: 8 }} />
          </View>
        )}
        </Pressable>
      </ScrollView>
      {undo ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo remove"
          style={[s.undo, { bottom: insets.bottom + 88 }]}
          onPress={() => {
            restoreLine(undo);
            setUndo(null);
          }}
        >
          <Text style={s.undoText}>Removed {undo.title}. Undo</Text>
        </Pressable>
      ) : null}
    <InAppCheckout
      url={checkoutUrl}
      onClose={() => setCheckoutUrl(null)}
      onComplete={() => {
        track('purchase', { value: subtotal, items: count });
        clear();
      }}
    />
    </KeyboardAvoidingView>
  );
}

function PressableQty({ label, product, onPress }: { label: string; product: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === '+' ? `Increase quantity of ${product}` : `Decrease quantity of ${product}`}
      onPress={onPress}
      hitSlop={hitSlopFor(28)}
      style={({ pressed }) => ({
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: theme.surfaceAccent,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{label}</Text>
    </Pressable>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.abyss },
    header: { paddingHorizontal: 20, marginBottom: 18 },
    eyebrow: { color: t.textMuted, letterSpacing: 3, fontWeight: '700', fontSize: 11 },
    title: { color: t.text, fontSize: 34, fontWeight: '900', letterSpacing: -1, marginTop: 6 },
    subtitle: { color: t.textMuted, fontSize: 14, marginTop: 4 },
    jukeNotice: { color: t.warning, fontSize: 13, lineHeight: 18, marginTop: 10, fontFamily: t.fontBody },
    emptyCard: { marginHorizontal: 20, alignItems: 'center', paddingVertical: 40, gap: 12, backgroundColor: t.surface, borderRadius: t.cardRadius, padding: 20 },
    emptyTitle: { color: t.text, fontSize: 18, fontWeight: '700', marginTop: 12 },
    emptySub: { color: t.textMuted, fontSize: 14, textAlign: 'center' },
    list: { paddingHorizontal: 20, gap: 12 },
    line: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: t.surface, borderColor: t.border, borderWidth: 1, borderRadius: t.cardRadius,
      padding: 12, overflow: 'hidden',
    },
    lineImageWrap: { width: 64, height: 64, borderRadius: 10, overflow: 'hidden', backgroundColor: t.surfaceMuted },
    lineImage: { width: '100%', height: '100%' },
    lineInfo: { flex: 1, gap: 4 },
    lineTitle: { color: t.text, fontSize: 14, fontWeight: '700' },
    lineVariant: { color: t.textMuted, fontSize: 12 },
    lineOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
    optionPill: { backgroundColor: t.surfaceAccent, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 1, borderColor: t.borderSubtle },
    optionPillText: { color: t.textSecondary, fontSize: 10, fontWeight: '600' },
    linePrice: { color: t.text, fontSize: 15, fontWeight: '800', marginTop: 2 },
    lineControls: { alignItems: 'center', gap: 10 },
    qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.surfaceMuted, borderRadius: t.buttonRadius, paddingHorizontal: 4, paddingVertical: 4 },
    qtyValue: { color: t.text, fontSize: 14, fontWeight: '800', minWidth: 18, textAlign: 'center' },
    footer: { paddingHorizontal: 20, paddingTop: 24 },
    subtotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: t.borderSubtle, paddingTop: 14 },
    subtotalLabel: { color: t.textMuted, fontSize: 15, fontWeight: '600' },
    subtotalValue: { color: t.text, fontSize: 26, fontWeight: '900' },
    shippingNote: { color: t.success, fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginTop: 6 },
    discount: {
      marginTop: 12, borderWidth: 1, borderColor: t.border, borderRadius: t.buttonRadius,
      color: t.text, paddingHorizontal: 14, paddingVertical: 12, fontFamily: t.fontBody,
    },
    undo: {
      position: 'absolute',
      left: 20,
      right: 20,
      backgroundColor: t.surface,
      borderColor: t.border,
      borderWidth: 1,
      borderRadius: t.cardRadius,
      padding: 14,
    },
    undoText: { color: t.text, fontSize: 14, fontFamily: t.fontBodySemiBold },
  });
