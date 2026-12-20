import { getLocales } from 'expo-localization';
import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nManager, Platform, StyleSheet, View } from 'react-native';
import { I18nextProvider } from 'react-i18next';

import { appStore, useAppStore } from '@/lib/store';

import { directionOf, pickLanguage, type Direction, type Language } from './languages';
import { setupI18n } from './setup';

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

function deviceLanguage(): Language {
  return pickLanguage(null, getLocales().map((l) => l.languageTag));
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Her saved choice (in the database) wins; until it loads, follow the phone.
  const saved = useAppStore((s) => s.profile?.language ?? null);
  const [fallback] = useState(deviceLanguage);
  const language = saved ?? fallback;

  const [i18n] = useState(() => setupI18n(language));
  // Switch the texts before the screen is painted, so words and direction change together.
  useLayoutEffect(() => {
    if (i18n.language !== language) i18n.changeLanguage(language);
  }, [i18n, language]);

  const direction = directionOf(language);
  const value = useMemo(
    () => ({
      language,
      direction,
      isRTL: direction === 'rtl',
      setLanguage: (next: Language) => void appStore.getState().setLanguage(next),
    }),
    [language, direction],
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
