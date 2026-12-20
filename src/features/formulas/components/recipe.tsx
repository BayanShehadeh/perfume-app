import { TriangleAlert } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AnimatedNumber, Card, iconSizes, iconStrokeWidth, Text } from '@/components/ui';
import { lineCost } from '@/domain/pricing';
import { formatCents, formatMicrosToCents, formatMl } from '@/lib/format';
import { useFormatQuantity } from '@/lib/use-format-quantity';
import { useTheme } from '@/theme';

import type { BottleQuote } from '../use-bottle-quote';

type RecipeProps = { quote: BottleQuote; volumeMilli: number };

/** What goes in the bottle, then what it costs and sells for. */
export function Recipe({ quote, volumeMilli }: RecipeProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const formatQuantity = useFormatQuantity();
  const { lines, bottle, totalCostMicros, priceCents, profitMicros } = quote;

  const money = (micros: number | null) =>
    micros === null ? t('formula.unknownCost') : formatMicrosToCents(micros);
  const withoutCost = [...lines.map((line) => line.material), bottle].flatMap((material) =>
    material && material.unitCostMicros === null ? [material.name] : [],
  );

  return (
    <Card>
      <View style={{ gap: theme.spacing.md }}>
        <Text variant="h2">{t('formula.recipe', { volume: formatMl(volumeMilli) })}</Text>

        {lines.map(({ material, quantityMilli, roundsToZero }) => (
          <Row
            key={material.id}
            label={material.name}
            details={money(lineCost(quantityMilli, material.unitCostMicros))}
            value={formatQuantity(quantityMilli, material.unit)}
            warning={roundsToZero ? t('formula.tooSmall') : undefined}
            large
          />
        ))}
        {bottle && (
          <Row
            label={bottle.name}
            details={money(bottle.unitCostMicros)}
            value={formatQuantity(1000, 'piece')}
          />
        )}

        <View
          style={{
            gap: theme.spacing.sm,
            paddingTop: theme.spacing.md,
            borderTopWidth: 1,
            borderTopColor: theme.colors.accent,
          }}
        >
          <Row
            label={t('formula.cost')}
            value={
              totalCostMicros === null ? (
                t('formula.unknown')
              ) : (
                <AnimatedNumber value={totalCostMicros} format={formatMicrosToCents} />
              )
            }
          />
          {priceCents !== null && profitMicros !== null && (
            <>
              <Row
                label={t('formula.profit')}
                value={<AnimatedNumber value={profitMicros} format={formatMicrosToCents} />}
              />
              <Row
                label={t('formula.price')}
                value={<AnimatedNumber value={priceCents} format={formatCents} />}
                large
              />
            </>
          )}
          {withoutCost.length > 0 && (
            <Warning text={t('formula.missingCost', { names: withoutCost.join(', ') })} />
          )}
          {!bottle && (
            <Text variant="small" color="textMuted">
              {t('formula.noBottle')}
            </Text>
          )}
        </View>
      </View>
    </Card>
  );
}

type RowProps = {
  label: string;
  value: ReactNode;
  details?: string;
  warning?: string;
  large?: boolean;
};

function Row({ label, value, details, warning, large = false }: RowProps) {
  const theme = useTheme();

  return (
    <View accessible style={[styles.row, { gap: theme.spacing.sm }]}>
      <View style={styles.main}>
        <Text variant="bodyStrong">{label}</Text>
        {details && (
          <Text variant="small" color="textMuted" tabular>
            {details}
          </Text>
        )}
        {warning && <Warning text={warning} />}
      </View>
      <Text variant={large ? 'pour' : 'bodyStrong'} align="end" style={styles.value} tabular>
        {value}
      </Text>
    </View>
  );
}

function Warning({ text }: { text: string }) {
  const theme = useTheme();

  return (
    <View style={[styles.warning, { gap: theme.spacing.xxs }]}>
      <TriangleAlert
        size={iconSizes.sm}
        color={theme.colors.warning}
        strokeWidth={iconStrokeWidth}
      />
      <Text variant="small" color="warning" style={styles.main}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1 },
  value: { flexShrink: 0, maxWidth: '60%' },
  warning: { flexDirection: 'row', alignItems: 'center' },
});
