import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Text, TextField } from '@/components/ui';
import { useTheme } from '@/theme';

import type { ShopSetupForm } from '../schemas';
import { useFieldError } from '../use-field-error';

export function ProfileStep() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { control } = useFormContext<ShopSetupForm>();
  const fieldError = useFieldError();
  const [pickFailed, setPickFailed] = useState(false);

  const pickLogo = async (onPicked: (uri: string) => void) => {
    setPickFailed(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) onPicked(result.assets[0].uri);
    } catch (error) {
      console.error('Failed to pick a logo', error);
      setPickFailed(true);
    }
  };

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            ref={field.ref}
            label={t('shopSetup.profile.name')}
            placeholder={t('shopSetup.profile.namePlaceholder')}
            helperText={t('shopSetup.profile.nameHelper')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldError(fieldState.error)}
            autoCapitalize="words"
          />
        )}
      />

      <Controller
        control={control}
        name="logo"
        render={({ field }) => (
          <View style={{ gap: theme.spacing.sm }}>
            <Text variant="bodyStrong">{t('shopSetup.profile.logo')}</Text>
            {field.value && (
              <Image
                source={{ uri: field.value }}
                accessibilityLabel={t('shopSetup.profile.logo')}
                style={[
                  styles.logo,
                  { borderRadius: theme.radii.lg, borderColor: theme.colors.border },
                ]}
              />
            )}
            <View style={[styles.actions, { gap: theme.spacing.sm }]}>
              <Button
                title={
                  field.value ? t('shopSetup.profile.changeLogo') : t('shopSetup.profile.addLogo')
                }
                variant="secondary"
                onPress={() => pickLogo(field.onChange)}
              />
              {field.value && (
                <Button
                  title={t('common.remove')}
                  variant="ghost"
                  onPress={() => field.onChange(null)}
                />
              )}
            </View>
            {pickFailed && (
              <Text variant="small" color="danger" accessibilityRole="alert">
                {t('shopSetup.profile.logoFailed')}
              </Text>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: 96, height: 96, borderWidth: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
});
