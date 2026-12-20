import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useAnimatedRef, type AnimatedRef } from 'react-native-reanimated';
import type Animated from 'react-native-reanimated';
import Sortable from 'react-native-sortables';

import { FormTextField } from '@/components/form/form-text-field';
import { ImageField } from '@/components/form/image-field';
import { SubmitButton } from '@/components/form/submit-button';
import { useFieldError } from '@/components/form/use-field-error';
import { useSave } from '@/components/form/use-save';
import { Button, Header, PickerModal, Screen, SegmentedControl, Text } from '@/components/ui';
import type { FormulaWithLines } from '@/db/repositories';
import type { Shop } from '@/db/schema';
import { checkFormula } from '@/domain/formula';
import { useCurrentShop } from '@/features/shop/use-shop';
import { formatPercent } from '@/lib/format';
import { getImageUri } from '@/lib/image-storage';
import { useTheme } from '@/theme';

import { CustomerField } from './components/customer-field';
import { LineEditor } from './components/line-editor';
import { TotalBar } from './components/total-bar';
import { saveFormula } from './save-formula';
import {
  formulaSchema,
  newFormulaForm,
  readRecipe,
  toFormulaForm,
  type FormulaForm,
  type FormulaValues,
} from './schemas';
import { useFormulas, useRecipeMaterials } from './use-formulas';

type FormulaFormParams = {
  /** Edits this formula. */
  id?: string;
  /** Starts from a copy of this formula. */
  copyId?: string;
  /** Starts a customer's version of this house formula. */
  parentId?: string;
  /** Type of a new empty formula. */
  type?: FormulaForm['type'];
};

/** S09 — SPEC §6.3. */
export function FormulaFormScreen() {
  const { id, copyId, parentId, type = 'house' } = useLocalSearchParams<FormulaFormParams>();
  const { t } = useTranslation();
  const { shop } = useCurrentShop();
  const formulas = useFormulas(shop?.id ?? '');
  const find = (formulaId?: string) => formulas.find((formula) => formula.id === formulaId);

  if (!shop) return null;

  const source = find(id ?? copyId ?? parentId);
  const defaults = source
    ? toFormulaForm(source, source.imageUri && getImageUri(source.imageUri))
    : newFormulaForm(type);
  if (copyId) defaults.name = t('formulaForm.copyName', { name: defaults.name });
  if (parentId) defaults.type = 'custom';

  const title = id ? 'editTitle' : parentId ? 'customizeTitle' : 'newTitle';
  return (
    <FormulaFormContent
      shop={shop}
      title={t(`formulaForm.${title}`)}
      existing={find(id) ?? null}
      parentFormulaId={parentId ?? source?.parentFormulaId ?? null}
      defaults={defaults}
    />
  );
}

type FormulaFormContentProps = {
  shop: Shop;
  title: string;
  existing: FormulaWithLines | null;
  parentFormulaId: string | null;
  defaults: FormulaForm;
};

