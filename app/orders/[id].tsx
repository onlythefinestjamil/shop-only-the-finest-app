import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { GuestPrompt } from '../../components/GuestPrompt';
import { useAuth } from '../../lib/authContext';
import { listCustomerOrders, type OrderHistory } from '../../lib/customerOrders';
import { copy } from '../../lib/copy';
import { gateGuestAction } from '../../lib/guestMode';
import type { StoreOrder } from '../../lib/orders';
import { useTheme } from '../../lib/theme';

/** Guests sign in first. A signed-in order comes from listCustomerOrders. */
export default function OrderDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const auth = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = styles(theme);
  const guest = gateGuestAction('orders', auth.status === 'signed_in') === 'sign-in';
  const [history, setHistory] = useState<OrderHistory | null>(null);

  useEffect(() => {
    if (guest) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      listCustomerOrders().then((result) => {
        if (active) setHistory(result);
      }).catch(() => {
        if (active) setHistory({ status: 'failed' });
      });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [guest]);

  const shown: OrderHistory | null = guest ? { status: 'signed-out' } : history;
  const order: StoreOrder | undefined = shown?.status === 'ok'
    ? shown.orders.find((item) => item.id === id || item.number === id)
    : undefined;
  const message = shown?.status === 'unavailable'
    ? copy.orders.unavailable
    : shown?.status === 'failed'
      ? copy.orders.failed
      : shown?.status === 'signed-out'
        ? null
        : order || shown == null
          ? null
          : copy.orders.detailBody;

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.eyebrow}>Order</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={s.content}>
        {shown?.status === 'signed-out' ? <GuestPrompt message={copy.orders.guest} returnTo="/orders" /> : null}
        <Text style={s.title}>{order ? order.number : copy.orders.detailTitle}</Text>
        {message ? <Text style={s.body}>{message}</Text> : null}
        {order ? (
          <>
            <Text style={s.body}>{order.status}</Text>
            <Text style={s.body}>{order.date}</Text>
            {order.trackingNumber ? <Text style={s.body}>{order.trackingNumber}</Text> : <Text style={s.body}>{copy.orders.tracking}</Text>}
          </>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.abyss },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
    eyebrow: { color: t.textMuted, fontSize: 11, letterSpacing: 2.5, textTransform: 'uppercase', fontFamily: t.fontBodyMedium },
    content: { padding: 20 },
    title: { color: t.text, fontSize: 32, fontFamily: t.fontHeading, marginBottom: 12 },
    body: { color: t.textSecondary, fontSize: 15, lineHeight: 22, fontFamily: t.fontBody, marginBottom: 12 },
  });
