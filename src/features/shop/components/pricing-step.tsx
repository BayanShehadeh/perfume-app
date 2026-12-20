import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Chip, SegmentedControl, Text, TextField } from '@/components/ui';
import { formatCents } from '@/lib/format';
import { useTheme } from '@/theme';

import { roundingSteps, type ShopSetupForm } from '../schemas';
import { useFieldError } from '../use-field-error';

export function PricingStep() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { control } = useFormContext<ShopSetupForm>();
  const fieldError = useFieldError();

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <Controller
        control={control}
        name="margin"
        render={({ field, fieldState }) => (
          <TextField
            ref={field.ref}
            label={t('shopSetup.pricing.margin')}
            helperText={t('shopSetup.pricing.marginHelper')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldError(fieldState.error)}
            keyboardType="decimal-pad"
          />
        )}
      />

      <Controller
        control={control}
        name="roundingStepCents"
        render={({ field }) => (
          <View style={{ gap: theme.spacing.xs }}>
            <Text variant="bodyStrong">{t('shopSetup.pricing.roundTo')}</Text>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={t('shopSetup.pricing.roundTo')}
              style={[styles.chips, { gap: theme.spacing.xs }]}
            >
              {roundingSteps.map((step) => (
                <Chip
                  key={step}
                  role="radio"
                  label={formatCents(step)}
                  selected={field.value === step}
                  onPress={() => field.onChange(step)}
                />
              ))}
            </View>
          </View>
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

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