function FormulaFormContent({
  shop,
  title,
  existing,
  parentFormulaId,
  defaults,
}: FormulaFormContentProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const materials = useRecipeMaterials(shop.id);
  const { saving, failed, save } = useSave();
  const { control, handleSubmit, formState } = useForm<FormulaForm, unknown, FormulaValues>({
    resolver: zodResolver(formulaSchema(materials)),
    defaultValues: defaults,
  });
  const type = useWatch({ control, name: 'type' });

  const submit = handleSubmit((values) =>
    save(async () => {
      const id = await saveFormula({ shopId: shop.id, existing, parentFormulaId, values });
      if (existing) router.back();
      else router.replace({ pathname: '/formula/[id]', params: { id } });
    }),
  );

  return (
    <Screen scrollRef={scrollRef}>
      <View style={{ gap: theme.spacing.lg }}>
        <Header title={title} onBack={router.back} backLabel={t('common.back')} />

        <FormTextField
          control={control}
          name="name"
          label={t('formulaForm.name')}
          placeholder={t('formulaForm.namePlaceholder')}
          autoCapitalize="words"
        />
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <SegmentedControl
              accessibilityLabel={t('formulas.type')}
              options={[
                { value: 'house', label: t('formulas.house') },
                { value: 'custom', label: t('formulas.custom') },
              ]}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        {type === 'custom' && (
          <Controller
            control={control}
            name="customerId"
            render={({ field, fieldState }) => (
              <CustomerField
                shopId={shop.id}
                value={field.value}
                onChange={field.onChange}
                error={fieldError(fieldState.error)}
              />
            )}
          />
        )}
        <Controller
          control={control}
          name="image"
          render={({ field }) => (
            <ImageField
              label={t('formulaForm.photo')}
              value={field.value}
              onChange={field.onChange}
              addLabel={t('formulaForm.addPhoto')}
              changeLabel={t('formulaForm.changePhoto')}
              aspect={[4, 3]}
            />
          )}
        />
        <FormTextField
          control={control}
          name="referenceVolume"
          label={t('formulaForm.referenceVolume')}
          helperText={t('formulaForm.referenceHelper')}
          keyboardType="decimal-pad"
        />

        <Lines
          control={control}
          shopId={shop.id}
          scrollRef={scrollRef}
          submitted={formState.isSubmitted}
        />

        <FormTextField
          control={control}
          name="margin"
          label={t('formulaForm.margin')}
          helperText={t('formulaForm.marginHelper', {
            margin: formatPercent(shop.defaultMarginBp),
          })}
          keyboardType="decimal-pad"
        />
        <FormTextField control={control} name="notes" label={t('formulaForm.notes')} multiline />

        {Object.keys(formState.errors).length > 0 && (
          <Text color="danger" accessibilityRole="alert">
            {t('formulaForm.checkFields')}
          </Text>
        )}
        <SubmitButton failed={failed} saving={saving} onPress={submit} />
      </View>
    </Screen>
  );
}

type LinesProps = {
  control: ReturnType<typeof useForm<FormulaForm, unknown, FormulaValues>>['control'];
  shopId: string;
  scrollRef: AnimatedRef<Animated.ScrollView>;
  submitted: boolean;
};

/** The materials, their order and the live total. */
function Lines({ control, shopId, scrollRef, submitted }: LinesProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const materials = useRecipeMaterials(shopId);
  const { fields, append, remove, move } = useFieldArray({ control, name: 'lines' });
  const lines = useWatch({ control, name: 'lines' });
  const referenceVolume = useWatch({ control, name: 'referenceVolume' });
  const [picking, setPicking] = useState(false);

  const check = checkFormula(readRecipe({ referenceVolume, lines }, materials));
  const used = new Set(lines.map((line) => line.materialId));
  const available = [...materials.values()].filter(
    (material) => !material.archivedAt && !used.has(material.id),
  );

  const add = (materialId: string) => {
    // Grams and drops are usually measured, the rest is usually a share of the bottle.
    const mode = materials.get(materialId)?.unit === 'ml' ? 'percent' : 'amount';
    append({ materialId, mode, value: '' }, { shouldFocus: false });
    setPicking(false);
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text variant="h2">{t('formulaForm.materials')}</Text>

      <Sortable.Grid
        data={fields}
        keyExtractor={(field) => field.id}
        columns={1}
        rowGap={theme.spacing.sm}
        customHandle
        hapticsEnabled
        scrollableRef={scrollRef}
        onDragEnd={({ fromIndex, toIndex }) => {
          if (fromIndex !== toIndex) move(fromIndex, toIndex);
        }}
        renderItem={({ item, index }) => {
          const material = materials.get(item.materialId);
          return material ? (
            <LineEditor
              control={control}
              index={index}
              material={material}
              mode={lines[index]?.mode ?? item.mode}
              onRemove={() => remove(index)}
              onMove={(step) => {
                const target = index + step;
                if (target >= 0 && target < fields.length) move(index, target);
              }}
            />
          ) : (
            <View />
          );
        }}
      />

      <Button
        title={t('formulaForm.addMaterial')}
        icon={Plus}
        variant="secondary"
        onPress={() => setPicking(true)}
      />
      <TotalBar check={check} submitted={submitted} />

      {picking && (
        <PickerModal
          title={t('formulaForm.addMaterial')}
          searchLabel={t('formulaForm.searchMaterials')}
          closeLabel={t('common.close')}
          emptyMessage={t('formulaForm.noMaterials')}
          options={available.map(({ id, name, kind }) => ({
            id,
            label: name,
            details: t(`kinds.${kind}`),
          }))}
          onSelect={add}
          onClose={() => setPicking(false)}
        />
      )}
    </View>
  );
}
