import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { I18nManager, Platform, StyleSheet, View } from 'react-native';
import { I18nextProvider } from 'react-i18next';

import { preferences } from '@/lib/services/preferences';

import { directionOf, pickLanguage, type Direction, type Language } from './languages';
import { setupI18n } from './setup';

const LANGUAGE_KEY = 'language';

// The phone's own right-to-left mode can differ from her choice (and Expo Go
// cannot change it). We set the direction ourselves on the root view, so keep
// "left" meaning left everywhere. (Phones only: the web has no such switch.)
if (Platform.OS !== 'web') I18nManager.swapLeftAndRightInRTL(false);

type LanguageState = {
  language: Language;
  direction: Direction;
  isRTL: boolean;
  setLanguage: (language: Language) => void;
};

const LanguageContext = createContext<LanguageState | null>(null);

function initialLanguage(): Language {
  const device = getLocales().map((l) => l.languageTag);
  return pickLanguage(preferences.get(LANGUAGE_KEY), device);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  // Set up once with the first language. Later changes happen only when she taps.
  const [i18n] = useState(() => setupI18n(language));

  const setLanguage = useCallback(
    (next: Language) => {
      preferences.set(LANGUAGE_KEY, next);
      i18n.changeLanguage(next);
      setLanguageState(next);
    },
    [i18n],
  );

  const direction = directionOf(language);
  const value = useMemo(
    () => ({ language, direction, isRTL: direction === 'rtl', setLanguage }),
    [language, direction, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      <I18nextProvider i18n={i18n}>
        {/* Every screen sits inside this view, so the whole layout flips at once, with no restart. */}
        <View style={[styles.root, { direction }]}>{children}</View>
      </I18nextProvider>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageState {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider');
  return value;
}

const styles = StyleSheet.create({ root: { flex: 1 } });
