import { Pressable, StyleSheet, View } from 'react-native';

import { colors, minTouchSize, radius, spacing, type ColorName } from '@/lib/theme';

import { Text } from './Text';

type Chip<T extends string> = { value: T; label: string };

type ChipGroupProps<T extends string> = {
  options: readonly Chip<T>[];
  selected: readonly T[];
  // Tapping a chosen chip again un-chooses it.
  onToggle: (value: T) => void;
  multiple?: boolean;
  accessibilityLabel: string;
  tone?: Extract<ColorName, 'surface' | 'surfaceSoft' | 'accent'>;
};

// Small tappable choices side by side, wrapping onto new lines.
export function ChipGroup<T extends string>({
  options,
  selected,
  onToggle,
  multiple,
  accessibilityLabel,
  tone = 'accent',
}: ChipGroupProps<T>) {
  return (
    <View
      accessibilityRole={multiple ? undefined : 'radiogroup'}
      accessibilityLabel={accessibilityLabel}
      style={styles.wrap}
    >
      {options.map((o) => {
        const on = selected.includes(o.value);
        return (
          <Pressable
            key={o.value}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on, selected: on }}
            onPress={() => onToggle(o.value)}
            style={({ pressed }) => [styles.chip, on && { backgroundColor: colors[tone] }, on && styles.on, pressed && styles.pressed]}
          >
            <Text variant={on ? 'heading' : 'body'} style={styles.label}>
              {on ? `✓ ${o.label}` : o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: minTouchSize,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  on: { borderWidth: 2 },
  pressed: { opacity: 0.75 },
  label: { fontSize: 16 },
});
