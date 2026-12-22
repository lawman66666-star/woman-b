import { useCallback, useEffect, useState } from 'react';

import { Button, Card, StateView, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { kuwaitDay, kuwaitTime } from '@/lib/rules/booking';
import { fetchBookingResult, type BookingResult as Result } from '@/lib/services/consult';

// Which message fits the booking's state after she comes back from Tap.
function messageFor(r: Result): 'paidBody' | 'refund' | 'refunded' | 'pending' | 'failed' {
  if (r.booking === 'paid') return 'paidBody';
  if (r.booking === 'refund_due') return 'refund';
  if (r.booking === 'refunded') return 'refunded';
  if (r.booking === 'held' && r.payment === 'initiated') return 'pending';
  return 'failed';
}

// What she sees when Tap sends her back. The server asks Tap itself before answering.
export function BookingResult({ tapId }: { tapId: string }) {
  const { t } = useTranslation();
  const format = useFormatDate();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [result, setResult] = useState<Result | null>(null);

  const load = useCallback(
    () =>
      fetchBookingResult(tapId).then(
        (r) => {
          setResult(r);
          setStatus('ready');
        },
        () => setStatus('error'),
      ),
    [tapId],
  );

  useEffect(() => {
    load();
  }, [load]);

  const check = () => {
    setStatus('loading');
    load();
  };

  const message = result ? messageFor(result) : null;

  return (
    <Card tone="surface">
      <StateView status={status} errorKey="consultation.booking.errors.offline" onRetry={check}>
        {result && message ? (
          <>
            <Text variant="heading" accessibilityLiveRegion="polite">
              {t(message === 'paidBody' ? 'consultation.booking.result.paid' : 'consultation.booking.result.title')}
            </Text>
            <Text>
              {t('consultation.booking.summary', {
                who: t(`consultation.${result.kind}.title`),
                date: format(kuwaitDay(result.startsAt)),
                time: kuwaitTime(result.startsAt),
              })}
            </Text>
            <Text>{t(`consultation.booking.result.${message}`)}</Text>
            {message === 'pending' ? (
              <Button label={t('consultation.booking.result.check')} variant="secondary" onPress={check} />
            ) : null}
          </>
        ) : null}
      </StateView>
    </Card>
  );
}
