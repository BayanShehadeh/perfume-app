import { Image } from 'expo-image';
import { FlaskConical } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { iconStrokeWidth } from '@/components/ui';
import { getImageUri } from '@/lib/image-storage';
import { useTheme } from '@/theme';

type FormulaImageProps = { imageUri: string | null; size: number };

/** The formula's photo, or an icon when it has none. Decorative: its name is always beside it. */
export function FormulaImage({ imageUri, size }: FormulaImageProps) {
  const theme = useTheme();
  const box = { width: size, height: size, borderRadius: theme.radii.md };

  if (imageUri) {
    return (
      <Image source={{ uri: getImageUri(imageUri) }} recyclingKey={imageUri} style={box} alt="" />
    );
  }
  return (
    <View style={[box, styles.placeholder, { backgroundColor: theme.colors.primarySoft }]}>
      <FlaskConical size={size / 2} color={theme.colors.primary} strokeWidth={iconStrokeWidth} />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
