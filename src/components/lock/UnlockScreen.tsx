import { useCallback, useEffect, useRef, useState } from 'react';

import { Button, Card, Screen, Text, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { lockCodeLength, lockWrongTries } from '@/lib/rules/limits';
import { afterWrongCode, noTries, waitLeft, type Tries } from '@/lib/rules/lock';
import { codeMatches, phoneUnlockAvailable, readTries, saveTries, unlockWithPhone } from '@/lib/services/lock';

// The screen in front of the app while it is locked. Wrong codes only make her wait.
export function UnlockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [tries, setTries] = useState<Tries | null>(null);
  const [now, setNow] = useState(Date.now);
  const [phone, setPhone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const asked = useRef(false);

  const tryPhone = useCallback(async () => {
    try {
      const ok = await unlockWithPhone(t('lock.prompt'), t('lock.cancel'));
      if (ok) {
        await saveTries(noTries);
        onUnlocked();
      }
    } catch {
      // She can still type her code.
    }
  }, [t, onUnlocked]);

  useEffect(() => {
    void readTries().then(setTries, () => setTries(noTries));
    void phoneUnlockAvailable().then((ok) => {
      setPhone(ok);
      if (ok && !asked.current) {
        asked.current = true;
        void tryPhone();
      }
    }, () => setPhone(false));
  }, [tryPhone]);

  const left = tries ? waitLeft(tries, now) : 0;
  useEffect(() => {
    if (left <= 0) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [left]);

  async function submit() {
    if (!tries || left > 0 || code.length === 0) return;
    setBusy(true);
    try {
      const right = await codeMatches(code);
      if (right) {
        await saveTries(noTries);
        onUnlocked();
        return;
      }
      const next = afterWrongCode(tries, Date.now());
      await saveTries(next);
      setTries(next);
      setNow(Date.now());
      setWrong(true);
      setCode('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text variant="title">{t('lock.title')}</Text>
      <Text muted>{t('lock.intro')}</Text>
      {left > 0 ? (
        <Card tone="accent">
          <Text variant="heading" accessibilityLiveRegion="polite">
            {t('lock.wait', { count: left })}
          </Text>
          <Text>{t('lock.safe')}</Text>
        </Card>
      ) : (
        <>
          <TextField label={t('lock.code')} value={code} onChange={setCode} maxLength={lockCodeLength.max} secret digits />
          {wrong ? <Text accessibilityLiveRegion="polite">{t('lock.wrong', { count: tries ? lockWrongTries - tries.wrong : 0 })}</Text> : null}
          <Button label={t('lock.open')} loading={busy} disabled={code.length === 0} onPress={submit} />
        </>
      )}
      {phone ? <Button label={t('lock.usePhone')} variant="secondary" onPress={tryPhone} /> : null}
      <Text muted>{phone ? t('lock.forgotPhone') : t('lock.forgotNoPhone')}</Text>
    </Screen>
  );
}
