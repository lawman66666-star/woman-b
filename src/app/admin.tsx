import { useCallback, useEffect, useState } from 'react';

import { goBack } from '@/components/goBack';
import { Button, Card, Screen, StateView, Text, TextField } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { adminState, adminTone, kuwaitDay, kuwaitTime } from '@/lib/rules/booking';
import { adminRefreshMs } from '@/lib/rules/limits';
import { BookingError, fetchAdminBookings, type AdminBooking } from '@/lib/services/consult';

// The owner's page: every consultation booking and the state of its payment.
// Read only: payments change only through Tap's results on the server. Not linked from the app.
// The code is the ADMIN_CODE secret she set in Supabase. It stays in memory and is gone when the page closes.
export default function AdminScreen() {
  const { t } = useTranslation();
  const format = useFormatDate();
  const [draft, setDraft] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [rows, setRows] = useState<AdminBooking[]>([]);
  const [updatedAt, setUpdatedAt] = useState('');

  const load = useCallback(
    (current: string) =>
      fetchAdminBookings(current).then(
        (list) => {
          setRows(list);
          setUpdatedAt(kuwaitTime(new Date().toISOString()));
          setStatus('ready');
        },
        (e: unknown) => {
          const why = e instanceof BookingError ? e.code : 'server';
          if (why === 'code') setCode(''); // a wrong code is asked for again
          setErrorKey(why === 'code' ? 'admin.wrongCode' : why === 'closed' ? 'admin.off' : `consultation.booking.errors.${why}`);
          setStatus('error');
        },
      ),
    [],
  );

  // While the list is open it refreshes by itself, so a new payment shows without reloading.
  useEffect(() => {
    if (!code) return;
    const timer = setInterval(() => load(code), adminRefreshMs);
    return () => clearInterval(timer);
  }, [code, load]);

  const open = () => {
    setCode(draft);
    setDraft('');
    setStatus('loading');
    load(draft);
  };

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack('/')} />
      <Text variant="title">{t('admin.title')}</Text>
      {!code ? (
        <Card tone="surfaceSoft">
          <Text>{t('admin.intro')}</Text>
          <TextField label={t('admin.code')} value={draft} onChange={setDraft} maxLength={200} secret />
          <Button label={t('admin.open')} onPress={open} disabled={draft.length === 0} />
        </Card>
      ) : null}
      {status !== 'idle' ? (
        <StateView
          status={status}
          errorKey={errorKey}
          isEmpty={rows.length === 0}
          emptyText={t('admin.empty')}
          onRetry={code ? () => load(code) : undefined}
        >
          <Text muted>{t('admin.live', { seconds: adminRefreshMs / 1000, time: updatedAt })}</Text>
          {rows.map((r) => {
            const state = adminState(r.booking, r.payment);
            return (
              <Card key={r.id} tone={adminTone[state]}>
                <Text variant="heading">{t(`admin.states.${state}`)}</Text>
                <Text>
                  {t('consultation.booking.summary', {
                    who: t(`consultation.${r.kind}.title`),
                    date: format(kuwaitDay(r.startsAt)),
                    time: kuwaitTime(r.startsAt),
                  })}
                </Text>
                <Text>{t('admin.person', { name: r.name, contact: r.contact })}</Text>
                <Text>{t('admin.amount', { amount: (r.fils / 1000).toFixed(3) })}</Text>
                <Text muted>
                  {t('admin.created', { date: format(kuwaitDay(r.createdAt)), time: kuwaitTime(r.createdAt) })}
                </Text>
                {r.reason ? <Text muted>{t('admin.reason', { reason: r.reason })}</Text> : null}
              </Card>
            );
          })}
        </StateView>
      ) : null}
    </Screen>
  );
}
