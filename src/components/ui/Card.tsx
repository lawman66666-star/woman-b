import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { colors, radius, spacing, type ColorName } from '@/lib/theme';

type CardProps = {
  children: ReactNode;
  tone?: Extract<ColorName, 'surface' | 'surfaceSoft' | 'accent' | 'success'>;
  style?: ViewStyle;
};

// A soft coloured box that groups related things.
export function Card({ children, tone = 'surface', style }: CardProps) {
  return <View style={[styles.card, { backgroundColor: colors[tone] }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
});
