import { useTranslation } from 'react-i18next';

import { formatDecimal, MILLI_DIGITS } from '@/domain/decimal';
import type { Unit } from '@/domain/units';

/** (2500, 'ml') → "2.5 ml", (1000, 'piece') → "1 piece" */
export function useFormatQuantity() {
  const { t } = useTranslation();
  return (quantityMilli: number, unit: Unit) => {
    const value = formatDecimal(quantityMilli, MILLI_DIGITS);
    const count = Math.abs(quantityMilli) / 1000;
    return t(`quantity.${unit}`, { value, count });
  };
}
