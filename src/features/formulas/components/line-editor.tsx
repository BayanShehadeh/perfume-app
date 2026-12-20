import { GripVertical, Trash2 } from 'lucide-react-native';
import { Controller, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { useFieldError } from '@/components/form/use-field-error';
import {
  Card,
  IconButton,
  iconSizes,
  iconStrokeWidth,
  SegmentedControl,
  Text,
  TextField,
} from '@/components/ui';
import { isWholeUnit } from '@/domain/units';
import { useTheme } from '@/theme';

import type { FormulaForm, FormulaValues } from '../schemas';
import type { RecipeMaterial } from '../use-formulas';

type LineEditorProps = {
  control: Control<FormulaForm, unknown, FormulaValues>;
  index: number;
  material: RecipeMaterial;
  mode: FormulaForm['lines'][number]['mode'];
  onRemove: () => void;
  /** Moves the line one place up (-1) or down (1). */
  onMove: (step: -1 | 1) => void;
};

export function LineEditor({ control, index, material, mode, onRemove, onMove }: LineEditorProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const { name, unit } = material;

  return (
    <Card padding="xs">
      <View style={styles.row}>
        <Sortable.Handle>
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={t('formulaForm.reorder', { name })}
            // Dragging is impossible with a screen reader; these actions replace it.
            accessibilityActions={[
              { name: 'decrement', label: t('formulaForm.moveUp') },
              { name: 'increment', label: t('formulaForm.moveDown') },
            ]}
            onAccessibilityAction={({ nativeEvent }) =>
              onMove(nativeEvent.actionName === 'decrement' ? -1 : 1)
            }
            style={[styles.handle, { width: theme.minTouchTarget, height: theme.minTouchTarget }]}
          >
            <GripVertical
              size={iconSizes.lg}
              color={theme.colors.textMuted}
              strokeWidth={iconStrokeWidth}
            />
          </View>
        </Sortable.Handle>
        <Text variant="bodyStrong" style={styles.fill}>
          {name}
        </Text>
        <IconButton
          icon={Trash2}
          accessibilityLabel={t('formulaForm.removeMaterial', { name })}
          onPress={onRemove}
        />
      </View>

      <View
        style={[
          styles.fields,
          {
            gap: theme.spacing.sm,
            paddingHorizontal: theme.spacing.xs,
            paddingBottom: theme.spacing.xs,
          },
        ]}
      >
        <Controller
          control={control}
          name={`lines.${index}.value`}
          render={({ field, fieldState }) => (
            <TextField
              ref={field.ref}
              label={t('formulaForm.value', { name })}
              hideLabel
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldError(fieldState.error)}
              keyboardType={mode === 'amount' && isWholeUnit(unit) ? 'number-pad' : 'decimal-pad'}
              containerStyle={styles.fill}
            />
          )}
        />
        <View style={styles.mode}>
          <Controller
            control={control}
            name={`lines.${index}.mode`}
            render={({ field }) => (
              <SegmentedControl
                accessibilityLabel={t('formulaForm.mode', { name })}
                options={[
                  { value: 'percent', label: t('formulaForm.percent') },
                  { value: 'amount', label: t(`unitsPlural.${unit}`) },
                ]}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  fields: { flexDirection: 'row', alignItems: 'flex-start' },
  fill: { flex: 1 },
  handle: { alignItems: 'center', justifyContent: 'center' },
  mode: { width: '45%' },
});
