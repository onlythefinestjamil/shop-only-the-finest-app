import Head from 'expo-router/head';
import { Platform } from 'react-native';
import { metaForPath } from '../lib/pageMeta';

/** Sets the document title on Expo web. Native screens ignore it. */
export function PageMeta({ path }: { path: string }) {
  if (Platform.OS !== 'web') return null;
  const meta = metaForPath(path);
  return (
    <Head>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
    </Head>
  );
}
