import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { useTheme } from '@/theme';

import { iconSizes, iconStrokeWidth, type IconComponent } from './icon';

export type IconButtonProps = Omit<PressableProps, 'children' | 'style' | 'accessibilityLabel'> & {
  icon: IconComponent;
  /** Required: an icon alone says nothing to a screen reader. */
  accessibilityLabel: string;
};

export function IconButton({ icon: Icon, ...rest }: IconButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.base,
        {
          width: theme.minTouchTarget,
          height: theme.minTouchTarget,
          borderRadius: theme.radii.full,
        },
        pressed && { backgroundColor: theme.colors.primarySoft },
      ]}
      {...rest}
    >
      <Icon size={iconSizes.lg} color={theme.colors.text} strokeWidth={iconStrokeWidth} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
