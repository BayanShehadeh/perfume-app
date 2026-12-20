import {
  checkFormula,
  compareFormulas,
  formulaShares,
  scaleFormula,
  type FormulaLine,
  type FormulaMaterial,
} from '../formula';
import { alcohol, amber, fixative, layali, musk, oud } from '@/test/layali';

const quantities = (volumeMilli: number) =>
  Object.fromEntries(
    scaleFormula(layali, volumeMilli).map((line) => [line.material.id, line.quantityMilli]),
  );

describe('scaleFormula', () => {
  test('fills a 100 ml bottle — SPEC §5.8', () => {
    expect(quantities(100_000)).toEqual({
      oud: 20_000,
      musk: 10_000,
      alcohol: 64_000,
      fixative: 4_000,
      amber: 40_000,
    });
  });

  test('fills a 12 ml bottle, rounding each unit its own way — SPEC §5.8', () => {
    expect(quantities(12_000)).toEqual({
      oud: 2_400,
      musk: 1_200,
      alcohol: 7_700,
      fixative: 500,
      amber: 5_000,
    });
  });

  test('gives back the written amounts at the reference volume', () => {
    expect(quantities(50_000)).toMatchObject({ fixative: 2_000, amber: 20_000 });
  });

  test("measures a percentage in the material's own unit", () => {
    const heavyOil: FormulaMaterial = {
      id: 'heavy',
      unit: 'g',
      dropsPerMl: 20,
      densityGPerMlMilli: 1_200,
    };
    const formula = {
      referenceVolumeMilli: 50_000,
      lines: [
        { material: heavyOil, mode: 'percent', value: 5_000 },
        { material: amber, mode: 'percent', value: 5_000 },
      ] satisfies FormulaLine[],
    };

    // 50% of 10 ml is 5 ml: 6 g at 1.2 g/ml, or 100 drops at 20 drops/ml.
    expect(scaleFormula(formula, 10_000).map((line) => line.quantityMilli)).toEqual([
      6_000, 100_000,
    ]);
  });

  test('flags a line that rounds down to nothing', () => {
    const lines = scaleFormula(layali, 1_000);

    expect(lines.filter((line) => line.roundsToZero).map((line) => line.material.id)).toEqual([
      'fixative',
      'amber',
    ]);
  });

  test('rounds exact halves up, where floating point would not', () => {
    // 2.3% of 50 ml is 1.15 ml, which floats store as 1.1499…
    const formula = {
      referenceVolumeMilli: 50_000,
      lines: [{ material: oud, mode: 'percent', value: 230 }] satisfies FormulaLine[],
    };

    expect(scaleFormula(formula, 50_000)[0].quantityMilli).toBe(1_200);
  });
});

describe('checkFormula', () => {
  const percentages = (...values: number[]) => ({
    referenceVolumeMilli: 50_000,
    lines: values.map((value, index) => ({
      material: [oud, musk, alcohol][index],
      mode: 'percent' as const,
      value,
    })),
  });

  test('accepts the mixed-unit example as exactly 100%', () => {
    expect(checkFormula(layali)).toEqual({ totalBp: 10_000, issues: [] });
  });

  test.each([
    [9_940, false],
    [9_949, false],
    [9_950, true],
    [9_960, true],
    [10_050, true],
    [10_051, false],
  ])('total of %i basis points: accepted = %s', (total, accepted) => {
    const result = checkFormula(percentages(total - 4_000, 4_000));

    expect(result.totalBp).toBe(total);
    expect(result.issues).toEqual(accepted ? [] : [{ type: 'total' }]);
  });

  test('judges the exact total, not the displayed one', () => {
    // 49.749 ml of 50 ml is 99.498%: shown as 99.50%, but still below the limit.
    const formula = {
      referenceVolumeMilli: 50_000,
      lines: [{ material: oud, mode: 'amount', value: 49_749 }] satisfies FormulaLine[],
    };

    expect(checkFormula(formula)).toEqual({ totalBp: 9_950, issues: [{ type: 'total' }] });
  });

  test('rejects the same material twice, reporting it once', () => {
    const formula = {
      referenceVolumeMilli: 50_000,
      lines: [
        { material: oud, mode: 'percent', value: 3_000 },
        { material: oud, mode: 'percent', value: 3_000 },
        { material: oud, mode: 'percent', value: 4_000 },
      ] satisfies FormulaLine[],
    };

    expect(checkFormula(formula).issues).toEqual([{ type: 'duplicate', materialId: 'oud' }]);
  });

  test('rejects an archived material', () => {
    const archived = { ...fixative, archivedAt: new Date() };
    const lines = layali.lines.map((line) =>
      line.material === fixative ? { ...line, material: archived } : line,
    );

    expect(checkFormula({ ...layali, lines }).issues).toEqual([
      { type: 'archived', materialId: 'fixative' },
    ]);
  });

  test.each([0, -100, 1.5])('rejects the value %d', (value) => {
    expect(checkFormula(percentages(10_000, value)).issues).toEqual([
      { type: 'value', materialId: 'musk' },
    ]);
  });

  test('rejects an empty formula', () => {
    expect(checkFormula({ referenceVolumeMilli: 50_000, lines: [] })).toEqual({
      totalBp: 0,
      issues: [{ type: 'total' }],
    });
  });

  test.each([0, -1, 0.5])('has no total for the reference volume %d', (referenceVolumeMilli) => {
    expect(checkFormula({ ...layali, referenceVolumeMilli })).toEqual({
      totalBp: null,
      issues: [{ type: 'referenceVolume' }],
    });
  });
});

test('formulaShares gives every line as a part of the bottle, whatever its unit', () => {
  expect(formulaShares(layali).map((line) => [line.material.id, line.shareBp])).toEqual([
    ['oud', 2_000],
    ['musk', 1_000],
    ['alcohol', 6_400],
    ['fixative', 400],
    ['amber', 200],
  ]);
});

describe('compareFormulas', () => {
  const changes = (version: typeof layali) =>
    compareFormulas(layali, version).map(({ material, fromBp, toBp }) => [
      material.id,
      fromBp,
      toBp,
    ]);

  test('the same recipe in other units and for another volume has no changes', () => {
    const version = {
      referenceVolumeMilli: 100_000,
      lines: layali.lines.map((line) =>
        line.material === oud
          ? { material: oud, mode: 'amount' as const, value: 20_000 }
          : line.mode === 'amount'
            ? { ...line, value: line.value * 2 }
            : line,
      ),
    };
    expect(changes(version)).toEqual([]);
  });

  test('finds changed, added and removed materials', () => {
    const iris = { ...musk, id: 'iris' };
    const version = {
      ...layali,
      lines: [
        { material: oud, mode: 'percent' as const, value: 2_500 },
        { material: iris, mode: 'percent' as const, value: 500 },
        ...layali.lines.filter((line) => line.material !== oud && line.material !== musk),
      ],
    };
    expect(changes(version)).toEqual([
      ['oud', 2_000, 2_500],
      ['iris', null, 500],
      ['musk', 1_000, null],
    ]);
  });
});
