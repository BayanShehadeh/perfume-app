import { onHand, saleMovements, stockStatus, voidMovements } from '../stock';

const sold = [
  { materialId: 'oud', quantityMilli: 2_400 },
  { materialId: 'amber', quantityMilli: 0 },
];

describe('stock ledger', () => {
  test('is empty before any movement', () => {
    expect(onHand([])).toBe(0);
  });

  test('a sale removes each material and one bottle, skipping empty lines', () => {
    expect(saleMovements(sold, 'bottle-12')).toEqual([
      { materialId: 'oud', quantityMilli: -2_400 },
      { materialId: 'bottle-12', quantityMilli: -1_000 },
    ]);
  });

  test('a sale without a linked bottle only removes materials', () => {
    expect(saleMovements(sold, null)).toEqual([{ materialId: 'oud', quantityMilli: -2_400 }]);
  });

  test('follows a purchase, a sale, an adjustment and a void', () => {
    const purchase = { materialId: 'oud', quantityMilli: 100_000 };
    const adjustment = { materialId: 'oud', quantityMilli: -600 };
    const sale = saleMovements(sold, null);

    expect(onHand([purchase, ...sale])).toBe(97_600);
    expect(onHand([purchase, ...sale, adjustment])).toBe(97_000);
    expect(onHand([purchase, ...sale, adjustment, ...voidMovements(sale)])).toBe(99_400);
  });

  test('may go below zero', () => {
    expect(onHand(saleMovements(sold, null))).toBe(-2_400);
  });
});

describe('stockStatus', () => {
  test.each([
    [10_001, 10_000, 'ok'],
    [10_000, 10_000, 'low'],
    [0, 0, 'low'],
    [-1, 0, 'negative'],
  ])('%i on hand with threshold %i is %s', (quantity, threshold, status) => {
    expect(stockStatus(quantity, threshold)).toBe(status);
  });
});
