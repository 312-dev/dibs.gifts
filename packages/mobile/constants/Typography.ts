/**
 * Dibgifts Mobile App - Typography System
 *
 * Typography scale and text styles matching the web app design system.
 * Uses Nunito for body text and Poppins for headings.
 */

import { TextStyle, Platform } from 'react-native';

// Font family constants
export const fontFamilies = {
  // Body text - Nunito
  sans: 'Nunito-Regular',
  // Headings - Poppins
  heading: 'Poppins-Bold',
  // Monospace for code
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;

// Font weights - mapped to font family variants
// Note: React Native handles weights differently per platform
export const fontWeights = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

// Font sizes in pixels (matching web)
export const fontSizes = {
  xxs: 11,
  xs: 13,
  sm: 15,
  base: 17,
  lg: 19,
  xl: 22,
  '2xl': 26,
  '3xl': 30,
  '4xl': 36,
  '5xl': 44,
  '6xl': 56,
} as const;

// Line heights as multipliers
export const lineHeights = {
  none: 1,
  tight: 1.25,
  snug: 1.375,
  normal: 1.5,
  relaxed: 1.625,
  loose: 2,
} as const;

// Letter spacing in pixels
export const letterSpacing = {
  tighter: -0.8,
  tight: -0.4,
  normal: 0,
  wide: 0.4,
  wider: 0.8,
  widest: 1.6,
} as const;

// Pre-composed text styles for common use cases
export const textStyles = {
  // Headings
  h1: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes['4xl'],
    lineHeight: fontSizes['4xl'] * lineHeights.tight,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.tight,
  } satisfies TextStyle,

  h2: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes['3xl'],
    lineHeight: fontSizes['3xl'] * lineHeights.tight,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.tight,
  } satisfies TextStyle,

  h3: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes['2xl'],
    lineHeight: fontSizes['2xl'] * lineHeights.snug,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.tight,
  } satisfies TextStyle,

  h4: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.xl,
    lineHeight: fontSizes.xl * lineHeights.snug,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,

  h5: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.lg,
    lineHeight: fontSizes.lg * lineHeights.snug,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,

  h6: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.base,
    lineHeight: fontSizes.base * lineHeights.snug,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,

  // Body text
  body: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.base,
    lineHeight: fontSizes.base * lineHeights.normal,
    fontWeight: fontWeights.normal,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,

  bodyLg: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.lg,
    lineHeight: fontSizes.lg * lineHeights.normal,
    fontWeight: fontWeights.normal,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,

  bodySm: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * lineHeights.normal,
    fontWeight: fontWeights.normal,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,

  bodyXs: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.xs,
    lineHeight: fontSizes.xs * lineHeights.normal,
    fontWeight: fontWeights.normal,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,

  // UI elements
  label: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * lineHeights.snug,
    fontWeight: fontWeights.medium,
    letterSpacing: letterSpacing.wide,
  } satisfies TextStyle,

  caption: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.xs,
    lineHeight: fontSizes.xs * lineHeights.normal,
    fontWeight: fontWeights.normal,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,

  button: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * lineHeights.tight,
    fontWeight: fontWeights.semibold,
    letterSpacing: letterSpacing.wide,
  } satisfies TextStyle,

  buttonLg: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.base,
    lineHeight: fontSizes.base * lineHeights.tight,
    fontWeight: fontWeights.semibold,
    letterSpacing: letterSpacing.wide,
  } satisfies TextStyle,

  buttonSm: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.xs,
    lineHeight: fontSizes.xs * lineHeights.tight,
    fontWeight: fontWeights.semibold,
    letterSpacing: letterSpacing.wide,
  } satisfies TextStyle,

  // Special
  overline: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.xxs,
    lineHeight: fontSizes.xxs * lineHeights.normal,
    fontWeight: fontWeights.semibold,
    letterSpacing: letterSpacing.widest,
    textTransform: 'uppercase',
  } satisfies TextStyle,

  code: {
    fontFamily: fontFamilies.mono,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * lineHeights.normal,
    fontWeight: fontWeights.normal,
    letterSpacing: letterSpacing.normal,
  } satisfies TextStyle,
} as const;

// Export type for text style keys
export type TextStyleKey = keyof typeof textStyles;
export type FontSize = keyof typeof fontSizes;
export type FontWeight = keyof typeof fontWeights;
export type LineHeight = keyof typeof lineHeights;
