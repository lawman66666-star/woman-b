import { Text as RNText, StyleSheet, type TextProps as RNTextProps } from 'react-native';

import { useLanguage } from '@/lib/i18n';
import { colors, textVariants, type TextVariant } from '@/lib/theme';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  muted?: boolean;
  center?: boolean;
};

// Largest text size the phone may ask for. Big enough to help, small enough to keep words whole.
const MAX_FONT_SCALE = 2;

// All words on screen go through this part, so font, colour and direction stay the same everywhere.
export function Text({ variant = 'body', muted, center, style, ...rest }: TextProps) {
  const { isRTL, direction } = useLanguage();
  // The only place that turns the reading direction into an alignment.
  const align = center ? 'center' : isRTL ? 'right' : 'left';
  return (
    <RNText
      accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : undefined}
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      style={[
        styles.base,
        textVariants[variant],
        { textAlign: align, writingDirection: direction },
        muted && styles.muted,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: { color: colors.text, flexShrink: 1 },
  muted: { opacity: 0.7 },
});
