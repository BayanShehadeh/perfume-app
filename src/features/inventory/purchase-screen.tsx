import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DateField } from '@/components/form/date-field';
import { FormTextField } from '@/components/form/form-text-field';
import { SubmitButton } from '@/components/form/submit-button';
import { useSave } from '@/components/form/use-save';
import { Header, Screen, Text } from '@/components/ui';
import { inventoryRepository, type MaterialWithStock } from '@/db/repositories';
import { isWholeUnit } from '@/domain/units';
import { useTheme } from '@/theme';

import { purchaseSchema, type PurchaseForm, type PurchaseValues } from './schemas';
import { useMaterial } from './use-inventory';

/** S20 — SPEC §6.3. */
export function PurchaseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const material = useMaterial(id);
  return material && <PurchaseContent material={material} />;
}

function PurchaseContent({ material }: { material: MaterialWithStock }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { failed, save } = useSave();
  const [today] = useState(() => new Date());
  const { control, handleSubmit } = useForm<PurchaseForm, unknown, PurchaseValues>({
    resolver: zodResolver(purchaseSchema(material.unit)),
    defaultValues: { quantity: '', totalCost: '', occurredAt: today, supplier: '', note: '' },
  });

  const submit = handleSubmit(({ quantity, totalCost, ...details }) =>
    save(() => {
      inventoryRepository.recordPurchase({
        materialId: material.id,
        quantityMilli: quantity,
        totalCostMicros: totalCost,
        ...details,
      });
      router.back();
    }),
  );

  return (
    <Screen>
      <View style={{ gap: theme.spacing.lg }}>
        <View>
          <Header title={t('purchase.title')} onBack={router.back} backLabel={t('common.back')} />
          <Text color="textMuted">{material.name}</Text>
        </View>

        <FormTextField
          control={control}
          name="quantity"
          label={t('purchase.quantity', { unit: t(`unitsPlural.${material.unit}`) })}
          keyboardType={isWholeUnit(material.unit) ? 'number-pad' : 'decimal-pad'}
        />
        <FormTextField
          control={control}
          name="totalCost"
          label={t('purchase.totalCost')}
          helperText={t('purchase.totalCostHelper')}
          keyboardType="decimal-pad"
        />
        <Controller
          control={control}
          name="occurredAt"
          render={({ field }) => (
            <DateField
              label={t('purchase.date')}
              value={field.value}
              onChange={field.onChange}
              maximumDate={today}
            />
          )}
        />
        <FormTextField control={control} name="supplier" label={t('purchase.supplier')} />
        <FormTextField control={control} name="note" label={t('purchase.note')} />

        <SubmitButton failed={failed} onPress={submit} />
      </View>
    </Screen>
  );
}
