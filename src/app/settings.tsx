import { router } from 'expo-router';

import { goBack } from '@/components/goBack';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { EraseAllData } from '@/components/settings/EraseAllData';
import { Button, Card, Screen, StateView, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

// Settings: language, lock, backup, reminders, pregnancy pause, policy, terms, delete all data.
export default function SettingsScreen() {
  const { t } = useTranslation();
  const status = useAppStore((s) => s.status);
  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('settings.title')}</Text>
      <StateView status={status}>
        <Card tone="surface">
          <Text variant="heading">{t('language.title')}</Text>
          <LanguageSwitch />
        </Card>
        <Button label={t('nav.lock')} variant="secondary" onPress={() => router.push('/lock')} />
        <Button label={t('nav.backup')} variant="secondary" onPress={() => router.push('/backup')} />
        <Button label={t('nav.reminders')} variant="secondary" onPress={() => router.push('/reminders')} />
        <Button label={t('nav.pause')} variant="secondary" onPress={() => router.push('/pause')} />
        <Button label={t('policy.title')} variant="secondary" onPress={() => router.push('/policy')} />
        <Button label={t('terms.title')} variant="secondary" onPress={() => router.push('/terms')} />
        <Card tone="surfaceSoft">
          <Text variant="heading">{t('settings.erase.sectionTitle')}</Text>
          <Text>{t('settings.erase.intro')}</Text>
          <EraseAllData />
        </Card>
      </StateView>
    </Screen>
  );
}
