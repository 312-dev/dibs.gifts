/**
 * Dibgifts Mobile App - Color System
 *
 * Comprehensive color palette matching the web app design system.
 * Colors imported from @dibgifts/shared for consistency.
 */

import { lightTheme, darkTheme, semanticColors } from '@dibgifts/shared';

// Light theme colors
export const light = {
  // Base colors
  text: lightTheme.text,
  textMuted: lightTheme.textMuted,
  textHint: lightTheme.textHint,
  textDisabled: lightTheme.textDisabled,
  background: lightTheme.background,
  surface: lightTheme.surface,
  border: lightTheme.border,

  // Brand colors
  primary: lightTheme.primary,
  primaryContent: lightTheme.primaryContent,
  primaryFocus: lightTheme.primaryFocus,
  secondary: lightTheme.secondary,
  secondaryContent: lightTheme.secondaryContent,
  secondaryFocus: lightTheme.secondaryFocus,
  accent: lightTheme.accent,
  accentContent: lightTheme.accentContent,
  accentFocus: lightTheme.accentFocus,

  // Semantic colors
  info: lightTheme.info,
  infoContent: lightTheme.infoContent,
  infoFocus: lightTheme.infoFocus,
  success: lightTheme.success,
  successContent: lightTheme.successContent,
  successFocus: lightTheme.successFocus,
  warning: lightTheme.warning,
  warningContent: lightTheme.warningContent,
  warningFocus: lightTheme.warningFocus,
  error: lightTheme.error,
  errorContent: lightTheme.errorContent,
  errorFocus: lightTheme.errorFocus,

  // Neutral/base
  neutral: lightTheme.neutral,
  neutralContent: lightTheme.neutralContent,
  neutralFocus: lightTheme.neutralFocus,
  base100: lightTheme.base100,
  base200: lightTheme.base200,
  base300: lightTheme.base300,
  baseContent: lightTheme.baseContent,

  // Tab bar
  tint: lightTheme.tint,
  tabIconDefault: lightTheme.tabIconDefault,
  tabIconSelected: lightTheme.tabIconSelected,

  // Status colors
  dibbed: semanticColors.dibbed,
  dibbedContent: semanticColors.dibbedContent,
  purchased: semanticColors.purchased,
  purchasedContent: semanticColors.purchasedContent,
  available: semanticColors.available,
  availableContent: semanticColors.availableContent,
  draft: semanticColors.draft,
  draftContent: semanticColors.draftContent,

  // Priority colors
  priorityHigh: semanticColors.priorityHigh,
  priorityMedium: semanticColors.priorityMedium,
  priorityLow: semanticColors.priorityLow,

  // Activity colors
  activityDib: semanticColors.activityDib,
  activityComment: semanticColors.activityComment,
  activityItem: semanticColors.activityItem,
  activityGiftIdea: semanticColors.activityGiftIdea,
  activityJoin: semanticColors.activityJoin,

  // Card and component backgrounds
  card: lightTheme.surface,
  cardBorder: lightTheme.border,
  input: lightTheme.surface,
  inputBorder: lightTheme.border,
  inputFocus: lightTheme.primary,

  // Skeleton loading colors
  skeleton: '#e5e7eb',
  skeletonHighlight: '#f3f4f6',
};

