import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { colors, radius, spacing } from '@/lib/theme';

import { Text } from './Text';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
};

// One button for the whole app. It shows pressed, disabled and loading states.
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityHint,
}: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' ? styles.primary : styles.secondary,
        pressed && styles.pressed,
        inactive && styles.inactive,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <Text variant="heading" center style={styles.label}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    // A raised look: a darker bottom edge and a soft shadow under the button.
    shadowColor: colors.text,
    shadowOpacity: 0.22,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  primary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomWidth: 3 },
  secondary: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderBottomWidth: 3 },
  // Pressed: the button sinks, its edge and shadow get smaller.
  pressed: { transform: [{ translateY: 2 }], borderBottomWidth: 1, shadowOpacity: 0.1, elevation: 1 },
  inactive: { opacity: 0.45 },
  label: { fontSize: 15 },
});
