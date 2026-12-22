import { useState } from 'react';

import { Button, Card, ChipGroup, OptionList, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { bookingDays, bookingTimes } from '@/lib/rules/booking';
import { localToday, type IsoDate } from '@/lib/rules/dates';
import { consultation } from '@/lib/rules/limits';

type Specialist = 'doctor' | 'scholar';
type Step = 'closed' | 'choose' | 'pay' | 'done';

// The whole booking path with a stand-in payment page: choose, pay, confirmed.
// Nothing is saved or sent. The real payment company and booking server replace it later.
export function TrialBooking() {
  const { t } = useTranslation();
  const format = useFormatDate();
  const [today] = useState(localToday);
  const [step, setStep] = useState<Step>('closed');
  const [who, setWho] = useState<Specialist | null>(null);
  const [day, setDay] = useState<IsoDate | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const start = () => {
    setWho(null);
    setDay(null);
    setTime(null);
    setFailed(false);
    setStep('choose');
  };

  if (step === 'closed') return <Button label={t('consultation.booking.start')} onPress={start} />;

  const summary =
    who && day && time ? (
      <Text variant="heading">
        {t('consultation.booking.summary', { who: t(`consultation.${who}.title`), date: format(day), time })}
      </Text>
    ) : null;

  if (step === 'pay') {
    return (
      <Card tone="surface">
        <Text variant="heading">{t('consultation.booking.payTitle')}</Text>
        {summary}
        <Text>{t('consultation.booking.amount', consultation)}</Text>
        <Text>{t('consultation.booking.trial')}</Text>
        <Button label={t('consultation.booking.paySuccess')} onPress={() => setStep('done')} />
        <Button
          label={t('consultation.booking.payFail')}
          variant="secondary"
          onPress={() => {
            setFailed(true);
            setStep('choose');
          }}
        />
        <Button label={t('consultation.booking.cancel')} variant="secondary" onPress={() => setStep('choose')} />
      </Card>
    );
  }

  if (step === 'done') {
    return (
      <Card tone="surface">
        <Text variant="heading" accessibilityLiveRegion="polite">
          {t('consultation.booking.doneTitle')}
        </Text>
        {summary}
        <Text>{t('consultation.booking.doneBody')}</Text>
        <Button label={t('consultation.booking.another')} variant="secondary" onPress={start} />
      </Card>
    );
  }

  return (
    <Card tone="surfaceSoft">
      <Text>{t('consultation.booking.trial')}</Text>
      {failed ? <Text accessibilityLiveRegion="polite">{t('consultation.booking.failed')}</Text> : null}
      <Text variant="heading">{t('consultation.booking.who')}</Text>
      <OptionList
        accessibilityLabel={t('consultation.booking.who')}
        options={[
          { value: 'doctor', label: t('consultation.doctor.title') },
          { value: 'scholar', label: t('consultation.scholar.title') },
        ]}
        value={who}
        onChange={setWho}
      />
      <Text variant="heading">{t('consultation.booking.day')}</Text>
      <ChipGroup
        accessibilityLabel={t('consultation.booking.day')}
        options={bookingDays(today).map((value) => ({ value, label: format(value) }))}
        selected={day ? [day] : []}
        onToggle={setDay}
      />
      <Text variant="heading">{t('consultation.booking.time')}</Text>
      <ChipGroup
        accessibilityLabel={t('consultation.booking.time')}
        options={bookingTimes().map((value) => ({ value, label: value }))}
        selected={time ? [time] : []}
        onToggle={setTime}
      />
      <Button
        label={t('consultation.booking.toPay')}
        disabled={!who || !day || !time}
        onPress={() => {
          setFailed(false);
          setStep('pay');
        }}
      />
    </Card>
  );
}
