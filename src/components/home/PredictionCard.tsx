import { Card, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import type { Prediction } from '@/lib/rules/prediction';

// The next period as a range, with calm, honest notes about how sure it is.
export function PredictionCard({ prediction: p }: { prediction: Prediction }) {
  const { t } = useTranslation();
  const format = useFormatDate();

  const when =
    p.status === 'before'
      ? t('home.inDays', { count: p.daysUntilRange })
      : p.status === 'inRange'
        ? t('home.anyDay')
        : t('home.lateBy', { count: p.daysLate });

  return (
    <Card tone={p.status === 'late' ? 'accent' : 'surfaceSoft'}>
      <Text variant="heading">{t('home.nextTitle')}</Text>
      <Text>{t('home.range', { start: format(p.rangeStart), end: format(p.rangeEnd) })}</Text>
      <Text>{when}</Text>
      {p.status === 'late' ? <Text muted>{t('home.lateNote')}</Text> : null}
      {p.basis === 'early' ? <Text muted>{t('home.early')}</Text> : null}
      {p.uncertain ? <Text muted>{t('home.uncertain')}</Text> : null}
      <Text muted variant="caption">
        {t('home.estimateOnly')}
      </Text>
    </Card>
  );
}
