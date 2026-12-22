import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { AppGate } from "@/components/AppGate";
import { LockGate } from "@/components/lock/LockGate";
import { ReminderSync } from "@/components/reminders/ReminderSync";
import { LanguageProvider } from "@/lib/i18n";
import { useAppStore } from "@/lib/store";
import { colors, fontFiles } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fontFiles);

  useEffect(() => {
    // Hide the splash once fonts are ready, or if they fail (system font is used then).
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <LanguageProvider>
      <StatusBar style="dark" />
      <AppGate>
        <LockGate>
          <Routes />
        </LockGate>
      </AppGate>
    </LanguageProvider>
  );
}

// Until she finishes the first-open questions, only those screens can be opened.
function Routes() {
  const onboarded = useAppStore((s) => Boolean(s.profile?.onboardedAt));
  return (
    <>
      {onboarded ? <ReminderSync /> : null}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="index" />
          <Stack.Screen name="calendar" />
          <Stack.Screen name="period/[id]" />
          <Stack.Screen name="log/[date]" />
          <Stack.Screen name="pause" />
          <Stack.Screen name="history" />
          <Stack.Screen name="makeup" />
          <Stack.Screen name="reminders" />
          <Stack.Screen name="report" />
          <Stack.Screen name="lock" />
          <Stack.Screen name="backup" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="helper" />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        {/* Open to everyone: the stores link to these pages on the website. */}
        <Stack.Screen name="policy" />
        <Stack.Screen name="terms" />
        <Stack.Screen name="consultation" />
      </Stack>
    </>
  );
}
