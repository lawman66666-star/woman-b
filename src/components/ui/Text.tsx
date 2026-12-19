import { Text as RNText, StyleSheet, type TextProps as RNTextProps } from 'react-native';

import { colors, textVariants, type TextVariant } from '@/lib/theme';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  muted?: boolean;
  center?: boolean;
};

// All words on screen go through this part, so font and colour stay the same everywhere.
export function Text({ variant = 'body', muted, center, style, ...rest }: TextProps) {
  return (
    <RNText
      accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : undefined}
      style={[
        styles.base,
        textVariants[variant],
        muted && styles.muted,
        center && styles.center,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: { color: colors.text, textAlign: 'auto', writingDirection: 'auto' },
  muted: { opacity: 0.7 },
  center: { textAlign: 'center' },
});
