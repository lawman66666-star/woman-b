import { Pressable, StyleSheet, View } from 'react-native';

import { colors, minTouchSize, radius, spacing } from '@/lib/theme';

import { Text } from './Text';

type StepperProps = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  unit: string; // e.g. "days"
  label: string; // spoken name, e.g. "Usual cycle length"
  disabled?: boolean;
  decreaseLabel: string;
  increaseLabel: string;
  step?: number; // how much one tap changes it
};

// A number she changes with − and + (no keyboard, so no typing mistakes).
export function Stepper({ value, min, max, onChange, unit, label, disabled, decreaseLabel, increaseLabel, step = 1 }: StepperProps) {
  const button = (sign: '−' | '+', next: number, a11y: string, off: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={() => onChange(next)}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, off && styles.off]}
    >
      <Text variant="title" center style={styles.sign}>
        {sign}
      </Text>
    </Pressable>
  );
  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: `${value} ${unit}` }}
      style={[styles.row, disabled && styles.off]}
    >
      {button('−', Math.max(min, value - step), decreaseLabel, disabled || value <= min)}
      <Text variant="heading" center style={styles.value}>
        {value} {unit}
      </Text>
      {button('+', Math.min(max, value + step), increaseLabel, disabled || value >= max)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  button: {
    width: minTouchSize,
    height: minTouchSize,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sign: { lineHeight: 34 },
  pressed: { opacity: 0.75 },
  off: { opacity: 0.4 },
  value: { flex: 1 },
});
