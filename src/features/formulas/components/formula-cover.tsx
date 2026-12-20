import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { getImageUri } from '@/lib/image-storage';
import { useTheme, useWindowClass } from '@/theme';

/** The formula's photo across the page. Decorative: the name is right below it. */
export function FormulaCover({ imageUri }: { imageUri: string }) {
  const theme = useTheme();
  // Wider on tablets, so the recipe stays on the first screen.
  const aspectRatio = useWindowClass() === 'compact' ? 4 / 3 : 2;

  return (
    <Image
      source={{ uri: getImageUri(imageUri) }}
      style={[styles.image, { aspectRatio, borderRadius: theme.radii.lg }]}
      transition={theme.durations.normal}
      alt=""
    />
  );
}

const styles = StyleSheet.create({
  image: { width: '100%' },
});
