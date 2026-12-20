import { CircleExclamationPoint } from 'lucide-react-native';
import { useState, type ComponentRef, type Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

import { iconSizes, iconStrokeWidth } from './icon';
import { Text } from './text';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  /** For compact rows where the label is already visible; screen readers still get it. */
  hideLabel?: boolean;
  /** Error message; turns the field red and replaces the helper text. */
  error?: string;
  helperText?: string;
  containerStyle?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function TextField({
  label,
  hideLabel = false,
  error,
  helperText,
  containerStyle,
  editable = true,
  onFocus,
  onBlur,
  ref,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.primary
      : theme.colors.border;

  return (
    <View style={[{ gap: theme.spacing.xs }, containerStyle]}>
      {!hideLabel && <Text variant="bodyStrong">{label}</Text>}

      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={error ?? helperText}
        accessibilityState={{ disabled: !editable }}
        editable={editable}
        placeholderTextColor={theme.colors.textMuted}
        selectionColor={theme.colors.primary}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          theme.typography.body,
          styles.input,
          {
            minHeight: theme.minTouchTarget,
            paddingHorizontal: theme.spacing.md,
            borderRadius: theme.radii.sm,
            borderColor,
            color: theme.colors.text,
            backgroundColor: editable ? theme.colors.surface : theme.colors.disabled,
          },
        ]}
        {...rest}
      />

      {error ? (
        <View style={[styles.messageRow, { gap: theme.spacing.xxs }]}>
          <CircleExclamationPoint
            size={iconSizes.sm}
            color={theme.colors.danger}
            strokeWidth={iconStrokeWidth}
          />
          <Text variant="small" color="danger" style={styles.message}>
            {error}
          </Text>
        </View>
      ) : helperText ? (
        <Text variant="small" color="textMuted">
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1.5,
    // Keep text vertically centred on Android single-line inputs.
    textAlignVertical: 'center',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  message: { flexShrink: 1 },
});
