import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { useTheme } from '@/theme';

export type ImageFieldProps = {
  label: string;
  /** Absolute address of the chosen image. */
  value: string | null;
  onChange: (uri: string | null) => void;
  addLabel: string;
  changeLabel: string;
  /** Width and height of the crop. iOS always crops to a square. Defaults to a square. */
  aspect?: [number, number];
};

/** Optional image chosen from the photo library. */
export function ImageField({
  label,
  value,
  onChange,
  addLabel,
  changeLabel,
  aspect = [1, 1],
}: ImageFieldProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);

  const pick = async () => {
    setFailed(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect,
        quality: 0.8,
      });
      if (!result.canceled) onChange(result.assets[0].uri);
    } catch (error) {
      console.error('Failed to pick an image', error);
      setFailed(true);
    }
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text variant="bodyStrong">{label}</Text>
      {value && (
        <Image
          source={{ uri: value }}
          accessibilityLabel={label}
          style={[
            styles.image,
            {
              aspectRatio: aspect[0] / aspect[1],
              borderRadius: theme.radii.lg,
              borderColor: theme.colors.border,
            },
          ]}
        />
      )}
      <View style={[styles.actions, { gap: theme.spacing.sm }]}>
        <Button title={value ? changeLabel : addLabel} variant="secondary" onPress={pick} />
        {value && (
          <Button title={t('common.remove')} variant="ghost" onPress={() => onChange(null)} />
        )}
      </View>
      {failed && (
        <Text variant="small" color="danger" accessibilityRole="alert">
          {t('common.imageFailed')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { height: 96, borderWidth: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
});
