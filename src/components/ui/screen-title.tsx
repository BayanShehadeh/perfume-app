import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { AccentRule } from './accent-rule';
import { Text } from './text';

export type ScreenTitleProps = {
  title: string;
  /** Larger, for the name of one thing, such as a perfume. */
  large?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Title in the brand font with a gold line — SPEC §7.3. */
export function ScreenTitle({ title, large = false, style }: ScreenTitleProps) {
  const theme = useTheme();

  return (
    <View style={[{ gap: theme.spacing.xxs }, style]}>
      <Text variant={large ? 'display' : 'h1'}>{title}</Text>
      <AccentRule />
    </View>
  );
}
