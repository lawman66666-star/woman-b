import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTranslation } from '@/lib/i18n';
import { colors, spacing } from '@/lib/theme';

import { Button } from './Button';
import { Text } from './Text';

type StateViewProps = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  isEmpty?: boolean;
  errorKey?: string | null;
  emptyText?: string;
  onRetry?: () => void;
  children: ReactNode;
};

// One way to show loading, empty and error on every screen that reads data.
export function StateView({ status, isEmpty, errorKey, emptyText, onRetry, children }: StateViewProps) {
  const { t } = useTranslation();

  if (status === 'idle' || status === 'loading') {
    return (
      <View style={styles.center} accessibilityLiveRegion="polite">
        <ActivityIndicator size="large" color={colors.text} accessibilityLabel={t('common.loading')} />
        <Text muted center>
          {t('common.loading')}
        </Text>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.center} accessibilityRole="alert">
        <Text variant="heading" center>
          {t('common.errorTitle')}
        </Text>
        <Text center>{t(errorKey ?? 'errors.loadFailed')}</Text>
        {onRetry ? <Button label={t('common.retry')} onPress={onRetry} /> : null}
      </View>
    );
  }

  if (isEmpty) {
    return (
      <View style={styles.center}>
        <Text muted center>
          {emptyText ?? t('common.empty')}
        </Text>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'stretch', gap: spacing.md, padding: spacing.lg },
});
