import { useState } from 'react';

import { goBack } from '@/components/goBack';
import { Button, Card, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

// Before the first question: what leaves the phone, and where it goes. She must agree.
export function AiAgreementView() {
  const { t } = useTranslation();
  const agreeToAi = useAppStore((s) => s.agreeToAi);
  const [busy, setBusy] = useState(false);
  const points = ['sent', 'where', 'notKept', 'record', 'notDoctor', 'danger'] as const;
  return (
    <>
      <Text variant="heading">{t('helper.agree.title')}</Text>
      {points.map((p, i) => (
        <Card key={p} tone={p === 'danger' ? 'accent' : i % 2 === 0 ? 'surface' : 'surfaceSoft'}>
          <Text>{t(`helper.agree.${p}`)}</Text>
        </Card>
      ))}
      <Button
        label={t('helper.agree.yes')}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          await agreeToAi();
          setBusy(false);
        }}
      />
      <Button label={t('helper.agree.no')} variant="secondary" onPress={() => goBack()} />
    </>
  );
}
