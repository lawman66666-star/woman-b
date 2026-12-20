import { languages, useLanguage, useTranslation, type Language } from '@/lib/i18n';

import { SegmentedControl } from './ui';

// Lets her switch between Arabic and English. The layout flips at once.
export function LanguageSwitch() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const options = languages.map((code) => ({ value: code, label: t(`language.${code}`) }));
  return (
    <SegmentedControl<Language>
      accessibilityLabel={t('language.title')}
      options={options}
      value={language}
      onChange={setLanguage}
    />
  );
}
