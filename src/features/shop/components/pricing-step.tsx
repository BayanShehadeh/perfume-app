import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ChoiceChips } from '@/components/form/choice-chips';
import { FormTextField } from '@/components/form/form-text-field';
import { SegmentedControl, Text } from '@/components/ui';
import { formatCents } from '@/lib/format';
import { useTheme } from '@/theme';

import { roundingSteps, type ShopSetupForm } from '../schemas';

export function PricingStep() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { control } = useFormContext<ShopSetupForm>();

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <FormTextField
        control={control}
        name="margin"
        label={t('shopSetup.pricing.margin')}
        helperText={t('shopSetup.pricing.marginHelper')}
        keyboardType="decimal-pad"
      />

      <Controller
        control={control}
        name="roundingStepCents"
        render={({ field }) => (
          <ChoiceChips
            label={t('shopSetup.pricing.roundTo')}
            options={roundingSteps.map((value) => ({ value, label: formatCents(value) }))}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        control={control}
        name="roundingMode"
        render={({ field }) => (
          <View style={{ gap: theme.spacing.xs }}>
            <Text variant="bodyStrong">{t('shopSetup.pricing.direction')}</Text>
            <SegmentedControl
              accessibilityLabel={t('shopSetup.pricing.direction')}
              options={[
                { value: 'up', label: t('shopSetup.pricing.up') },
                { value: 'nearest', label: t('shopSetup.pricing.nearest') },
              ]}
              value={field.value}
              onChange={field.onChange}
            />
          </View>
        )}
      />
    </View>
  );
}
