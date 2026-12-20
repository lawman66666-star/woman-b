import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { shouldLockOnReturn } from '@/lib/rules/lock';
import { hasCode, lockSupported } from '@/lib/services/lock';
import { useAppStore } from '@/lib/store';
import { colors, spacing } from '@/lib/theme';

import { UnlockScreen } from './UnlockScreen';

// With the lock on: the app opens locked, locks again after 1 minute away,
// and hides its screen while she switches apps.
export function LockGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const enabled = useAppStore((s) => Boolean(s.settings?.lockEnabled)) && lockSupported;
  const [locked, setLocked] = useState(enabled);
  const [covered, setCovered] = useState(false);
  const leftAt = useRef<number | null>(null);

  // A lock with no saved code (should not happen) never keeps her out.
  useEffect(() => {
    if (!enabled) return;
    void hasCode().then((ok) => {
      if (!ok) setLocked(false);
    });
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        if (shouldLockOnReturn(leftAt.current, Date.now())) setLocked(true);
        leftAt.current = null;
        setCovered(false);
      } else {
        leftAt.current ??= Date.now();
        setCovered(true);
      }
    });
    return () => sub.remove();
  }, [enabled]);

  return (
    <View style={styles.root}>
      {children}
      {enabled && locked ? (
        <View style={styles.over}>
          <UnlockScreen onUnlocked={() => setLocked(false)} />
        </View>
      ) : enabled && covered ? (
        <View style={[styles.over, styles.cover]}>
          <Text variant="title">{t('lock.appName')}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  over: { ...StyleSheet.absoluteFill, backgroundColor: colors.background },
  cover: { alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
});
