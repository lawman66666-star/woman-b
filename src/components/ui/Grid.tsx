import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing, useLayout } from '@/lib/theme';

// Puts items in one column on phones and two on tablets.
export function Grid({ children }: { children: ReactNode }) {
  const { columns } = useLayout();
  const items = Children.toArray(children);
  if (columns === 1) return <View style={styles.stack}>{items}</View>;
  return (
    <View style={styles.row}>
      {items.map((child, i) => (
        <View key={i} style={styles.cell}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cell: { flexGrow: 1, flexBasis: '45%' },
});
