import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { GuestPrompt } from '../components/GuestPrompt';
import { useAuth } from '../lib/authContext';
import { listCustomerOrders, type OrderHistory } from '../lib/customerOrders';
import { copy } from '../lib/copy';
import { gateGuestAction } from '../lib/guestMode';
import { useTheme } from '../lib/theme';

/**
 * Guests are asked to sign in. Signed-in history comes from listCustomerOrders.
 * 401 asks for sign-in. 503 says history is unavailable.
 */
export default function OrdersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const auth = useAuth();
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
  const message = shown?.status === 'unavailable'
    ? copy.orders.unavailable
    : shown?.status === 'failed'
      ? copy.orders.failed
      : shown?.status === 'signed-out'
        ? copy.orders.guest
        : null;

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.eyebrow}>Orders</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{copy.orders.title}</Text>
        {shown?.status === 'signed-out' ? <GuestPrompt message={copy.orders.guest} returnTo="/orders" /> : null}
        {message && shown?.status !== 'signed-out' ? <Text style={s.body}>{message}</Text> : null}
        {shown?.status === 'ok' && shown.orders.length === 0 ? <Text style={s.body}>{copy.orders.empty}</Text> : null}
        {shown?.status === 'ok' ? shown.orders.map((order) => (
          <Pressable
            key={order.id}
            accessibilityRole="button"
            accessibilityLabel={`Order ${order.number}`}
            onPress={() => router.push({ pathname: '/orders/[id]', params: { id: order.id } })}
            style={s.row}
          >
            <Text style={s.rowTitle}>{order.number}</Text>
            <Text style={s.body}>{order.status}</Text>
          </Pressable>
        )) : null}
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
    title: { color: t.text, fontSize: 36, fontFamily: t.fontHeading, marginBottom: 12 },
    body: { color: t.textSecondary, fontSize: 15, lineHeight: 22, fontFamily: t.fontBody, marginBottom: 12 },
    row: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: t.border },
    rowTitle: { color: t.text, fontSize: 18, fontFamily: t.fontBodySemiBold, marginBottom: 4 },
  });
