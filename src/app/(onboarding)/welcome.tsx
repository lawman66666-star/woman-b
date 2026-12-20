import { router } from 'expo-router';
import { useState } from 'react';

import { LanguageSwitch } from '@/components/LanguageSwitch';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { StepHeader } from '@/components/StepHeader';
import { Button, OptionList, Screen, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { canUseApp, type AgeGroup } from '@/lib/rules/onboarding';
import { useAppStore } from '@/lib/store';

// Screen 1: language, then age group.
export default function Welcome() {
  const { t } = useTranslation();
  const saved = useAppStore((s) => s.profile?.ageGroup ?? null);
  const setAgeGroup = useAppStore((s) => s.setAgeGroup);
  const [age, setAge] = useState<AgeGroup | null>(saved);
  const [busy, setBusy] = useState(false);

  async function next() {
    if (!age) return;
    if (!canUseApp(age)) {
      router.push('/too-young');
      return;
    }
    setBusy(true);
    const ok = await setAgeGroup(age);
    setBusy(false);
    if (ok) router.push('/privacy');
  }

  return (
    <Screen>
      <StepHeader current={1} total={3} />
      <Text variant="title" center>
        {t('onboarding.welcomeTitle')}
      </Text>
      <Text center>{t('onboarding.welcomeBody')}</Text>
      <LanguageSwitch />
      <Text variant="heading">{t('onboarding.ageQuestion')}</Text>
      <OptionList<AgeGroup>
        accessibilityLabel={t('onboarding.ageQuestion')}
        value={age}
        onChange={setAge}
        options={[
          { value: 'under13', label: t('onboarding.ageUnder13') },
          { value: 'teen', label: t('onboarding.ageTeen') },
          { value: 'adult', label: t('onboarding.ageAdult') },
        ]}
      />
      <SaveErrorNotice />
      <Button label={t('onboarding.continue')} onPress={next} disabled={!age} loading={busy} />
    </Screen>
  );
}
