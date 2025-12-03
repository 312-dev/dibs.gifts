/**
 * Dibgifts Design System - Typography Tokens
 *
 * Typography scale matching the web app's globals.css
 * These values are used for consistent text sizing across platforms.
 */

// Font families
export const fontFamilies = {
  // Body text - Nunito (friendly, readable)
  sans: 'Nunito',
  // Headings - Poppins Bold (modern, impactful)
  heading: 'Poppins',
  // Monospace for code
  mono: 'monospace',
} as const;

// Font weights
export const fontWeights = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
  black: '900',
} as const;

// Font sizes in pixels (converted from rem for mobile use)
// Base font size: 16px (web default)
export const fontSizes = {
  // Helper/caption text
  xs: 13, // 0.8125rem
  // Small text
  sm: 15, // 0.9375rem
  // Base body text
  base: 18, // 1.125rem
  // Large text
  lg: 20, // 1.25rem
  // Heading sizes
  xl: 24, // 1.5rem (h4)
  '2xl': 28, // 1.75rem (h3)
  '3xl': 32, // 2rem (h2)
  '4xl': 40, // 2.5rem (h1)
} as const;

// Line heights (multipliers)
export const lineHeights = {
  none: 1,
  tight: 1.25,
  snug: 1.35,
  normal: 1.45,
  relaxed: 1.5,
  loose: 1.65,
} as const;

// Letter spacing
export const letterSpacing = {
  tighter: -0.05,
  tight: -0.02, // Used for headings
  normal: 0,
  wide: 0.025,
  wider: 0.05,
} as const;

// Predefined text styles
export const textStyles = {
  // Headings
  h1: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes['4xl'],
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.tight,
    letterSpacing: letterSpacing.tight,
  },
  h2: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes['3xl'],
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.snug,
    letterSpacing: letterSpacing.tight,
  },
  h3: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes['2xl'],
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.snug,
    letterSpacing: letterSpacing.tight,
  },
  h4: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.normal,
    letterSpacing: letterSpacing.tight,
  },
  h5: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.normal,
    letterSpacing: letterSpacing.tight,
  },
  h6: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.base,
    fontWeight: fontWeights.bold,
    lineHeight: lineHeights.relaxed,
    letterSpacing: letterSpacing.tight,
  },

  // Body text
  bodyLg: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.normal,
    lineHeight: lineHeights.relaxed,
    letterSpacing: letterSpacing.normal,
  },
  body: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.base,
    fontWeight: fontWeights.normal,
    lineHeight: lineHeights.loose,
    letterSpacing: letterSpacing.normal,
  },
  bodySm: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.normal,
    lineHeight: lineHeights.relaxed,
    letterSpacing: letterSpacing.normal,
  },
  bodyXs: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.normal,
    lineHeight: lineHeights.normal,
    letterSpacing: letterSpacing.normal,
  },

  // Labels and captions
  label: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.medium,
    lineHeight: lineHeights.normal,
    letterSpacing: letterSpacing.normal,
  },
  caption: {
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.normal,
    lineHeight: lineHeights.normal,
    letterSpacing: letterSpacing.normal,
  },

  // Button text
  button: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.base,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.normal,
    letterSpacing: letterSpacing.normal,
  },
  buttonSm: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.sm,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.normal,
    letterSpacing: letterSpacing.normal,
  },
  buttonLg: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.lg,
    fontWeight: fontWeights.semibold,
    lineHeight: lineHeights.normal,
    letterSpacing: letterSpacing.normal,
  },
} as const;

// Export types
export type FontFamily = keyof typeof fontFamilies;
export type FontWeight = keyof typeof fontWeights;
export type FontSize = keyof typeof fontSizes;
export type LineHeight = keyof typeof lineHeights;
export type LetterSpacing = keyof typeof letterSpacing;
export type TextStyle = keyof typeof textStyles;
