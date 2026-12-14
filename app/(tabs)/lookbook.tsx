/**
 * Lookbook tab — visual hub for the store's lookbook and brand story.
 * Opens the live site sections (Lookbook, About) in the browser.
 */

import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../lib/theme';
import { useCatalog } from '../../lib/catalogContext';
import { CachedImage } from '../../components/CachedImage';
import { ProductHeroMedia } from '../../components/ProductHeroMedia';
import { copy } from '../../lib/copy';
import { heroDropProduct } from '../../lib/heroModels';
import { hero3dViewerEnabled } from '../../lib/launchFlags';

const SECTIONS = [
  {
    icon: 'images',
    title: 'Design Studio',
    sub: 'Opens in the app with a native header. The studio itself stays on the website.',
    route: '/design-studio',
  },
  {
    icon: 'information-circle',
    title: 'About the Brand',
    sub: 'The story behind Only The Finest. Crafted for the chosen.',
    route: '/about',
  },
  {
    icon: 'help-circle',
    title: 'FAQ',
    sub: 'Sizing, checkout, and account deletion.',
    route: '/faq',
  },
  {
    icon: 'mail',
    title: 'Contact',
    sub: 'Email the house about an order or a size.',
    route: '/contact',
  },
];

export default function LookbookScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { products, loading, error } = useCatalog();
  const s = styles(theme);
  const shots = products.filter((product) => product.image).slice(0, 24);
  const drop = heroDropProduct(products, hero3dViewerEnabled());

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView style={s.scroll} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 96 }]} showsVerticalScrollIndicator={false}>
        <Text style={s.headerTitle} maxFontSizeMultiplier={1.6}>{copy.lookbook.title}</Text>
        <Text style={s.headerSub}>{copy.lookbook.subtitle}</Text>
        {drop ? (
          <View style={s.drop}>
            <Text style={s.dropEyebrow}>{copy.lookbook.dropEyebrow}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.lookbook.openDrop}
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: drop.handle } })}
            >
              <Text style={s.dropTitle}>{drop.title}</Text>
            </Pressable>
            <Text style={s.headerSub}>{copy.lookbook.dropBody}</Text>
            <View style={s.dropStage}>
              <ProductHeroMedia product={drop} />
            </View>
          </View>
        ) : null}
        {error ? <Text style={s.headerSub}>{error}</Text> : null}
        {loading && shots.length === 0 ? (
          <View style={s.loading}>
            <ActivityIndicator color={theme.text} />
            <Text style={s.headerSub}>{copy.lookbook.loading}</Text>
          </View>
        ) : shots.length === 0 ? (
          <Text style={s.headerSub}>{copy.lookbook.empty}</Text>
        ) : null}
        <View style={s.gallery}>
          {shots.map((product) => (
            <Pressable
              key={product.id}
              accessibilityRole="imagebutton"
              accessibilityLabel={`Open ${product.title}`}
              style={s.shot}
              onPress={() => router.push({ pathname: '/viewer', params: { uri: product.image ?? '', title: product.title } })}
            >
              <CachedImage uri={product.image} width={360} accessibilityLabel={product.title} />
            </Pressable>
          ))}
        </View>

        {SECTIONS.map((section) => (
          <Pressable
            key={section.title}
            style={s.card}
            accessibilityRole="button"
            accessibilityLabel={section.title}
            onPress={() => router.push(section.route as never)}
          >
            <View style={s.iconWrap}>
              <Ionicons name={section.icon as never} size={20} color={theme.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>{section.title}</Text>
              <Text style={s.cardSub}>{section.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.abyss },
    scroll: { flex: 1 },
    content: { paddingVertical: 24, paddingBottom: 120 },
    headerTitle: {
      color: t.text,
      fontSize: 28,
      fontWeight: '700',
      fontFamily: t.fontBodyBold,
      marginHorizontal: 20,
      marginBottom: 4,
    },
    headerSub: { color: t.textMuted, fontSize: 13, fontFamily: t.fontBody, marginHorizontal: 20, marginBottom: 16 },
    drop: { marginBottom: 8 },
    dropEyebrow: {
      color: t.secondary,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 2,
      marginHorizontal: 20,
      marginBottom: 4,
      fontFamily: t.fontBodySemiBold,
    },
    dropTitle: {
      color: t.text,
      fontSize: 28,
      fontFamily: t.fontHeading,
      marginHorizontal: 20,
      marginBottom: 4,
    },
    dropStage: {
      marginHorizontal: 20,
      marginBottom: 18,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: t.surface,
    },
    loading: { alignItems: 'center', paddingVertical: 24, gap: 8 },
    gallery: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, gap: 8, marginBottom: 18 },
    shot: { width: '31%', aspectRatio: 0.8, borderRadius: 10, overflow: 'hidden', backgroundColor: t.surface },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      marginHorizontal: 20,
      marginBottom: 12,
      backgroundColor: t.surface,
      borderColor: t.border,
      borderWidth: 1,
      borderRadius: t.cardRadius,
      padding: 16,
    },
    iconWrap: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: `${t.secondary}14`,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: { color: t.text, fontSize: 15, fontWeight: '600', fontFamily: t.fontBodySemiBold, marginBottom: 3 },
    cardSub: { color: t.textMuted, fontSize: 12.5, lineHeight: 17, fontFamily: t.fontBody },
  });
