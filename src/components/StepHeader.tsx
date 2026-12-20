import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from '@/lib/i18n';
import { spacing } from '@/lib/theme';

import { Button, Text } from './ui';

// "Step 2 of 3" and a back button, at the top of each first-open screen.
export function StepHeader({ current, total }: { current: number; total: number }) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      {current > 1 ? (
        <View style={styles.back}>
          <Button label={t('onboarding.back')} variant="secondary" onPress={() => router.back()} />
        </View>
      ) : null}
      <Text muted style={styles.step}>
        {t('onboarding.step', { current, total })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  back: { flexShrink: 0 },
  step: { flex: 1 },
});
