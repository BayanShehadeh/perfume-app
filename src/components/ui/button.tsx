import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme, type ColorToken, type Theme } from '@/theme';

import { iconSizes, iconStrokeWidth, type IconComponent } from './icon';
import { Text } from './text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and blocks presses. */
  loading?: boolean;
  /** Stretch to the parent's width. */
  fullWidth?: boolean;
  /** Icon shown before the title. */
  icon?: IconComponent;
  style?: StyleProp<ViewStyle>;
};

type VariantColors = {
  background: string;
  pressedBackground: string;
  border: string;
  label: ColorToken;
};

function getVariantColors(variant: ButtonVariant, { colors }: Theme): VariantColors {
  switch (variant) {
    case 'primary':
      return {
        background: colors.primary,
        pressedBackground: colors.primaryPressed,
        border: colors.primary,
        label: 'onPrimary',
      };
    case 'secondary':
      return {
        background: colors.surface,
        pressedBackground: colors.primarySoft,
        border: colors.primary,
        label: 'primary',
      };
    case 'ghost':
      return {
        background: 'transparent',
        pressedBackground: colors.primarySoft,
        border: 'transparent',
        label: 'primary',
      };
    case 'danger':
      return {
        background: colors.danger,
        pressedBackground: colors.danger,
        border: colors.danger,
        label: 'onPrimary',
      };
  }
}

const heights: Record<ButtonSize, number> = { md: 48, sm: 40 };

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon: Icon,
  style,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled || loading;
  const variantColors = getVariantColors(variant, theme);
  const labelColor: ColorToken = isDisabled ? 'onDisabled' : variantColors.label;
  const isFlat = variant === 'ghost';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      // Small buttons still get a 48dp touch target (SPEC §7.4).
      hitSlop={size === 'sm' ? (theme.minTouchTarget - heights.sm) / 2 : undefined}
      style={({ pressed }) => [
        styles.base,
        {
          height: heights[size],
          paddingHorizontal: size === 'md' ? theme.spacing.lg : theme.spacing.md,
          borderRadius: theme.radii.md,
          backgroundColor: variantColors.background,
          borderColor: variantColors.border,
        },
        pressed && { backgroundColor: variantColors.pressedBackground },
        pressed && variant === 'danger' && styles.dangerPressed,
        isDisabled && {
          backgroundColor: isFlat ? 'transparent' : theme.colors.disabled,
          borderColor: isFlat ? 'transparent' : theme.colors.disabled,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
      {...rest}
    >
      <View style={[styles.content, { gap: theme.spacing.xs }]}>
        {loading ? (
          <ActivityIndicator testID="button-spinner" color={theme.colors[labelColor]} />
        ) : (
          Icon && (
            <Icon
              size={iconSizes.md}
              color={theme.colors[labelColor]}
              strokeWidth={iconStrokeWidth}
            />
          )
        )}
        <Text variant="bodyStrong" color={labelColor} numberOfLines={1}>
          {title}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    alignSelf: 'flex-start',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  dangerPressed: {
    opacity: 0.85,
  },
});
