import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button } from '../../components/Button';
import { useAuth } from '../../lib/authContext';
import { listCustomerOrders, type OrderHistory } from '../../lib/customerOrders';
import { copy } from '../../lib/copy';
import type { StoreOrder } from '../../lib/orders';
import { useTheme } from '../../lib/theme';

/** One order from listCustomerOrders. The server uses the signed-in account. */
export default function OrderDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const auth = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = styles(theme);
  const [history, setHistory] = useState<OrderHistory | null>(null);
  const signedIn = auth.status === 'signed_in';

  useEffect(() => {
    if (!signedIn) return undefined;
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
  }, [signedIn]);

  const shown: OrderHistory | null = signedIn ? history : { status: 'signed-out' };
  const order: StoreOrder | undefined = shown?.status === 'ok'
    ? shown.orders.find((item) => item.id === id || item.number === id)
    : undefined;
  const message = shown?.status === 'unavailable'
    ? copy.orders.unavailable
    : shown?.status === 'signed-out'
      ? copy.orders.signIn
      : shown?.status === 'failed'
        ? copy.orders.failed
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
        <Text style={s.title}>{order ? order.number : copy.orders.detailTitle}</Text>
        {message ? <Text style={s.body}>{message}</Text> : null}
        {shown?.status === 'signed-out' ? (
          <Button label={copy.profile.signIn} icon="log-in-outline" onPress={() => { auth.loginHosted().catch(() => {}); }} />
        ) : null}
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
