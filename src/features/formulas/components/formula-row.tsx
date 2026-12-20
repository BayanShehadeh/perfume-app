import { StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import type { FormulaWithLines } from '@/db/repositories';
import { formulaShares } from '@/domain/formula';
import { useTheme } from '@/theme';

import { toRecipe, type RecipeMaterials } from '../use-formulas';
import { FormulaImage } from './formula-image';

/** The largest materials. Alcohol is in almost every formula, so it says nothing about this one. */
function topMaterials(formula: FormulaWithLines, materials: RecipeMaterials) {
  return formulaShares(toRecipe(formula, materials))
    .filter(({ material }) => material.kind !== 'alcohol')
    .sort((a, b) => b.shareBp - a.shareBp)
    .slice(0, 3)
    .map(({ material }) => material.name);
}

type FormulaRowProps = {
  formula: FormulaWithLines;
  materials: RecipeMaterials;
  onPress: () => void;
};

export function FormulaRow({ formula, materials, onPress }: FormulaRowProps) {
  const theme = useTheme();

  return (
    <Card onPress={onPress}>
      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <FormulaImage imageUri={formula.imageUri} size={56} />
        <View style={styles.main}>
          <Text variant="h3">{formula.name}</Text>
          {formula.customerName && (
            <Text variant="bodyStrong" color="primary">
              {formula.customerName}
            </Text>
          )}
          <Text variant="small" color="textMuted">
            {topMaterials(formula, materials).join(' · ')}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1 },
});
