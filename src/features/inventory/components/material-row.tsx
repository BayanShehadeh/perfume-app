import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import type { MaterialWithStock } from '@/db/repositories';
import { formatMicros } from '@/lib/format';
import { useFormatQuantity } from '@/lib/use-format-quantity';
import { useTheme } from '@/theme';

import { StockIndicator } from './stock-indicator';

type MaterialRowProps = { material: MaterialWithStock; onPress: () => void };

export function MaterialRow({ material, onPress }: MaterialRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const formatQuantity = useFormatQuantity();

  const cost =
    material.unitCostMicros === null
      ? t('inventory.costUnknown')
      : t('inventory.costPer', {
          cost: formatMicros(material.unitCostMicros),
          unit: t(`units.${material.unit}`),
        });
  const details = material.kind === 'packaging' ? cost : `${t(`kinds.${material.kind}`)} · ${cost}`;

  return (
    <Card onPress={onPress}>
      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <View style={styles.main}>
          <Text variant="h3">{material.name}</Text>
          <Text variant="small" color="textMuted" tabular>
            {details}
          </Text>
        </View>
        <View style={[styles.stock, { gap: theme.spacing.xxs }]}>
          <Text variant="bodyStrong" align="end" tabular>
            {formatQuantity(material.onHandMilli, material.unit)}
          </Text>
          <StockIndicator {...material} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1 },
  stock: { alignItems: 'flex-end', flexShrink: 0, maxWidth: '50%' },
});
