import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter, type Href } from 'expo-router';
import { Button } from '../../components/Button';
import { copy } from '../../lib/copy';
import { takeGuestReturn } from '../../lib/guestReturn';
import { socialSignInEnabled } from '../../lib/launchFlags';
import { useTheme } from '../../lib/theme';

/**
 * /auth is the old universal-link return. The guest launch flag is off, so
 * this screen sends the shopper to the shop and does not read the URL.
 * A failed website return can put an access token in the query on the
 * GTM-loaded /auth page. This screen must not read or show that link.
 */
export default function AuthReturnScreen() {
  const theme = useTheme();
  const router = useRouter();
  const s = styles(theme);
  const [next, setNext] = useState<string | null>(null);

  useEffect(() => {
    takeGuestReturn().then((path) => setNext(path ?? '/shop')).catch(() => setNext('/shop'));
  }, []);

  if (!socialSignInEnabled()) {
    if (!next) return null;
    return <Redirect href={next as Href} />;
  }

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{copy.authReturn.title}</Text>
        <Text style={s.body}>{copy.authReturn.body}</Text>
        <Button label={copy.authReturn.profile} onPress={() => router.replace('/profile')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.abyss },
    content: { padding: 24, paddingTop: 48 },
    title: { color: t.text, fontSize: 34, fontFamily: t.fontHeading, marginBottom: 12 },
    body: { color: t.textSecondary, fontSize: 16, lineHeight: 24, fontFamily: t.fontBody, marginBottom: 24 },
  });
