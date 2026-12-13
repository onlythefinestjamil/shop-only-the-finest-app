import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeWebView } from '../components/SafeWebView';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';
import { copy } from '../lib/copy';
import { Button } from '../components/Button';

const STUDIO_URL = 'https://www.shoponlythefinest.com/design-studio';

export default function DesignStudioScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <View style={[styles.screen, { backgroundColor: theme.abyss, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={[styles.bar, { borderBottomColor: theme.border }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close Design Studio" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>{copy.studio.title}</Text>
        <View style={{ width: 24 }} />
      </View>
      {failed ? (
        <View style={styles.failed}>
          <Text style={{ color: theme.textSecondary, textAlign: 'center' }}>{copy.studio.failed}</Text>
          <Button label={copy.studio.retry} onPress={() => { setFailed(false); setAttempt((n) => n + 1); }} style={{ marginTop: 16 }} />
        </View>
      ) : (
        <SafeWebView
          key={attempt}
          uri={STUDIO_URL}
          surface="studio"
          startInLoadingState
          onError={() => setFailed(true)}
          onHttpError={(event) => {
            if (event.nativeEvent.statusCode >= 400) setFailed(true);
          }}
          style={{ flex: 1, backgroundColor: theme.abyss }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  title: { fontSize: 16, fontWeight: '700' },
  failed: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
});
