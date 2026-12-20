import { scaleFormula } from '../formula';
import {
  averageUnitCost,
  bottleCost,
  lineCost,
  priceFromCost,
  profit,
  quoteBottle,
} from '../pricing';
import { fixative, layali } from '@/test/layali';

const shop = { marginBp: 10_000, stepCents: 50, mode: 'up' } as const;

describe('worked example — SPEC §5.8', () => {
  test('100 ml bottle costs $54.78 and sells for $110.00', () => {
    const cost = bottleCost(scaleFormula(layali, 100_000), 1_500_000);

    expect(cost).toEqual({
      materialsCostMicros: 53_280_000,
      packagingCostMicros: 1_500_000,
      totalCostMicros: 54_780_000,
    });
    expect(priceFromCost(54_780_000, shop)).toEqual({ rawCents: 10_956, finalCents: 11_000 });
  });

  test('12 ml bottle costs $6.814 and sells for $14.00', () => {
    const cost = bottleCost(scaleFormula(layali, 12_000), 400_000);

    expect(cost.totalCostMicros).toBe(6_814_000);
    expect(priceFromCost(6_814_000, shop)).toEqual({ rawCents: 1_363, finalCents: 1_400 });
  });
});

describe('averageUnitCost', () => {
  test('weights every purchase by its quantity', () => {
    const purchases = [
      { quantityMilli: 100_000, totalCostMicros: 200_000_000 }, // 100 ml at $2
      { quantityMilli: 300_000, totalCostMicros: 300_000_000 }, // 300 ml at $1
    ];

    expect(averageUnitCost(purchases, 9_000_000)).toBe(1_250_000);
  });

  test('rounds to the nearest micro-dollar', () => {
    expect(averageUnitCost([{ quantityMilli: 3_000, totalCostMicros: 2_000_000 }], null)).toBe(
      666_667,
    );
  });

  test('uses the manual cost when nothing was purchased', () => {
    expect(averageUnitCost([], 500_000)).toBe(500_000);
  });

  test('is unknown without purchases or a manual cost', () => {
    expect(averageUnitCost([], null)).toBeNull();
  });
});

describe('unknown costs', () => {
  test('one unknown material makes the bottle cost unknown', () => {
    const lines = scaleFormula(layali, 100_000).map((line) =>
      line.material === fixative
        ? { ...line, material: { ...fixative, unitCostMicros: null } }
        : line,
    );

    expect(bottleCost(lines, 1_500_000)).toEqual({
      materialsCostMicros: null,
      packagingCostMicros: 1_500_000,
      totalCostMicros: null,
    });
  });

  test('an unknown packaging cost makes the bottle cost unknown', () => {
    expect(bottleCost(scaleFormula(layali, 100_000), null)).toEqual({
      materialsCostMicros: 53_280_000,
      packagingCostMicros: null,
      totalCostMicros: null,
    });
  });

  test('a line that rounds to zero costs nothing, even with an unknown cost', () => {
    expect(lineCost(0, null)).toBe(0);
  });

  test('a size without a linked bottle has no packaging cost', () => {
    expect(bottleCost(scaleFormula(layali, 100_000), 0).totalCostMicros).toBe(53_280_000);
  });
});

describe('priceFromCost', () => {
  // Cost $10.10 with no margin, so the raw price is $10.10.
  test.each([
    [25, 'up', 1_025],
    [50, 'up', 1_050],
    [100, 'up', 1_100],
    [500, 'up', 1_500],
    [25, 'nearest', 1_000],
    [50, 'nearest', 1_000],
    [100, 'nearest', 1_000],
    [500, 'nearest', 1_000],
  ] as const)('step %i, %s: $10.10 becomes %i cents', (stepCents, mode, expected) => {
    expect(priceFromCost(10_100_000, { marginBp: 0, stepCents, mode }).finalCents).toBe(expected);
  });

  test('keeps a price that is already on a step', () => {
    expect(priceFromCost(5_250_000, shop).finalCents).toBe(1_050);
  });

  test('rounds up even when only a fraction of a cent is over', () => {
    expect(priceFromCost(5_250_001, shop)).toEqual({ rawCents: 1_050, finalCents: 1_100 });
  });

  test('nearest rounds an exact half up', () => {
    const rule = { marginBp: 0, stepCents: 50, mode: 'nearest' } as const;
    expect(priceFromCost(10_250_000, rule).finalCents).toBe(1_050);
    expect(priceFromCost(10_249_999, rule).finalCents).toBe(1_000);
  });

  test('applies fractional margins exactly', () => {
    const rule = { marginBp: 8_050, stepCents: 25, mode: 'up' } as const;
    expect(priceFromCost(10_000_000, rule)).toEqual({ rawCents: 1_805, finalCents: 1_825 });
  });
});

describe('profit', () => {
  test('is the final price minus the real cost', () => {
    expect(profit(1_400, 6_814_000)).toBe(7_186_000);
  });

  test('can be a loss', () => {
    expect(profit(500, 6_814_000)).toBe(-1_814_000);
  });

  test('is unknown when the cost is unknown', () => {
    expect(profit(1_400, null)).toBeNull();
  });
});

describe('quoteBottle', () => {
  test('gives quantities, cost, price and profit together — SPEC §5.8', () => {
    expect(
      quoteBottle({
        formula: layali,
        volumeMilli: 100_000,
        packagingCostMicros: 1_500_000,
        rule: shop,
      }),
    ).toMatchObject({
      lines: scaleFormula(layali, 100_000),
      totalCostMicros: 54_780_000,
      priceCents: 11_000,
      profitMicros: 55_220_000,
    });
  });

  test('has no price or profit when the bottle has no known cost', () => {
    expect(
      quoteBottle({ formula: layali, volumeMilli: 12_000, packagingCostMicros: null, rule: shop }),
    ).toMatchObject({ totalCostMicros: null, priceCents: null, profitMicros: null });
  });
});
