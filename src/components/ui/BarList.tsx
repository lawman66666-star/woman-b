import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/lib/theme';

import { Text } from './Text';

type Bar = { key: string; label: string; value: number; valueLabel: string };

type BarListProps = { bars: readonly Bar[] };

// A simple chart: for each item a line with its name and number, and under it a bar as long as the number.
// Bars grow from the start side in both languages. Full width, so it fits small phones.
export function BarList({ bars }: BarListProps) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <View style={styles.list}>
      {bars.map((b) => (
        <View key={b.key} style={styles.item} accessible accessibilityLabel={`${b.label}: ${b.valueLabel}`}>
          <View style={styles.row}>
            <Text style={styles.label}>{b.label}</Text>
            <Text variant="heading" style={styles.value}>
              {b.valueLabel}
            </Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${(b.value / max) * 100}%`}]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  item: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  label: { fontSize: 15 },
  track: { height: 18, flexDirection: 'row' },
  // Dark bars, so they stand out on every light card colour.
  bar: { height: '100%', borderRadius: radius.sm, backgroundColor: colors.text },
  value: { fontSize: 15 },
});
