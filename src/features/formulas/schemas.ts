import { z } from 'zod';

import { between, optionalText, parsed } from '@/components/form/schema-helpers';
import type { ErrorKey } from '@/components/form/use-field-error';
import type { FormulaWithLines } from '@/db/repositories';
import { BASIS_POINT_DIGITS, formatDecimal, MILLI_DIGITS, parseDecimal } from '@/domain/decimal';
import { checkFormula, type Formula } from '@/domain/formula';
import { isWholeUnit, parseQuantity } from '@/domain/units';
import { parseMargin } from '@/features/shop/schemas';

import type { RecipeMaterial, RecipeMaterials } from './use-formulas';

const MAX_VOLUME_MILLI = 100_000_000; // 100 liters, for recipes written as a batch
const MAX_NOTES = 1000;

const lineSchema = z.object({
  materialId: z.string(),
  mode: z.enum(['percent', 'amount']),
  value: z.string(),
});

export type LineForm = z.input<typeof lineSchema>;

/** What was typed so far, for the live total. Anything unreadable counts as 0. */
export function readRecipe(
  { referenceVolume, lines }: { referenceVolume: string; lines: LineForm[] },
  materials: RecipeMaterials,
): Formula<RecipeMaterial> {
  return {
    referenceVolumeMilli:
      between(parseDecimal(referenceVolume, MILLI_DIGITS), 1, MAX_VOLUME_MILLI) ?? 0,
    lines: lines.flatMap(({ materialId, mode, value }) => {
      const material = materials.get(materialId);
      if (!material) return [];
      const read =
        mode === 'percent'
          ? parseDecimal(value, BASIS_POINT_DIGITS)
          : parseQuantity(value, material.unit);
      return [{ material, mode, value: read ?? 0 }];
    }),
  };
}

export const formulaSchema = (materials: RecipeMaterials) =>
  z
    .object({
      /** Absolute address: a newly picked photo, or the one already saved. */
      image: z.string().nullable(),
      name: z
        .string()
        .trim()
        .min(1, 'formulaNameRequired' satisfies ErrorKey)
        .max(60, 'nameTooLong' satisfies ErrorKey),
      type: z.enum(['house', 'custom']),
      customerId: z.string().nullable(),
      referenceVolume: z.string(),
      lines: z.array(lineSchema),
      margin: parsed('marginInvalid', (input) => {
        if (input.trim() === '') return { bp: null };
        const bp = parseMargin(input);
        return bp === null ? null : { bp };
      }),
      notes: optionalText(MAX_NOTES),
    })
    .transform(({ referenceVolume, lines, margin, ...formula }, ctx) => {
      const fail = (path: (string | number)[], message: ErrorKey) =>
        ctx.addIssue({ code: 'custom', path, message });
      const recipe = readRecipe({ referenceVolume, lines }, materials);

      if (formula.type === 'custom' && !formula.customerId)
        fail(['customerId'], 'customerRequired');

      for (const issue of checkFormula(recipe).issues) {
        if ('materialId' in issue) {
          const index = lines.findIndex((line) => line.materialId === issue.materialId);
          const path = ['lines', index, 'value'];
          if (issue.type === 'archived') fail(path, 'materialArchived');
          else if (issue.type === 'duplicate') fail(path, 'materialRepeated');
          else fail(path, valueError(recipe.lines[index]));
        } else if (issue.type === 'referenceVolume') {
          fail(['referenceVolume'], 'volumeInvalid');
        } else {
          fail(['lines'], 'totalInvalid');
        }
      }

      return {
        ...formula,
        referenceVolumeMlMilli: recipe.referenceVolumeMilli,
        marginBpOverride: margin.bp,
        lines: recipe.lines.map(({ material, mode, value }) => ({
          materialId: material.id,
          mode,
          value,
        })),
      };
    });

function valueError({ mode, material }: Formula<RecipeMaterial>['lines'][number]): ErrorKey {
  if (mode === 'percent') return 'percentInvalid';
  return isWholeUnit(material.unit) ? 'wholeQuantity' : 'quantityInvalid';
}

export type FormulaForm = z.input<ReturnType<typeof formulaSchema>>;
export type FormulaValues = z.output<ReturnType<typeof formulaSchema>>;

export const newFormulaForm = (type: FormulaForm['type']): FormulaForm => ({
  image: null,
  name: '',
  type,
  customerId: null,
  referenceVolume: '50',
  lines: [],
  margin: '',
  notes: '',
});

export const toFormulaForm = (formula: FormulaWithLines, image: string | null): FormulaForm => ({
  image,
  name: formula.name,
  type: formula.type,
  customerId: formula.customerId,
  referenceVolume: formatDecimal(formula.referenceVolumeMlMilli, MILLI_DIGITS),
  lines: formula.lines.map(({ materialId, mode, value }) => ({
    materialId,
    mode,
    value: formatDecimal(value, mode === 'percent' ? BASIS_POINT_DIGITS : MILLI_DIGITS),
  })),
  margin:
    formula.marginBpOverride === null
      ? ''
      : formatDecimal(formula.marginBpOverride, BASIS_POINT_DIGITS),
  notes: formula.notes ?? '',
});
