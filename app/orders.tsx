import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../lib/theme';
import { orderTrackingReady } from '../lib/launchFlags';
import { copy } from '../lib/copy';
import { customerOrdersResult } from '../lib/customerAccount';

/**
 * Order history scaffold.
 * The account service has no Orders schema, and the Customer Account shop id
 * is still a placeholder, so this screen does not call the network.
 */
export default function OrdersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);
  const history = customerOrdersResult();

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
        <Text style={s.body}>{copy.orders.body}</Text>
        <Text style={s.body}>{copy.orders.customerAccount}</Text>
        {history.orders.length === 0 ? (
          <Text style={s.body}>
            {history.reason === 'unconfigured'
              ? 'Nothing is loaded until the Customer Account shop id and client id replace the placeholders.'
              : 'The Customer Account query is not connected, so this list stays empty.'}
          </Text>
        ) : (
          history.orders.map((order) => (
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
          ))
        )}
        <Text style={s.body}>
          {orderTrackingReady()
            ? 'Tracking is marked live, but this build still will not query a missing entity.'
            : copy.orders.tracking}
        </Text>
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
