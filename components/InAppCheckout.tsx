/**
 * InAppCheckout — Shopify checkout inside the app (never bounces to Safari).
 * Full-screen modal WebView over the checkout URL; closes on cancel and
 * clears the cart when Shopify lands on the thank-you page.
 */

import React, { useEffect, useRef } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeWebView } from './SafeWebView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isCheckoutComplete } from '../lib/checkoutComplete';
import { palette } from '../lib/designTokens';
import { useTheme } from '../lib/theme';

type Props = {
  url: string | null;
  onClose: (completed: boolean) => void;
  onComplete: () => void;
};

export default function InAppCheckout({ url, onClose, onComplete }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const completedRef = useRef(false);

  useEffect(() => {
    completedRef.current = false;
  }, [url]);

  useEffect(() => {
    if (!url) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose(false);
      return true;
    });
    return () => subscription.remove();
  }, [url, onClose]);

  if (!url) return null;

  const allowCheckoutNav = (target: string): boolean => {
    if (!isCheckoutComplete(target || '')) return true;
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete();
      onClose(true);
    }
    return false;
  };

  return (
    <View accessibilityViewIsModal style={[styles.overlay, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={[styles.bar, { borderBottomColor: theme.border }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close checkout" onPress={() => onClose(false)} hitSlop={12} style={styles.closeWrap}>
          <Ionicons name="close" size={22} color={palette.white} />
        </Pressable>
        <Text style={[styles.title, { color: palette.white }]}>Secure Checkout</Text>
        <View style={{ width: 22 }} />
      </View>
      <SafeWebView
        uri={url}
        surface="checkout"
        onAllowed={allowCheckoutNav}
        startInLoadingState
        renderLoading={() => (
          <View style={[styles.loading, { backgroundColor: theme.abyss }]}>
            <Text style={{ color: theme.textSecondary }}>Loading checkout…</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: palette.ink },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  closeWrap: { padding: 4 },
  title: { fontSize: 15, fontWeight: '700', letterSpacing: 0.5 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
