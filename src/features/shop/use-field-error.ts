import type { FieldError } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type en from '@/i18n/locales/en.json';

type ErrorKey = keyof (typeof en)['shopSetup']['errors'];

/** Turns a validation error from `shopSetupSchema` into translated text. */
export function useFieldError() {
  const { t } = useTranslation();
  return (error: FieldError | undefined) =>
    error?.message ? t(`shopSetup.errors.${error.message as ErrorKey}`) : undefined;
}
