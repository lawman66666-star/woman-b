import { router } from 'expo-router';

// Back to the screen before. When the screen was opened from a link with nothing
// before it, go home instead of staying stuck.
// Pages open to everyone (privacy, terms) pass '/welcome' for visitors who have not started.
export function goBack(home: '/' | '/welcome' = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(home);
}
