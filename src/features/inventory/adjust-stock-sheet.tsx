import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { FormTextField } from '@/components/form/form-text-field';
import { SubmitButton } from '@/components/form/submit-button';
import { useSave } from '@/components/form/use-save';
import { ScreenTitle, SegmentedControl, Text } from '@/components/ui';
import { inventoryRepository, type MaterialWithStock } from '@/db/repositories';
import { isWholeUnit } from '@/domain/units';
import { useFormatQuantity } from '@/lib/use-format-quantity';
import { useTheme } from '@/theme';

import { adjustmentSchema, type AdjustmentForm, type AdjustmentValues } from './schemas';
import { useMaterial } from './use-inventory';

/** Stock adjustment bottom sheet — SPEC §6.4. */
export function AdjustStockSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const material = useMaterial(id);
  return material && <AdjustStockContent material={material} />;
}

function AdjustStockContent({ material }: { material: MaterialWithStock }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const formatQuantity = useFormatQuantity();
  const { failed, save } = useSave();
  const { unit, onHandMilli } = material;
  const { control, handleSubmit, clearErrors } = useForm<AdjustmentForm, unknown, AdjustmentValues>(
    {
      resolver: zodResolver(adjustmentSchema(unit, onHandMilli)),
      defaultValues: { mode: 'count', amount: '', note: '' },
    },
  );
  const mode = useWatch({ control, name: 'mode' });
  const unitLabel = t(`unitsPlural.${unit}`);

  const submit = handleSubmit((values) =>
    save(() => {
      inventoryRepository.adjustStock({ materialId: material.id, ...values });
      router.back();
    }),
  );

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={{
        gap: theme.spacing.lg,
        padding: theme.spacing.lg,
        paddingBottom: theme.spacing.xxl,
      }}
    >
      <View style={{ gap: theme.spacing.xs }}>
        <ScreenTitle title={t('adjust.title')} />
        <Text color="textMuted" tabular>
          {t('adjust.current', { quantity: formatQuantity(onHandMilli, unit) })}
        </Text>
      </View>

      <Controller
        control={control}
        name="mode"
        render={({ field }) => (
          <SegmentedControl
            accessibilityLabel={t('adjust.mode')}
            options={[
              { value: 'count', label: t('adjust.count') },
              { value: 'waste', label: t('adjust.waste') },
            ]}
            value={field.value}
            onChange={(next) => {
              field.onChange(next);
              clearErrors('amount');
            }}
          />
        )}
      />
      <FormTextField
        control={control}
        name="amount"
        label={t(mode === 'count' ? 'adjust.counted' : 'adjust.wasted', { unit: unitLabel })}
        keyboardType={isWholeUnit(unit) ? 'number-pad' : 'decimal-pad'}
      />
      <FormTextField control={control} name="note" label={t('adjust.note')} />

      <SubmitButton failed={failed} onPress={submit} />
    </ScrollView>
  );
}
