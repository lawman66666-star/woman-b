// One spacing scale for the whole app (in points).
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

// Content never grows wider than this on tablets and the web.
export const maxContentWidth = 560;

// Smallest comfortable size for anything she taps.
export const minTouchSize = 48;
