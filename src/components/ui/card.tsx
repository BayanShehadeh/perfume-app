import { Pressable, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme, type Spacing } from '@/theme';

export type CardProps = Omit<ViewProps, 'style'> & {
  /** Makes the whole card pressable. */
  onPress?: () => void;
  /** Accessible label, required when the card is pressable. */
  accessibilityLabel?: string;
  /** Inner padding. Defaults to `md` (16). */
  padding?: Spacing;
  /** Soft shadow. Defaults to true. */
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Card({
  onPress,
  padding = 'md',
  elevated = true,
  style,
  children,
  ...rest
}: CardProps) {
  const theme = useTheme();

  const cardStyle: ViewStyle = {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing[padding],
    ...(elevated ? theme.shadows.low : null),
  };

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          cardStyle,
          pressed && { backgroundColor: theme.colors.primarySoft },
          style,
        ]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[cardStyle, style]} {...rest}>
      {children}
    </View>
  );
}
