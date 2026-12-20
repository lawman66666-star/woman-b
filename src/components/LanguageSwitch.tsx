import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { languages, useLanguage, useTranslation, type Language } from '@/lib/i18n';
import { colors, radius } from '@/lib/theme';

const short: Record<Language, string> = { ar: 'ع', en: 'E' };

// A small box on the right of the screen: ع for Arabic, E for English. The layout flips at once.
export function LanguageSwitch() {
  const { t } = useTranslation();
  const { language, setLanguage, isRTL } = useLanguage();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('language.title')}
      // Always on the right: in Arabic the start is the right, in English the end is.
      style={[styles.box, { alignSelf: isRTL ? 'flex-start' : 'flex-end' }]}
    >
      {languages.map((code) => {
        const selected = code === language;
        return (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityLabel={t(`language.${code}`)}
            accessibilityState={{ selected, checked: selected }}
            hitSlop={6}
            onPress={() => setLanguage(code)}
            style={({ pressed }) => [styles.item, selected && styles.selected, pressed && styles.pressed]}
          >
            <Text variant="heading" center style={styles.label}>
              {short[code]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: 2,
    padding: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    shadowColor: colors.text,
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  item: { width: 36, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.surface },
  pressed: { opacity: 0.7 },
  label: { fontSize: 16, lineHeight: 22 },
});
