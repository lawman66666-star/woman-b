// The only colours the app may use (see docs/PRD.md, "Look").
export const palette = {
  pink: '#F8D7E0', // main colour, period days
  lavender: '#E6DDF5', // expected days
  peach: '#FDE3D3', // symptoms and mood
  mint: '#DDF2EA', // make-up day done
  cream: '#FFF8F0', // background
  plum: '#4A2B45', // text
} as const;

// Names by job, so screens never pick a raw colour.
export const colors = {
  background: palette.cream,
  surface: palette.pink,
  surfaceSoft: palette.lavender,
  accent: palette.peach,
  success: palette.mint,
  text: palette.plum,
  border: palette.plum,
} as const;

export type ColorName = keyof typeof colors;
