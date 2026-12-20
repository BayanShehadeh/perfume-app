import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ChoiceChips } from '@/components/form/choice-chips';
import { FormTextField } from '@/components/form/form-text-field';
import { SubmitButton } from '@/components/form/submit-button';
import { useSave } from '@/components/form/use-save';
import { Header, Screen, Text } from '@/components/ui';
import { inventoryRepository } from '@/db/repositories';
import { isWholeUnit } from '@/domain/units';
import type { Material } from '@/db/schema';
import { useCurrentShop } from '@/features/shop/use-shop';
import { useTheme } from '@/theme';

import {
  materialSchema,
  newMaterialForm,
  toMaterialForm,
  type MaterialForm,
  type MaterialValues,
} from './schemas';
import { useMaterial } from './use-inventory';

const kinds = ['oil', 'alcohol', 'fixative', 'other'] as const;
const units = ['ml', 'g', 'drop'] as const;

/** S19 — SPEC §6.3. Creates an item, or edits it when the route has an `id`. */
export function MaterialFormScreen() {
  const { id = '', view } = useLocalSearchParams<{ id?: string; view?: string }>();
  const { shop } = useCurrentShop();
  const material = useMaterial(id);

  if (!shop) return null;
  return (
    <MaterialFormContent
      shopId={shop.id}
      material={material}
      isPackaging={material ? material.kind === 'packaging' : view === 'packaging'}
    />
  );
}

type MaterialFormContentProps = {
  shopId: string;
  material: Material | null;
  isPackaging: boolean;
};

function MaterialFormContent({ shopId, material, isPackaging }: MaterialFormContentProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { failed, save } = useSave();
  const [unitLocked] = useState(
    () => material !== null && inventoryRepository.isUnitLocked(material.id),
  );
  const { control, handleSubmit, setError } = useForm<MaterialForm, unknown, MaterialValues>({
    resolver: zodResolver(materialSchema),
    defaultValues: material ? toMaterialForm(material) : newMaterialForm(isPackaging),
  });
  const unit = useWatch({ control, name: 'unit' });

  const submit = handleSubmit((values) => {
    if (inventoryRepository.isNameTaken(shopId, values.name, material?.id)) {
      setError('name', { message: 'nameTaken' }, { shouldFocus: true });
      return;
    }
    save(() => {
      if (material) {
        inventoryRepository.updateMaterial(material.id, values);
        router.back();
      } else {
        // Open the new item, where its first purchase can be recorded.
        const id = inventoryRepository.createMaterial(shopId, values);
        router.replace({ pathname: '/material/[id]', params: { id } });
      }
    });
  });

  const newTitle = isPackaging ? t('materialForm.newPackaging') : t('materialForm.newMaterial');

  return (
    <Screen>
      <View style={{ gap: theme.spacing.lg }}>
        <Header
          title={material ? t('materialForm.editTitle') : newTitle}
          onBack={router.back}
          backLabel={t('common.back')}
        />

        <FormTextField
          control={control}
          name="name"
          label={t('materialForm.name')}
          placeholder={
            isPackaging
              ? t('materialForm.packagingPlaceholder')
              : t('materialForm.materialPlaceholder')
          }
          autoCapitalize="sentences"
        />

        {!isPackaging && (
          <>
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <ChoiceChips
                  label={t('materialForm.kind')}
                  options={kinds.map((value) => ({ value, label: t(`kinds.${value}`) }))}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />

            {unitLocked ? (
              <View style={{ gap: theme.spacing.xxs }}>
                <Text variant="bodyStrong">{t('materialForm.unit')}</Text>
                <Text>{t(`unitNames.${unit}`)}</Text>
                <Text variant="small" color="textMuted">
                  {t('materialForm.unitLocked')}
                </Text>
              </View>
            ) : (
              <Controller
                control={control}
                name="unit"
                render={({ field }) => (
                  <ChoiceChips
                    label={t('materialForm.unit')}
                    options={units.map((value) => ({ value, label: t(`unitNames.${value}`) }))}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            )}
          </>
        )}

        {unit === 'drop' && (
          <FormTextField
            control={control}
            name="dropsPerMl"
            label={t('materialForm.dropsPerMl')}
            helperText={t('materialForm.dropsHelper')}
            keyboardType="number-pad"
          />
        )}
        {unit === 'g' && (
          <FormTextField
            control={control}
            name="density"
            label={t('materialForm.density')}
            helperText={t('materialForm.densityHelper')}
            keyboardType="decimal-pad"
          />
        )}

        <FormTextField
          control={control}
          name="threshold"
          label={t('materialForm.lowStock', { unit: t(`unitsPlural.${unit}`) })}
          helperText={t('materialForm.lowStockHelper')}
          keyboardType={isWholeUnit(unit) ? 'number-pad' : 'decimal-pad'}
        />
        <FormTextField
          control={control}
          name="cost"
          label={t('materialForm.cost', { unit: t(`units.${unit}`) })}
          helperText={t('materialForm.costHelper')}
          keyboardType="decimal-pad"
        />

        <SubmitButton failed={failed} onPress={submit} />
      </View>
    </Screen>
  );
}
