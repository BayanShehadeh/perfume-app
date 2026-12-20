import { Search } from 'lucide-react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/theme';

import { iconSizes, iconStrokeWidth } from './icon';

export type SearchFieldProps = {
  /** Shown as the placeholder and read by screen readers. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
};

export function SearchField({ label, value, onChangeText }: SearchFieldProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.root,
        {
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radii.sm,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
        },
      ]}
    >
      <Search size={iconSizes.md} color={theme.colors.textMuted} strokeWidth={iconStrokeWidth} />
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={theme.colors.textMuted}
        selectionColor={theme.colors.primary}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        style={[
          theme.typography.body,
          styles.input,
          { minHeight: theme.minTouchTarget, color: theme.colors.text },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  input: { flex: 1, textAlignVertical: 'center' },
});
