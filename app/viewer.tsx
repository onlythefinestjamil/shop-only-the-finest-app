import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CachedImage } from '../components/CachedImage';
import { useTheme } from '../lib/theme';

export default function ViewerScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { uri, title } = useLocalSearchParams<{ uri: string; title?: string }>();

  return (
    <View style={[styles.screen, { backgroundColor: theme.abyss, paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close viewer" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={26} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>{title || 'Lookbook'}</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView
        style={{ flex: 1 }}
        maximumZoomScale={4}
        minimumZoomScale={1}
        centerContent
        contentContainerStyle={styles.zoom}
        accessibilityLabel="Pinch to zoom"
      >
        <CachedImage uri={uri ?? null} style={styles.image} accessibilityLabel={title || 'Lookbook image'} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  title: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700' },
  zoom: { flexGrow: 1, justifyContent: 'center' },
  image: { width: '100%', height: 520 },
});
