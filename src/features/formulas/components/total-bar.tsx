import { CircleAlert, CircleCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { iconSizes, iconStrokeWidth, Text } from '@/components/ui';
import type { FormulaCheck } from '@/domain/formula';
import { formatPercent } from '@/lib/format';
import { useTheme, type ColorToken } from '@/theme';

const FULL_BP = 10_000;

type TotalBarProps = {
  check: FormulaCheck;
  /** After a refused save, a total that is still too low is an error, not work in progress. */
  submitted: boolean;
};

/** Live total of the formula — SPEC §5.5. */
export function TotalBar({ check: { totalBp, issues }, submitted }: TotalBarProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  if (totalBp === null) return <Text color="danger">{t('errors.volumeInvalid')}</Text>;

  const complete = !issues.some((issue) => issue.type === 'total');
  const over = totalBp > FULL_BP;
  const color: ColorToken = complete ? 'success' : over || submitted ? 'danger' : 'warning';
  const Icon = complete ? CircleCheck : CircleAlert;
  const status = complete
    ? t('formulaForm.complete')
    : t(over ? 'formulaForm.over' : 'formulaForm.remaining', {
        amount: formatPercent(Math.abs(FULL_BP - totalBp)),
      });

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      style={{ gap: theme.spacing.xs }}
      testID="formula-total"
    >
      <View
        style={[
          styles.track,
          { borderRadius: theme.radii.full, backgroundColor: theme.colors.primarySoft },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${Math.min(totalBp, FULL_BP) / 100}%`,
              backgroundColor: theme.colors[color],
            },
          ]}
        />
      </View>
      <View style={[styles.row, { gap: theme.spacing.xs }]}>
        <Icon size={iconSizes.md} color={theme.colors[color]} strokeWidth={iconStrokeWidth} />
        <Text variant="bodyStrong" color={color} style={styles.text} tabular>
          {t('formulaForm.total', { total: formatPercent(totalBp) })} · {status}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, overflow: 'hidden' },
  fill: { height: '100%' },
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flexShrink: 1 },
});
