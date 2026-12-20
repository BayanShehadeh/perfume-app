import { toNumber } from '../ratio';
import { fromMl, parseQuantity, roundQuantity, toMl } from '../units';

const defaults = { dropsPerMl: 20, densityGPerMlMilli: 1000 };
const custom = { dropsPerMl: 25, densityGPerMlMilli: 800 };

describe('unit conversion', () => {
  test.each([
    ['ml', 2_500, defaults, 2_500],
    ['g', 2_000, defaults, 2_000],
    ['drop', 20_000, defaults, 1_000],
    ['ml', 2_500, custom, 2_500],
    ['g', 2_000, custom, 2_500],
    ['drop', 20_000, custom, 800],
  ] as const)('%s: %i milli-units with %o is %i milli-ml', (unit, amount, conversion, ml) => {
    expect(toNumber(toMl(amount, { unit, ...conversion }))).toBe(ml);
  });

  test.each(['ml', 'g', 'drop'] as const)('%s survives a round trip to ml exactly', (unit) => {
    const material = { unit, dropsPerMl: 7, densityGPerMlMilli: 913 };
    expect(toNumber(fromMl(toMl(1_234, material), material))).toBe(1_234);
  });
});

describe('roundQuantity', () => {
  test.each([
    ['ml', 7_680, 7_700],
    ['ml', 2_449, 2_400],
    ['ml', 2_250, 2_300],
    ['g', 480, 500],
    ['g', 49, 0],
    ['drop', 4_800, 5_000],
    ['drop', 4_499, 4_000],
    ['drop', 4_500, 5_000],
    ['drop', 499, 0],
  ] as const)('%s: %i becomes %i', (unit, exact, rounded) => {
    expect(roundQuantity({ n: BigInt(exact), d: 1n }, unit)).toBe(rounded);
  });
});

describe('parseQuantity', () => {
  test.each([
    ['2.5', 'ml', 2_500],
    ['0.125', 'g', 125],
    ['40', 'drop', 40_000],
    ['12', 'piece', 12_000],
    ['2.5', 'drop', null],
    ['1.5', 'piece', null],
    ['abc', 'ml', null],
    ['', 'piece', null],
  ] as const)('reads %j %s as %s', (input, unit, expected) => {
    expect(parseQuantity(input, unit)).toBe(expected);
  });
});
