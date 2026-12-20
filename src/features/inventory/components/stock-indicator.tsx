import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { iconSizes, iconStrokeWidth, Text, type IconComponent } from '@/components/ui';
import { stockStatus, type StockStatus } from '@/domain/stock';
import { useTheme, type ColorToken } from '@/theme';

const looks: Record<StockStatus, { icon: IconComponent; color: ColorToken }> = {
  ok: { icon: CircleCheck, color: 'success' },
  low: { icon: TriangleAlert, color: 'warning' },
  negative: { icon: CircleAlert, color: 'danger' },
};

type StockIndicatorProps = { onHandMilli: number; lowStockThresholdMilli: number };

/** Stock state as an icon and text, never as a color alone — SPEC §7.2. */
export function StockIndicator({ onHandMilli, lowStockThresholdMilli }: StockIndicatorProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const status = stockStatus(onHandMilli, lowStockThresholdMilli);
  const { icon: Icon, color } = looks[status];

  return (
    <View style={[styles.root, { gap: theme.spacing.xxs }]}>
      <Icon size={iconSizes.sm} color={theme.colors[color]} strokeWidth={iconStrokeWidth} />
      <Text variant="caption" color={color}>
        {t(`inventory.status.${status}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center' },
});
