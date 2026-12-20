import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Screen, ScreenTitle, tabScreenEdges, Text } from '@/components/ui';
import { useBottleSizes, useCurrentShop } from '@/features/shop/use-shop';
import { formatCents, formatMl, formatPercent } from '@/lib/format';
import { getImageUri } from '@/lib/image-storage';
import { useTheme } from '@/theme';

/** Temporary home showing what setup saved. The real dashboard (S06) comes in M6. */
export function HomeScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { shop } = useCurrentShop();
  const sizes = useBottleSizes(shop?.id ?? '');

  if (!shop) return null;

  const rounding = `${formatCents(shop.roundingStepCents)} · ${t(`shopSetup.pricing.${shop.roundingMode}`)}`;

  return (
    <Screen edges={tabScreenEdges}>
      <View style={{ gap: theme.spacing.lg }}>
        {shop.logoUri && (
          <Image
            source={{ uri: getImageUri(shop.logoUri) }}
            accessibilityLabel={t('shopSetup.profile.logo')}
            style={[styles.logo, { borderRadius: theme.radii.lg }]}
          />
        )}
        <ScreenTitle title={shop.name} />

        <Card>
          <View style={{ gap: theme.spacing.md }}>
            <Row label={t('home.margin')} value={formatPercent(shop.defaultMarginBp)} />
            <Row label={t('home.rounding')} value={rounding} />
            <Row
              label={t('home.sizes')}
              value={sizes.map((size) => formatMl(size.volumeMlMilli)).join(' · ')}
            />
          </View>
        </Card>

        {__DEV__ && (
          <Button
            title={t('designSystem.title')}
            variant="ghost"
            onPress={() => router.push('/design-system')}
          />
        )}
      </View>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text variant="small" color="textMuted">
        {label}
      </Text>
      <Text variant="bodyStrong" tabular>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: 96, height: 96 },
});
