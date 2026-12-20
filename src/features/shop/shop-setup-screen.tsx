import { zodResolver } from '@hookform/resolvers/zod';
import { router, Stack } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { BackHandler, StyleSheet, View } from 'react-native';

import { Button, IconButton, Screen, ScreenTitle, Text } from '@/components/ui';
import { useTheme } from '@/theme';

import { PricingStep } from './components/pricing-step';
import { ProfileStep } from './components/profile-step';
import { SizesStep } from './components/sizes-step';
import {
  shopSetupDefaults,
  shopSetupSchema,
  type ShopSetupForm,
  type ShopSetupValues,
} from './schemas';
import { setUpShop } from './set-up-shop';

const steps = [
  { key: 'profile', Component: ProfileStep, fields: ['name', 'logo'] },
  {
    key: 'pricing',
    Component: PricingStep,
    fields: ['margin', 'roundingStepCents', 'roundingMode'],
  },
  { key: 'sizes', Component: SizesStep, fields: ['bottleVolumesMilli'] },
] as const;

/** S05 — three-step wizard, SPEC §6.2. */
export function ShopSetupScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const [stepIndex, setStepIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const form = useForm<ShopSetupForm, unknown, ShopSetupValues>({
    resolver: zodResolver(shopSetupSchema),
    defaultValues: shopSetupDefaults,
  });

  const { key, Component, fields } = steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  // The Android back button goes to the previous step before leaving the wizard.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (saving) return true;
      if (isFirst) return false;
      setStepIndex((index) => index - 1);
      return true;
    });
    return () => subscription.remove();
  }, [isFirst, saving]);

  const goBack = () => {
    if (isFirst) router.back();
    else setStepIndex(stepIndex - 1);
  };

  const save = async (values: ShopSetupValues) => {
    setSaving(true);
    setSaveFailed(false);
    try {
      // The root layout opens Home as soon as the shop exists.
      await setUpShop(values);
    } catch (error) {
      console.error('Failed to set up the shop', error);
      setSaveFailed(true);
      setSaving(false);
    }
  };

  const goNext = async () => {
    if (isLast) {
      await form.handleSubmit(save)();
    } else if (await form.trigger(fields)) {
      setStepIndex(stepIndex + 1);
    }
  };

  return (
    <Screen>
      {/* Swiping back on iOS would skip the previous steps. */}
      <Stack.Screen options={{ gestureEnabled: isFirst && !saving }} />

      <View style={{ gap: theme.spacing.lg }}>
        <View style={{ gap: theme.spacing.sm }}>
          <IconButton
            icon={ArrowLeft}
            accessibilityLabel={t('common.back')}
            onPress={goBack}
            disabled={saving}
          />
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t('shopSetup.progress', {
              current: stepIndex + 1,
              total: steps.length,
            })}
            style={[styles.progress, { gap: theme.spacing.xs }]}
          >
            {steps.map((step, index) => (
              <View
                key={step.key}
                style={[
                  styles.progressBar,
                  {
                    borderRadius: theme.radii.full,
                    backgroundColor:
                      index <= stepIndex ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              />
            ))}
          </View>
          <ScreenTitle title={t(`shopSetup.${key}.title`)} />
          <Text color="textMuted">{t(`shopSetup.${key}.subtitle`)}</Text>
        </View>

        <FormProvider {...form}>
          <Component />
        </FormProvider>

        {saveFailed && (
          <Text color="danger" accessibilityRole="alert">
            {t('shopSetup.saveFailed')}
          </Text>
        )}

        <Button
          title={isLast ? t('shopSetup.finish') : t('common.next')}
          fullWidth
          loading={saving}
          onPress={goNext}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row' },
  progressBar: { flex: 1, height: 4 },
});
