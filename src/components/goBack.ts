import { router } from 'expo-router';

// Back to the screen before. When the screen was opened from a link with nothing
// before it, go home instead of staying stuck.
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
