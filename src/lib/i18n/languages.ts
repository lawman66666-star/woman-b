// Pure language rules. No React here, so they are easy to test.

export const languages = ['ar', 'en'] as const;
export type Language = (typeof languages)[number];
export type Direction = 'rtl' | 'ltr';

export const defaultLanguage: Language = 'ar';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (languages as readonly string[]).includes(value);
}

export function directionOf(language: Language): Direction {
  return language === 'ar' ? 'rtl' : 'ltr';
}

// Her saved choice wins. Otherwise use the first phone language we support.
// Otherwise Arabic.
export function pickLanguage(saved: string | null, deviceLanguages: readonly (string | null)[]): Language {
  if (isLanguage(saved)) return saved;
  for (const code of deviceLanguages) {
    const base = code?.toLowerCase().split('-')[0];
    if (isLanguage(base)) return base;
  }
  return defaultLanguage;
}
