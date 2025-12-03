/**
 * Dibgifts Design System - Theme Exports
 *
 * This module exports all design tokens for use in both web and mobile apps.
 */

// Colors
export {
  colors,
  lightTheme,
  darkTheme,
  semanticColors,
  type Theme,
  type ColorKey,
} from './colors.js';

// Typography
export {
  fontFamilies,
  fontWeights,
  fontSizes,
  lineHeights,
  letterSpacing,
  textStyles,
  type FontFamily,
  type FontWeight,
  type FontSize,
  type LineHeight,
  type LetterSpacing,
  type TextStyle,
} from './typography.js';

// Spacing
export {
  spacing,
  borderRadius,
  borderWidth,
  shadows,
  componentSizes,
  zIndex,
  type Spacing,
  type BorderRadius,
  type Shadow,
} from './spacing.js';

// Re-export everything as a single theme object for convenience
import { colors, lightTheme, darkTheme, semanticColors } from './colors.js';
import {
  fontFamilies,
  fontWeights,
  fontSizes,
  lineHeights,
  letterSpacing,
  textStyles,
} from './typography.js';
import {
  spacing,
  borderRadius,
  borderWidth,
  shadows,
  componentSizes,
  zIndex,
} from './spacing.js';

export const theme = {
  colors,
  lightTheme,
  darkTheme,
  semanticColors,
  fontFamilies,
  fontWeights,
  fontSizes,
  lineHeights,
  letterSpacing,
  textStyles,
  spacing,
  borderRadius,
  borderWidth,
  shadows,
  componentSizes,
  zIndex,
} as const;

export type DesignTheme = typeof theme;
