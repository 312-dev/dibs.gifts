/**
 * Dibgifts Design System - Color Tokens
 *
 * These colors are the single source of truth for the design system.
 * Web uses these directly or converts to OKLch for better perceptual uniformity.
 * Mobile uses hex values directly.
 *
 * Color naming follows DaisyUI semantic naming convention.
 */

// Primary brand colors (Purple theme)
export const colors = {
  // Primary - Main brand color (purple)
  primary: {
    DEFAULT: '#570DF8',
    content: '#FFFFFF',
    focus: '#4506CB',
  },

  // Secondary - Supporting brand color (magenta/pink)
  secondary: {
    DEFAULT: '#F000B8',
    content: '#FFFFFF',
    focus: '#BD0091',
  },

  // Accent - Pastel mint for highlights
  accent: {
    DEFAULT: '#5CC4A8',
    content: '#163B30',
    focus: '#4AAA91',
  },

  // Neutral - For backgrounds and borders
  neutral: {
    DEFAULT: '#3D4451',
    content: '#FFFFFF',
    focus: '#2A2E37',
  },

  // Semantic colors
  info: {
    DEFAULT: '#2563EB',
    content: '#FFFFFF',
    focus: '#1D4ED8',
  },

  success: {
    DEFAULT: '#22C55E',
    content: '#FFFFFF',
    focus: '#16A34A',
  },

  warning: {
    DEFAULT: '#FACC15',
    content: '#1F2937',
    focus: '#EAB308',
  },

  error: {
    DEFAULT: '#DC2626',
    content: '#FFFFFF',
    focus: '#B91C1C',
  },

  // Base colors for light theme
  base: {
    100: '#FFFFFF',
    200: '#F2F2F2',
    300: '#E5E6E6',
    content: '#1F2937',
  },

  // Dark theme base colors
  baseDark: {
    100: '#1D232A',
    200: '#191E24',
    300: '#15191E',
    content: '#A6ADBB',
  },
} as const;

// Light theme palette
export const lightTheme = {
  primary: colors.primary.DEFAULT,
  primaryContent: colors.primary.content,
  primaryFocus: colors.primary.focus,

  secondary: colors.secondary.DEFAULT,
  secondaryContent: colors.secondary.content,
  secondaryFocus: colors.secondary.focus,

  accent: colors.accent.DEFAULT,
  accentContent: colors.accent.content,
  accentFocus: colors.accent.focus,

  neutral: colors.neutral.DEFAULT,
  neutralContent: colors.neutral.content,
  neutralFocus: colors.neutral.focus,

  info: colors.info.DEFAULT,
  infoContent: colors.info.content,
  infoFocus: colors.info.focus,

  success: colors.success.DEFAULT,
  successContent: colors.success.content,
  successFocus: colors.success.focus,

  warning: colors.warning.DEFAULT,
  warningContent: colors.warning.content,
  warningFocus: colors.warning.focus,

  error: colors.error.DEFAULT,
  errorContent: colors.error.content,
  errorFocus: colors.error.focus,

  base100: colors.base[100],
  base200: colors.base[200],
  base300: colors.base[300],
  baseContent: colors.base.content,

  // App-specific colors
  background: '#F5F7FA', // Slightly blue-tinted white
  surface: '#FFFFFF',
  border: '#E5E6E6',
  text: '#1F2937',
  textMuted: '#6B7280',
  textHint: '#9CA3AF',
  textDisabled: '#D1D5DB',

  // Tab bar
  tabIconDefault: '#9CA3AF',
  tabIconSelected: colors.primary.DEFAULT,
  tint: colors.primary.DEFAULT,
} as const;

// Dark theme palette
export const darkTheme = {
  primary: colors.primary.DEFAULT,
  primaryContent: colors.primary.content,
  primaryFocus: colors.primary.focus,

  secondary: colors.secondary.DEFAULT,
  secondaryContent: colors.secondary.content,
  secondaryFocus: colors.secondary.focus,

  accent: '#FFFFFF', // White for dark mode accent
  accentContent: '#1D232A',
  accentFocus: '#E5E6E6',

  neutral: '#2A2E37',
  neutralContent: '#A6ADBB',
  neutralFocus: '#1D232A',

  info: '#3B82F6',
  infoContent: '#FFFFFF',
  infoFocus: '#2563EB',

  success: '#34D399',
  successContent: '#FFFFFF',
  successFocus: '#22C55E',

  warning: '#FCD34D',
  warningContent: '#1F2937',
  warningFocus: '#FACC15',

  error: '#F87171',
  errorContent: '#FFFFFF',
  errorFocus: '#EF4444',

  base100: colors.baseDark[100],
  base200: colors.baseDark[200],
  base300: colors.baseDark[300],
  baseContent: colors.baseDark.content,

  // App-specific colors
  background: '#1D232A',
  surface: '#191E24',
  border: '#2A2E37',
  text: '#A6ADBB',
  textMuted: '#6B7280',
  textHint: '#4B5563',
  textDisabled: '#374151',

  // Tab bar
  tabIconDefault: '#6B7280',
  tabIconSelected: '#FFFFFF',
  tint: '#FFFFFF',
} as const;

// Semantic color aliases for easier use
export const semanticColors = {
  // Status colors
  dibbed: colors.warning.DEFAULT,
  dibbedContent: colors.warning.content,

  purchased: colors.success.DEFAULT,
  purchasedContent: colors.success.content,

  available: colors.info.DEFAULT,
  availableContent: colors.info.content,

  draft: '#9CA3AF', // Gray for drafts
  draftContent: '#FFFFFF',

  // Priority colors
  priorityHigh: colors.error.DEFAULT,
  priorityMedium: colors.warning.DEFAULT,
  priorityLow: colors.success.DEFAULT,

  // Activity colors
  activityDib: '#F59E0B', // Amber
  activityComment: '#3B82F6', // Blue
  activityItem: '#22C55E', // Green
  activityGiftIdea: '#8B5CF6', // Purple
  activityJoin: '#EC4899', // Pink
} as const;

// Export type for theme
export type Theme = typeof lightTheme;
export type ColorKey = keyof typeof colors;
