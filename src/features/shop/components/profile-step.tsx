import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { FormTextField } from '@/components/form/form-text-field';
import { ImageField } from '@/components/form/image-field';
import { useTheme } from '@/theme';

import type { ShopSetupForm } from '../schemas';

export function ProfileStep() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { control } = useFormContext<ShopSetupForm>();

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <FormTextField
        control={control}
        name="name"
        label={t('shopSetup.profile.name')}
        placeholder={t('shopSetup.profile.namePlaceholder')}
        helperText={t('shopSetup.profile.nameHelper')}
        autoCapitalize="words"
      />

      <Controller
        control={control}
        name="logo"
        render={({ field }) => (
          <ImageField
            label={t('shopSetup.profile.logo')}
            value={field.value}
            onChange={field.onChange}
            addLabel={t('shopSetup.profile.addLogo')}
            changeLabel={t('shopSetup.profile.changeLogo')}
          />
        )}
      />
    </View>
  );
}
