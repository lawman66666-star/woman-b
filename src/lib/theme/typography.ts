import { Tajawal_400Regular, Tajawal_700Bold } from '@expo-google-fonts/tajawal';

// Font files loaded once in the root layout.
export const fontFiles = {
  Tajawal_400Regular,
  Tajawal_700Bold,
};

export const fonts = {
  regular: 'Tajawal_400Regular',
  bold: 'Tajawal_700Bold',
} as const;

export const textVariants = {
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 40 },
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 30 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20 },
} as const;

export type TextVariant = keyof typeof textVariants;
