import type { FieldError } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type en from '@/i18n/locales/en.json';

export type ErrorKey = keyof (typeof en)['errors'];

/** Validation messages in schemas are keys under `errors`; this translates them. */
export function useFieldError() {
  const { t } = useTranslation();
  return (error: FieldError | undefined) =>
    error?.message ? t(`errors.${error.message as ErrorKey}`) : undefined;
}
