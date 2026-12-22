import { useState } from 'react';

import { Button, Card, ChipGroup, OptionList, StateView, Text, TextField } from '@/components/ui';
import { useFormatDate, useLanguage, useTranslation } from '@/lib/i18n';
import { kindsWithSlots, kuwaitDay, kuwaitTime, slotsByDay, type FreeSlot } from '@/lib/rules/booking';
import type { IsoDate } from '@/lib/rules/dates';
import { consultation } from '@/lib/rules/limits';
import { BookingError, fetchFreeSlots, openPaymentPage, startBooking } from '@/lib/services/consult';

type Load = 'idle' | 'loading' | 'ready' | 'error';

// Choose a specialist and a free time, write a name and one contact, then pay on Tap's page.
// The time is booked only after Tap confirms the money to our server.
export function ConsultBooking() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const format = useFormatDate();
  const [open, setOpen] = useState(false);
  const [load, setLoad] = useState<Load>('idle');
  const [slots, setSlots] = useState<FreeSlot[]>([]);
  const [kind, setKind] = useState<FreeSlot['kind'] | null>(null);
  const [day, setDay] = useState<IsoDate | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSlots = async () => {
    setOpen(true);
    setLoad('loading');
    setSlotId(null);
    try {
      setSlots(await fetchFreeSlots());
      setLoad('ready');
    } catch {
      setLoad('error');
    }
  };

  if (!open) return <Button label={t('consultation.booking.start')} onPress={loadSlots} />;

  const kinds = kindsWithSlots(slots);
  const days = kind ? slotsByDay(slots, kind) : [];
  const times = days.find((d) => d.day === day)?.slots ?? [];
  const chosen = slots.find((s) => s.id === slotId);
  const ready = Boolean(chosen && name.trim().length >= 2 && contact.trim().length >= 5);

  const pay = async () => {
    if (!chosen) return;
    setSending(true);
    setError(null);
    try {
      const url = await startBooking({ slotId: chosen.id, name: name.trim(), contact: contact.trim(), lang: language });
      await openPaymentPage(url);
    } catch (e) {
      const code = e instanceof BookingError ? e.code : 'server';
      setError(`consultation.booking.errors.${code}`);
      if (code === 'taken') await loadSlots();
    } finally {
      setSending(false);
    }
  };

  return (
    <Card tone="surfaceSoft">
      {__DEV__ ? <Text>{t('consultation.booking.trial')}</Text> : null}
      <StateView
        status={load}
        isEmpty={slots.length === 0}
        emptyText={t('consultation.booking.none')}
        errorKey="consultation.booking.errors.offline"
        onRetry={loadSlots}
      >
        <Text variant="heading">{t('consultation.booking.who')}</Text>
        <OptionList
          accessibilityLabel={t('consultation.booking.who')}
          options={kinds.map((value) => ({ value, label: t(`consultation.${value}.title`) }))}
          value={kind}
          onChange={(value) => {
            setKind(value);
            setDay(null);
            setSlotId(null);
          }}
        />
        {kind ? (
          <>
            <Text variant="heading">{t('consultation.booking.day')}</Text>
            <ChipGroup
              accessibilityLabel={t('consultation.booking.day')}
              options={days.map((d) => ({ value: d.day, label: format(d.day) }))}
              selected={day ? [day] : []}
              onToggle={(value) => {
                setDay(value);
                setSlotId(null);
              }}
            />
          </>
        ) : null}
        {day ? (
          <>
            <Text variant="heading">{t('consultation.booking.time')}</Text>
            <ChipGroup
              accessibilityLabel={t('consultation.booking.time')}
              options={times.map((s) => ({ value: s.id, label: kuwaitTime(s.startsAt) }))}
              selected={slotId ? [slotId] : []}
              onToggle={setSlotId}
            />
          </>
        ) : null}
        {chosen ? (
          <>
            <TextField label={t('consultation.booking.name')} value={name} onChange={setName} maxLength={80} />
            <TextField label={t('consultation.booking.contact')} value={contact} onChange={setContact} maxLength={40} />
            <Text muted>{t('consultation.booking.contactHint')}</Text>
            <Text variant="heading">
              {t('consultation.booking.summary', {
                who: t(`consultation.${chosen.kind}.title`),
                date: format(kuwaitDay(chosen.startsAt)),
                time: kuwaitTime(chosen.startsAt),
              })}
            </Text>
            <Text>{t('consultation.booking.amount', consultation)}</Text>
            <Text>{t('consultation.booking.privacy')}</Text>
            {error ? <Text accessibilityLiveRegion="polite">{t(error)}</Text> : null}
            <Button
              label={sending ? t('consultation.booking.sending') : t('consultation.booking.pay', consultation)}
              disabled={!ready || sending}
              onPress={pay}
            />
          </>
        ) : null}
      </StateView>
    </Card>
  );
}
