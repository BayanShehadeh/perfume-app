import { formatDecimal, parseDecimal } from '../decimal';

describe('parseDecimal', () => {
  test.each([
    ['2.5', 3, 2500],
    ['12', 3, 12000],
    ['0.001', 3, 1],
    ['1.005', 3, 1005],
    ['2,5', 3, 2500],
    [' 20 ', 2, 2000],
    ['0', 2, 0],
  ])('reads %j with %i digits as %i', (input, digits, expected) => {
    expect(parseDecimal(input, digits)).toBe(expected);
  });

  test.each(['', 'abc', '-5', '1.', '.5', '1.2.3', '1e3', '0.0001', '99999999999999999'])(
    'rejects %j',
    (input) => {
      expect(parseDecimal(input, 3)).toBeNull();
    },
  );
});

describe('formatDecimal', () => {
  test.each([
    [2500, 3, '2.5'],
    [12000, 3, '12'],
    [1, 3, '0.001'],
    [0, 3, '0'],
    [-500, 3, '-0.5'],
    [10000, 2, '100'],
  ])('shows %i with %i digits as %j', (value, digits, expected) => {
    expect(formatDecimal(value, digits)).toBe(expected);
  });
});
