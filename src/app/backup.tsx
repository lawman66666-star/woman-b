import { useState } from 'react';

import { goBack } from '@/components/goBack';
import { Button, Card, Screen, StateView, Text, TextField } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { BackupError, checkBackupPassword, type BackupPayload, type BackupProblem, type PasswordProblem } from '@/lib/rules/backupFile';
import { localToday } from '@/lib/rules/dates';
import { backupPasswordLength } from '@/lib/rules/limits';
import { backupSupported, decryptBackup, pickBackupFile, saveBackupFile } from '@/lib/services/backup';
import { useAppStore } from '@/lib/store';

type SaveResult = PasswordProblem | 'saved' | 'failed';
type RestoreResult = BackupProblem | 'restored' | 'failed' | 'noPassword';

// Backup: a file locked with her own password, and restoring from it.
export default function BackupScreen() {
  const { t } = useTranslation();
  const format = useFormatDate();
  const status = useAppStore((s) => s.status);
  const lastBackup = useAppStore((s) => s.settings?.lastBackupDate ?? null);
  const backupPayload = useAppStore((s) => s.backupPayload);
  const markBackupSaved = useAppStore((s) => s.markBackupSaved);
  const restoreBackup = useAppStore((s) => s.restoreBackup);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<SaveResult | null>(null);

  const [fileText, setFileText] = useState<string | null>(null);
  const [openPassword, setOpenPassword] = useState('');
  const [ready, setReady] = useState<BackupPayload | null>(null); // opened, waiting for her "yes"
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);

  async function save() {
    const problem = checkBackupPassword(password, confirm);
    if (problem) {
      setSaveResult(problem);
      return;
    }
    setSaving(true);
    setSaveResult(null);
    try {
      const today = localToday();
      await saveBackupFile(await backupPayload(), password, today, t('backup.title'));
      await markBackupSaved(today);
      setPassword('');
      setConfirm('');
      setSaveResult('saved');
    } catch {
      setSaveResult('failed'); // nothing from her record is logged
    } finally {
      setSaving(false);
    }
  }

  async function pick() {
    setRestoreResult(null);
    setReady(null);
    try {
      setFileText(await pickBackupFile());
    } catch {
      setRestoreResult('failed');
    }
  }

  async function open() {
    if (!fileText) return;
    if (!openPassword) {
      setRestoreResult('noPassword');
      return;
    }
    setRestoring(true);
    setRestoreResult(null);
    try {
      setReady(await decryptBackup(fileText, openPassword));
    } catch (e) {
      setRestoreResult(e instanceof BackupError ? e.reason : 'failed');
    } finally {
      setRestoring(false);
    }
  }

  async function restore() {
    if (!ready) return;
    setRestoring(true);
    try {
      const ok = await restoreBackup(ready);
      setRestoreResult(ok ? 'restored' : 'failed');
      if (ok) {
        setFileText(null);
        setOpenPassword('');
      }
    } catch (e) {
      setRestoreResult(e instanceof BackupError ? e.reason : 'failed');
    } finally {
      setReady(null);
      setRestoring(false);
    }
  }

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('backup.title')}</Text>
      <StateView status={status}>
        <Text muted>{t('backup.intro')}</Text>
        {!backupSupported ? (
          <Text muted>{t('backup.phoneOnly')}</Text>
        ) : (
          <>
            <Card tone="surfaceSoft">
              <Text variant="heading">{t('backup.saveTitle')}</Text>
              <Text>{lastBackup ? t('backup.last', { date: format(lastBackup) }) : t('backup.never')}</Text>
              <Text>{t('backup.passwordHint', backupPasswordLength)}</Text>
              <TextField label={t('backup.password')} value={password} onChange={setPassword} maxLength={backupPasswordLength.max} secret />
              <TextField label={t('backup.confirm')} value={confirm} onChange={setConfirm} maxLength={backupPasswordLength.max} secret />
              <Button label={t('backup.save')} loading={saving} onPress={save} />
              {saveResult ? (
                <Text accessibilityLiveRegion="polite">{t(`backup.saveResult.${saveResult}`, backupPasswordLength)}</Text>
              ) : null}
            </Card>

            <Card tone="surface">
              <Text variant="heading">{t('backup.restoreTitle')}</Text>
              <Text>{t('backup.restoreHint')}</Text>
              <Button label={fileText ? t('backup.pickAgain') : t('backup.pick')} variant="secondary" onPress={pick} />
              {fileText && !ready ? (
                <>
                  <Text>{t('backup.picked')}</Text>
                  <TextField label={t('backup.password')} value={openPassword} onChange={setOpenPassword} maxLength={backupPasswordLength.max} secret />
                  <Button label={t('backup.open')} loading={restoring} onPress={open} />
                </>
              ) : null}
              {ready ? (
                <Card tone="accent">
                  <Text variant="heading">{t('backup.warnTitle')}</Text>
                  <Text>{t('backup.warnBody', { date: format(localToday(new Date(ready.createdAt))) })}</Text>
                  <Text>{t('backup.warnKept')}</Text>
                  <Button label={t('backup.warnOk')} loading={restoring} onPress={restore} />
                  <Button label={t('backup.cancel')} variant="secondary" onPress={() => setReady(null)} />
                </Card>
              ) : null}
              {restoreResult ? (
                <Text accessibilityLiveRegion="polite">{t(`backup.restoreResult.${restoreResult}`)}</Text>
              ) : null}
            </Card>
          </>
        )}
      </StateView>
    </Screen>
  );
}
