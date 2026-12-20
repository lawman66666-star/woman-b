import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppStore } from '@/lib/store';
import { colors } from '@/lib/theme';

import { StateView } from './ui';

// Opens the phone database once at start, and shows loading or a calm error
// (with "try again") until her data is ready.
export function AppGate({ children }: { children: ReactNode }) {
  const status = useAppStore((s) => s.status);
  const loadError = useAppStore((s) => s.loadError);
  const load = useAppStore((s) => s.load);

  useEffect(() => {
    if (status === 'idle') void load();
  }, [status, load]);

  return (
    <View style={styles.root}>
      <StateView status={status} errorKey={loadError} onRetry={load}>
        {children}
      </StateView>
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.background } });
