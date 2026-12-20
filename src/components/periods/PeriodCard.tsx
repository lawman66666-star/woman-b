import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import type { IsoDate } from '@/lib/rules/dates';
import { periodLength, type SavedPeriod } from '@/lib/rules/periods';
import { spacing } from '@/lib/theme';

// One logged period in the list, with an edit button.
export function PeriodCard({ period, today }: { period: SavedPeriod; today: IsoDate }) {
  const { t } = useTranslation();
  const format = useFormatDate();
  const length = periodLength(period, today);
  return (
    <Card tone={period.end ? 'surfaceSoft' : 'surface'}>
      <View style={styles.row}>
        <View style={styles.texts}>
          <Text variant="heading">
            {period.end
              ? t('periods.range', { start: format(period.start), end: format(period.end) })
              : t('periods.ongoing', { date: format(period.start) })}
          </Text>
          <Text muted>{period.end ? t('periods.days', { count: length }) : t('periods.ongoingDays', { count: length })}</Text>
        </View>
        <View style={styles.button}>
          <Button
            label={t('periods.edit')}
            variant="secondary"
            onPress={() => router.push({ pathname: '/period/[id]', params: { id: String(period.id) } })}
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' },
  texts: { flex: 1, minWidth: 160, gap: spacing.xs },
  button: { flexShrink: 0 },
});
