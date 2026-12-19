import { Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';

/**
 * Font family names — SPEC §7.3.
 * Each weight is registered as its own family so the right file is used on every
 * platform (relying on `fontWeight` alone is unreliable with custom fonts on Android).
 */
export const fontFamilies = {
  display: 'Amiri_700Bold',
  displayRegular: 'Amiri_400Regular',
  regular: 'IBMPlexSansArabic_400Regular',
  medium: 'IBMPlexSansArabic_500Medium',
  semiBold: 'IBMPlexSansArabic_600SemiBold',
  bold: 'IBMPlexSansArabic_700Bold',
} as const;

/** Map passed to `useFonts` in the root layout. Keys must match `fontFamilies` values. */
export const fontAssets = {
  Amiri_400Regular,
  Amiri_700Bold,
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
};