// Dark theme colors
export const dark = {
  // Base colors
  text: darkTheme.text,
  textMuted: darkTheme.textMuted,
  textHint: darkTheme.textHint,
  textDisabled: darkTheme.textDisabled,
  background: darkTheme.background,
  surface: darkTheme.surface,
  border: darkTheme.border,

  // Brand colors
  primary: darkTheme.primary,
  primaryContent: darkTheme.primaryContent,
  primaryFocus: darkTheme.primaryFocus,
  secondary: darkTheme.secondary,
  secondaryContent: darkTheme.secondaryContent,
  secondaryFocus: darkTheme.secondaryFocus,
  accent: darkTheme.accent,
  accentContent: darkTheme.accentContent,
  accentFocus: darkTheme.accentFocus,

  // Semantic colors
  info: darkTheme.info,
  infoContent: darkTheme.infoContent,
  infoFocus: darkTheme.infoFocus,
  success: darkTheme.success,
  successContent: darkTheme.successContent,
  successFocus: darkTheme.successFocus,
  warning: darkTheme.warning,
  warningContent: darkTheme.warningContent,
  warningFocus: darkTheme.warningFocus,
  error: darkTheme.error,
  errorContent: darkTheme.errorContent,
  errorFocus: darkTheme.errorFocus,

  // Neutral/base
  neutral: darkTheme.neutral,
  neutralContent: darkTheme.neutralContent,
  neutralFocus: darkTheme.neutralFocus,
  base100: darkTheme.base100,
  base200: darkTheme.base200,
  base300: darkTheme.base300,
  baseContent: darkTheme.baseContent,

  // Tab bar
  tint: darkTheme.tint,
  tabIconDefault: darkTheme.tabIconDefault,
  tabIconSelected: darkTheme.tabIconSelected,

  // Status colors (same in both themes)
  dibbed: semanticColors.dibbed,
  dibbedContent: semanticColors.dibbedContent,
  purchased: semanticColors.purchased,
  purchasedContent: semanticColors.purchasedContent,
  available: semanticColors.available,
  availableContent: semanticColors.availableContent,
  draft: semanticColors.draft,
  draftContent: semanticColors.draftContent,

  // Priority colors (same in both themes)
  priorityHigh: semanticColors.priorityHigh,
  priorityMedium: semanticColors.priorityMedium,
  priorityLow: semanticColors.priorityLow,

  // Activity colors (same in both themes)
  activityDib: semanticColors.activityDib,
  activityComment: semanticColors.activityComment,
  activityItem: semanticColors.activityItem,
  activityGiftIdea: semanticColors.activityGiftIdea,
  activityJoin: semanticColors.activityJoin,

  // Card and component backgrounds
  card: darkTheme.surface,
  cardBorder: darkTheme.border,
  input: darkTheme.surface,
  inputBorder: darkTheme.border,
  inputFocus: darkTheme.primary,

  // Skeleton loading colors
  skeleton: '#374151',
  skeletonHighlight: '#4b5563',
};

// Export both themes
const Colors = {
  light,
  dark,
};

export default Colors;

// Type exports
export type ColorScheme = 'light' | 'dark';

// Theme colors interface with string types for flexibility
export interface ThemeColors {
  // Base colors
  text: string;
  textMuted: string;
  textHint: string;
  textDisabled: string;
  background: string;
  surface: string;
  border: string;

  // Brand colors
  primary: string;
  primaryContent: string;
  primaryFocus: string;
  secondary: string;
  secondaryContent: string;
  secondaryFocus: string;
  accent: string;
  accentContent: string;
  accentFocus: string;

  // Semantic colors
  info: string;
  infoContent: string;
  infoFocus: string;
  success: string;
  successContent: string;
  successFocus: string;
  warning: string;
  warningContent: string;
  warningFocus: string;
  error: string;
  errorContent: string;
  errorFocus: string;

  // Neutral/base
  neutral: string;
  neutralContent: string;
  neutralFocus: string;
  base100: string;
  base200: string;
  base300: string;
  baseContent: string;

  // Tab bar
  tint: string;
  tabIconDefault: string;
  tabIconSelected: string;

  // Status colors
  dibbed: string;
  dibbedContent: string;
  purchased: string;
  purchasedContent: string;
  available: string;
  availableContent: string;
  draft: string;
  draftContent: string;

  // Priority colors
  priorityHigh: string;
  priorityMedium: string;
  priorityLow: string;

  // Activity colors
  activityDib: string;
  activityComment: string;
  activityItem: string;
  activityGiftIdea: string;
  activityJoin: string;

  // Card and component backgrounds
  card: string;
  cardBorder: string;
  input: string;
  inputBorder: string;
  inputFocus: string;

  // Skeleton loading colors
  skeleton: string;
  skeletonHighlight: string;
}
