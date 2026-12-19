import type { TextStyle } from 'react-native';

import { fontFamilies } from './fonts';

type TypographyStyle = Required<Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight'>>;

/** Type scale — SPEC §7.3 (size / line height). */
export const typography = {
  display: { fontFamily: fontFamilies.display, fontSize: 32, lineHeight: 40 },
  h1: { fontFamily: fontFamilies.semiBold, fontSize: 24, lineHeight: 32 },
  h2: { fontFamily: fontFamilies.semiBold, fontSize: 20, lineHeight: 28 },
  h3: { fontFamily: fontFamilies.medium, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fontFamilies.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fontFamilies.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fontFamilies.medium, fontSize: 12, lineHeight: 16 },
  /** Large, readable amounts on the pour list while mixing (New sale screen) */
  pour: { fontFamily: fontFamilies.semiBold, fontSize: 22, lineHeight: 28 },
} as const satisfies Record<string, TypographyStyle>;

export type TypographyVariant = keyof typeof typography;
