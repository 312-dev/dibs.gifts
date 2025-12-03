/**
 * useThemeColors - Hook for accessing theme-aware colors
 *
 * Returns the current theme's color palette based on the device's color scheme.
 */

import { useColorScheme } from 'react-native';
import Colors, { type ThemeColors } from '../constants/Colors';

/**
 * Get the current theme colors based on device color scheme
 */
export function useThemeColors(): ThemeColors {
  const colorScheme = useColorScheme();
  return Colors[colorScheme ?? 'light'];
}

/**
 * Get a specific color value with theme awareness
 */
export function useThemeColor<K extends keyof ThemeColors>(
  colorKey: K,
  overrides?: { light?: string; dark?: string }
): string {
  const colorScheme = useColorScheme() ?? 'light';

  // If overrides are provided, use them
  if (overrides && overrides[colorScheme]) {
    return overrides[colorScheme]!;
  }

  // Otherwise return from the theme
  return Colors[colorScheme][colorKey];
}

/**
 * Check if the current theme is dark mode
 */
export function useIsDarkMode(): boolean {
  const colorScheme = useColorScheme();
  return colorScheme === 'dark';
}

export default useThemeColors;
