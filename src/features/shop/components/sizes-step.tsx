import { useState } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useFieldError } from '@/components/form/use-field-error';
import { Button, Chip, Text, TextField } from '@/components/ui';
import { formatMl } from '@/lib/format';
import { useTheme } from '@/theme';

import { parseBottleSize, type ShopSetupForm } from '../schemas';

const commonSizes = [10_000, 12_000, 20_000, 30_000, 50_000, 100_000];

const mergeSizes = (current: number[], added: number[]) =>
  [...new Set([...current, ...added])].sort((a, b) => a - b);

export function SizesStep() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { control } = useFormContext<ShopSetupForm>();
  const { field, fieldState } = useController({ control, name: 'bottleVolumesMilli' });
  const fieldError = useFieldError();
  // Includes sizes added by hand, so unselecting one does not make it disappear.
  const [sizes, setSizes] = useState(() => mergeSizes(commonSizes, field.value));
  const [customSize, setCustomSize] = useState('');
  const [customInvalid, setCustomInvalid] = useState(false);

  const toggle = (size: number) =>
    field.onChange(
      field.value.includes(size)
        ? field.value.filter((selected) => selected !== size)
        : mergeSizes(field.value, [size]),
    );

  const addCustomSize = () => {
    const size = parseBottleSize(customSize);
    setCustomInvalid(size === null);
    if (size === null) return;
    setSizes(mergeSizes(sizes, [size]));
    field.onChange(mergeSizes(field.value, [size]));
    setCustomSize('');
  };

  const error = fieldError(fieldState.error);

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <View style={[styles.chips, { gap: theme.spacing.xs }]}>
        {sizes.map((size) => (
          <Chip
            key={size}
            label={formatMl(size)}
            selected={field.value.includes(size)}
            onPress={() => toggle(size)}
          />
        ))}
      </View>
      {error && (
        <Text variant="small" color="danger" accessibilityRole="alert">
          {error}
        </Text>
      )}

      <View style={{ gap: theme.spacing.sm }}>
        <TextField
          label={t('shopSetup.sizes.custom')}
          placeholder={t('shopSetup.sizes.customPlaceholder')}
          value={customSize}
          onChangeText={(text) => {
            setCustomSize(text);
            setCustomInvalid(false);
          }}
          error={customInvalid ? t('errors.sizeInvalid') : undefined}
          keyboardType="decimal-pad"
          onSubmitEditing={addCustomSize}
        />
        <Button title={t('shopSetup.sizes.add')} variant="secondary" onPress={addCustomSize} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
