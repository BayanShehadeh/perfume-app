import { asc, eq, sql } from 'drizzle-orm';

import { uuid } from '@/lib/uuid';

import { liveQuery } from '../live-query';
import { customers, formulaLines, formulas, type Formula, type FormulaLine } from '../schema';
import type { AppDatabase } from '../types';

export type FormulaLineInput = Pick<FormulaLine, 'materialId' | 'mode' | 'value'>;

export type FormulaInput = Pick<
  Formula,
  | 'name'
  | 'type'
  | 'customerId'
  | 'parentFormulaId'
  | 'referenceVolumeMlMilli'
  | 'marginBpOverride'
  | 'imageUri'
  | 'notes'
> & {
  /** In display order. Validated with `checkFormula` before saving. */
  lines: FormulaLineInput[];
};

export type FormulaWithLines = Formula & { customerName: string | null; lines: FormulaLine[] };

type Transaction = Parameters<Parameters<AppDatabase['transaction']>[0]>[0];

/** Only a custom formula belongs to a customer or comes from another formula. */
function toRow({ lines, ...formula }: FormulaInput) {
  if (lines.length === 0) throw new Error('A formula needs at least one material');
  if (formula.type === 'house') return { ...formula, customerId: null, parentFormulaId: null };
  if (!formula.customerId) throw new Error('A custom formula needs a customer');
  return formula;
}

/** Rows of materials that stay are updated, so each keeps its id. */
function saveLines(tx: Transaction, shopId: string, formulaId: string, lines: FormulaLineInput[]) {
  const existing = tx
    .select()
    .from(formulaLines)
    .where(eq(formulaLines.formulaId, formulaId))
    .all();
  const idOf = new Map(existing.map((line) => [line.materialId, line.id]));

  for (const [sortOrder, line] of lines.entries()) {
    const id = idOf.get(line.materialId);
    if (id) {
      tx.update(formulaLines)
        .set({ ...line, sortOrder })
        .where(eq(formulaLines.id, id))
        .run();
    } else {
      tx.insert(formulaLines)
        .values({ id: uuid(), shopId, formulaId, ...line, sortOrder })
        .run();
    }
  }

  const kept = new Set(lines.map((line) => line.materialId));
  for (const line of existing) {
    if (!kept.has(line.materialId)) {
      tx.delete(formulaLines).where(eq(formulaLines.id, line.id)).run();
    }
  }
}

export function createFormulaRepository(db: AppDatabase) {
  return {
    /** Every formula of the shop, archived ones included, by name. */
    formulas: (shopId: string) =>
      liveQuery(
        `formulas:${shopId}`,
        [formulas, formulaLines, customers],
        (): FormulaWithLines[] => {
          const linesOf = new Map<string, FormulaLine[]>();
          for (const line of db
            .select()
            .from(formulaLines)
            .where(eq(formulaLines.shopId, shopId))
            .orderBy(asc(formulaLines.sortOrder))
            .all()) {
            const lines = linesOf.get(line.formulaId);
            if (lines) lines.push(line);
            else linesOf.set(line.formulaId, [line]);
          }
          return db
            .select({ formula: formulas, customerName: customers.name })
            .from(formulas)
            .leftJoin(customers, eq(customers.id, formulas.customerId))
            .where(eq(formulas.shopId, shopId))
            .orderBy(sql`${formulas.name} collate nocase`)
            .all()
            .map(({ formula, customerName }) => ({
              ...formula,
              customerName,
              lines: linesOf.get(formula.id) ?? [],
            }));
        },
      ),

    createFormula(shopId: string, input: FormulaInput): string {
      return db.transaction((tx) => {
        const id = uuid();
        tx.insert(formulas)
          .values({ id, shopId, ...toRow(input) })
          .run();
        saveLines(tx, shopId, id, input.lines);
        return id;
      });
    },

    updateFormula(id: string, input: FormulaInput) {
      db.transaction((tx) => {
        const formula = tx
          .select({ shopId: formulas.shopId })
          .from(formulas)
          .where(eq(formulas.id, id))
          .get();
        if (!formula) throw new Error('Formula not found');
        tx.update(formulas).set(toRow(input)).where(eq(formulas.id, id)).run();
        saveLines(tx, formula.shopId, id, input.lines);
      });
    },

    setArchived(id: string, archived: boolean) {
      db.update(formulas)
        .set({ archivedAt: archived ? new Date() : null })
        .where(eq(formulas.id, id))
        .run();
    },
  };
}
