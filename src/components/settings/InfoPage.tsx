import { goBack } from '@/components/goBack';
import { Button, Card, Screen, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { proConsultation } from '@/lib/rules/limits';
import { useAppStore } from '@/lib/store';

type Props = { page: 'policy' | 'terms'; sections: readonly string[] };

// A page of plain text in sections: the privacy policy and the terms of use.
export function InfoPage({ page, sections }: Props) {
  const { t } = useTranslation();
  // Anyone can open this page from the store link, before starting the app.
  const onboarded = useAppStore((s) => Boolean(s.profile?.onboardedAt));
  return (
    <Screen>
      <Button
        label={t('periods.back')}
        variant="secondary"
        onPress={() => goBack(onboarded ? '/' : '/welcome')}
      />
      <Text variant="title">{t(`${page}.title`)}</Text>
      <Text muted>{t('settings.updated', { date: t(`${page}.updated`) })}</Text>
      {sections.map((key, i) => (
        <Card key={key} tone={i % 2 === 0 ? 'surface' : 'surfaceSoft'}>
          <Text variant="heading">{t(`${page}.${key}.title`)}</Text>
          <Text>{t(`${page}.${key}.body`, proConsultation)}</Text>
        </Card>
      ))}
    </Screen>
  );
}
