import { useWindowDimensions } from 'react-native';

import { layoutFor, type Layout } from './responsive';

// Screen size facts that update when the phone turns or the window resizes.
export function useLayout(): Layout & { fontScale: number } {
  const { width, fontScale } = useWindowDimensions();
  return { ...layoutFor(width), fontScale };
}
