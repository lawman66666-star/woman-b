import { maxContentWidth, spacing } from './spacing';

// Pure size rules for phones and tablets. Kept apart from React so they have tests.
export type SizeClass = 'small' | 'phone' | 'tablet';

export const breakpoints = { small: 360, tablet: 768 } as const;

export function sizeClassFor(width: number): SizeClass {
  if (width < breakpoints.small) return 'small';
  if (width < breakpoints.tablet) return 'phone';
  return 'tablet';
}

export function layoutFor(width: number) {
  const sizeClass = sizeClassFor(width);
  const gutter = sizeClass === 'small' ? spacing.sm : sizeClass === 'tablet' ? spacing.lg : spacing.md;
  return {
    sizeClass,
    isTablet: sizeClass === 'tablet',
    gutter,
    // Two columns of cards on tablets, one on phones.
    columns: sizeClass === 'tablet' ? 2 : 1,
    contentWidth: Math.min(width - gutter * 2, maxContentWidth),
  };
}

export type Layout = ReturnType<typeof layoutFor>;
