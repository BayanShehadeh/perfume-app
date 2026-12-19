import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';

export const defaultNS = 'translation';

export const resources = {
  en: { translation: en },
} as const;

const i18n = createInstance();

// v1 ships English only (SPEC §1). Arabic will be added as `ar` with device
// language detection via expo-localization; screens will not need changes.
i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  defaultNS,
  // Resources are bundled, so initialise synchronously: no flash of missing text.
  initAsync: false,
  interpolation: {
    // React already escapes rendered values.
    escapeValue: false,
  },
});

export default i18n;
