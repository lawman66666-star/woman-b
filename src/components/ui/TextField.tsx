import { StyleSheet, TextInput, View } from 'react-native';

import { useLanguage } from '@/lib/i18n';
import { colors, minTouchSize, radius, spacing, textVariants } from '@/lib/theme';

import { Text } from './Text';

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  maxLength: number;
  multiline?: boolean;
  placeholder?: string;
  secret?: boolean; // hides what she types, for the lock code
  digits?: boolean; // shows the number pad
};

// A labelled box to type in. Follows the reading direction.
export function TextField({ label, value, onChange, maxLength, multiline, placeholder, secret, digits }: TextFieldProps) {
  const { isRTL, direction } = useLanguage();
  return (
    <View style={styles.box}>
      <Text variant="heading">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        maxFontSizeMultiplier={2} // same limit as Text
        value={value}
        onChangeText={onChange}
        maxLength={maxLength}
        multiline={multiline}
        placeholder={placeholder}
        secureTextEntry={secret}
        keyboardType={digits ? 'number-pad' : 'default'}
        autoComplete={secret ? 'off' : undefined}
        placeholderTextColor={colors.text}
        style={[
          styles.input,
          textVariants.body,
          multiline && styles.multiline,
          { textAlign: isRTL ? 'right' : 'left', writingDirection: direction },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs },
  input: {
    minHeight: minTouchSize,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    color: colors.text,
    backgroundColor: colors.background,
  },
  multiline: { minHeight: 110, textAlignVertical: 'top' },
});
