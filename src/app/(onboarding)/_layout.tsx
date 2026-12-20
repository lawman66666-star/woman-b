import { Stack } from 'expo-router';

import { colors } from '@/lib/theme';

// First-open screens. Shown only until she finishes the first questions.
export const unstable_settings = { initialRouteName: 'welcome' };

export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
