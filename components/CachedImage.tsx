import { Image, type ImageStyle } from 'expo-image';
import { StyleSheet, type StyleProp } from 'react-native';

type Props = {
  uri: string | null;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
};

/** Product photos cached in memory and on disk. */
export function CachedImage({ uri, style, accessibilityLabel }: Props) {
  if (!uri) return null;
  return (
    <Image
      source={{ uri }}
      style={[styles.fill, style]}
      contentFit="cover"
      cachePolicy="memory-disk"
      recyclingKey={uri}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
});
