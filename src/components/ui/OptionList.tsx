import { Pressable, StyleSheet, View } from 'react-native';

import { colors, minTouchSize, radius, spacing } from '@/lib/theme';

import { Text } from './Text';

type Option<T extends string> = { value: T; label: string; hint?: string };

type OptionListProps<T extends string> = {
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  accessibilityLabel: string;
};

// Large tappable choices stacked one under another (one can be picked).
export function OptionList<T extends string>({ options, value, onChange, accessibilityLabel }: OptionListProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.list}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityHint={option.hint}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [styles.item, selected && styles.selected, pressed && styles.pressed]}
          >
            <View style={[styles.dot, selected && styles.dotOn]} />
            <View style={styles.texts}>
              <Text variant="heading">{option.label}</Text>
              {option.hint ? <Text muted>{option.hint}</Text> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: minTouchSize + spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  selected: { backgroundColor: colors.surface },
  pressed: { opacity: 0.75 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border },
  dotOn: { borderWidth: 7 },
  texts: { flex: 1, gap: spacing.xs },
});
