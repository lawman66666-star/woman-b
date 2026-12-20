import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import ar from './ar.json';
import en from './en.json';
import type { Language } from './languages';

export const resources = { ar: { translation: ar }, en: { translation: en } } as const;

// One translation engine for the whole app, set up once at start.
export function setupI18n(language: Language) {
  const i18n = createInstance();
  i18n.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: 'ar',
    interpolation: { escapeValue: false }, // React already escapes text
    initAsync: false, // texts are bundled, so load them at once
  });
  return i18n;
}
