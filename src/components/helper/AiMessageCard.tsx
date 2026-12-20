import { Linking } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { hasDangerSign, type AiMessage } from '@/lib/rules/ai';
import { localToday } from '@/lib/rules/dates';

// One question and its answer, with its sources and the warning line.
export function AiMessageCard({ message }: { message: AiMessage }) {
  const { t } = useTranslation();
  const format = useFormatDate();
  return (
    <Card tone="surface">
      <Text muted variant="caption">
        {format(localToday(new Date(message.askedAt)))}
      </Text>
      <Text variant="heading">{message.question}</Text>
      {hasDangerSign(message.question) ? <DangerNotice /> : null}
      <Text>{message.answer}</Text>
      {message.sources.length > 0 ? <Text variant="heading">{t('helper.sources')}</Text> : null}
      {message.sources.map((s) => (
        <Button key={s.url} label={s.title} variant="secondary" onPress={() => Linking.openURL(s.url)} />
      ))}
      <Text muted variant="caption">
        {t('helper.warningLine')}
      </Text>
    </Card>
  );
}

// Shown by the app itself when her words mention a sign of danger.
export function DangerNotice() {
  const { t } = useTranslation();
  return (
    <Card tone="accent">
      <Text variant="heading">{t('helper.danger.title')}</Text>
      <Text>{t('helper.danger.body')}</Text>
    </Card>
  );
}
