import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme';

import { iconSizes, iconStrokeWidth } from './icon';
import { Text } from './text';

export type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** `radio` when only one chip of the group can be selected. Defaults to `checkbox`. */
  role?: 'checkbox' | 'radio';
};

export function Chip({ label, selected, onPress, role = 'checkbox' }: ChipProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: theme.minTouchTarget,
          gap: theme.spacing.xxs,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radii.md,
          borderColor: selected ? theme.colors.primary : theme.colors.border,
          backgroundColor: selected || pressed ? theme.colors.primarySoft : theme.colors.surface,
        },
      ]}
    >
      {selected && (
        <Check size={iconSizes.sm} color={theme.colors.primary} strokeWidth={iconStrokeWidth} />
      )}
      <Text variant="bodyStrong" color={selected ? 'primary' : 'text'} tabular>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
});
