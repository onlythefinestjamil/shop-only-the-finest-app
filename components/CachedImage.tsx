import { Image, type ImageStyle } from 'expo-image';
import { StyleSheet, type StyleProp } from 'react-native';
import { shopifyCdnWidth } from '../lib/images';

type Props = {
  uri: string | null;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
  width?: number;
};

/** Product photos cached in memory and on disk. Shopify CDN urls request a width. */
export function CachedImage({ uri, style, accessibilityLabel, width = 800 }: Props) {
  const sized = shopifyCdnWidth(uri, width);
  if (!sized) return null;
  return (
    <Image
      source={{ uri: sized }}
      style={[styles.fill, style]}
      contentFit="cover"
      cachePolicy="memory-disk"
      recyclingKey={sized}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
});
