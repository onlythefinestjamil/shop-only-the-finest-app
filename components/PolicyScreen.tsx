import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { PageMeta } from './PageMeta';
import { useTheme } from '../lib/theme';
import type { StorePolicy } from '../lib/policies';

export function PolicyScreen({ policy }: { policy: StorePolicy }) {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <PageMeta path={policy.path} />
      <View style={s.headerRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={s.eyebrow}>Policy</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{policy.title}</Text>
        <Text style={s.updated}>Updated {policy.updated}</Text>
        {policy.blocks.map((block, index) => {
          if (block.kind === 'h') return <Text key={`${block.kind}-${index}`} style={s.heading}>{block.text}</Text>;
          if (block.kind === 'li') return <Text key={`${block.kind}-${index}`} style={s.item}>{`•  ${block.text}`}</Text>;
          return <Text key={`${block.kind}-${index}`} style={s.body}>{block.text}</Text>;
        })}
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
    title: { color: t.text, fontSize: 36, fontFamily: t.fontHeading, marginBottom: 6 },
    updated: { color: t.textMuted, fontSize: 12, fontFamily: t.fontBody, marginBottom: 16 },
    heading: { color: t.text, fontSize: 18, fontFamily: t.fontHeadingMedium, marginTop: 16, marginBottom: 8 },
    body: { color: t.textSecondary, fontSize: 15, lineHeight: 23, fontFamily: t.fontBody, marginBottom: 10 },
    item: { color: t.textSecondary, fontSize: 15, lineHeight: 23, fontFamily: t.fontBody, marginBottom: 6, paddingLeft: 4 },
  });
