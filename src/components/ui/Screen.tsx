import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, maxContentWidth, spacing, useLayout } from '@/lib/theme';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
};

// Every screen starts with this: cream background, safe edges, and a content
// column that stays readable on small phones, big phones, tablets and the web.
export function Screen({ children, scroll = true, contentStyle }: ScreenProps) {
  const { gutter } = useLayout();
  const padding = { paddingHorizontal: gutter, paddingVertical: spacing.lg };
  const content = <View style={[styles.column, contentStyle]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
      {/* When the keyboard opens, the screen moves up so the field she types in stays visible. */}
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'android' ? 'height' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={[styles.scroll, padding]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {content}
          </ScrollView>
        ) : (
          <View style={[styles.scroll, padding]}>{content}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  column: { width: '100%', maxWidth: maxContentWidth, gap: spacing.md },
});
