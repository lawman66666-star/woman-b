import { useState } from 'react';

import { goBack } from '@/components/goBack';
import { Button, Card, Screen, StateView, Text, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { lockCodeLength } from '@/lib/rules/limits';
import { checkNewCode, type CodeProblem } from '@/lib/rules/lock';
import { lockSupported, removeCode, saveCode } from '@/lib/services/lock';
import { useAppStore } from '@/lib/store';

// Lock settings: turn the lock on with a code, change the code, or turn it off.
export default function LockScreen() {
  const { t } = useTranslation();
  const status = useAppStore((s) => s.status);
  const enabled = useAppStore((s) => Boolean(s.settings?.lockEnabled));
  const setLockEnabled = useAppStore((s) => s.setLockEnabled);
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState('');
  const [confirm, setConfirm] = useState('');
  const [problem, setProblem] = useState<CodeProblem | 'failed' | null>(null);
  const [done, setDone] = useState<'on' | 'changed' | 'off' | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveNewCode() {
    const problems = checkNewCode(code, confirm);
    if (problems.length > 0) {
      setProblem(problems[0]);
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await saveCode(code); // the code first, so the lock is never on without one
      const wasOn = enabled;
      if (!wasOn) await setLockEnabled(true);
      setDone(wasOn ? 'changed' : 'on');
      setEditing(false);
      setCode('');
      setConfirm('');
    } catch {
      setProblem('failed');
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      await setLockEnabled(false);
      await removeCode();
      setDone('off');
    } catch {
      setProblem('failed');
    } finally {
      setBusy(false);
    }
  }

  const form = (
    <Card tone="surface">
      <TextField label={t('lock.newCode')} value={code} onChange={setCode} maxLength={lockCodeLength.max} secret digits />
      <TextField label={t('lock.confirmCode')} value={confirm} onChange={setConfirm} maxLength={lockCodeLength.max} secret digits />
      {problem ? <Text accessibilityLiveRegion="polite">{t(`lock.problem.${problem}`, lockCodeLength)}</Text> : null}
      <Button label={enabled ? t('lock.saveChange') : t('lock.turnOn')} loading={busy} onPress={saveNewCode} />
      {editing ? <Button label={t('lock.cancel')} variant="secondary" onPress={() => setEditing(false)} /> : null}
    </Card>
  );

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('lock.settingsTitle')}</Text>
      <StateView status={status}>
        <Text muted>{t('lock.settingsIntro')}</Text>
        {!lockSupported ? (
          <Text muted>{t('lock.phoneOnly')}</Text>
        ) : enabled ? (
          <>
            <Card tone="surfaceSoft">
              <Text variant="heading">{t('lock.isOn')}</Text>
              <Text>{t('lock.isOnBody')}</Text>
            </Card>
            {editing ? form : <Button label={t('lock.change')} variant="secondary" onPress={() => setEditing(true)} />}
            <Button label={t('lock.turnOff')} variant="secondary" loading={busy} onPress={turnOff} />
          </>
        ) : (
          <>
            <Text>{t('lock.howTo', lockCodeLength)}</Text>
            {form}
          </>
        )}
        {done ? <Text accessibilityLiveRegion="polite">{t(`lock.done.${done}`)}</Text> : null}
      </StateView>
    </Screen>
  );
}
