/**
 * Color utility functions for theme-aware profile color handling
 * Ensures adequate contrast across light and dark themes
 */

export interface HSL {
  h: number; // Hue: 0-360
  s: number; // Saturation: 0-100
  l: number; // Lightness: 0-100
}

/**
 * Convert hex color to HSL
 * @param hex - Hex color string (e.g., "#ff0000" or "ff0000")
 * @returns HSL object
 */
export function hexToHSL(hex: string): HSL {
  // Remove # if present
  hex = hex.replace(/^#/, '');

  // Parse RGB values
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (diff !== 0) {
    s = l > 0.5 ? diff / (2 - max - min) : diff / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / diff + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / diff + 2) / 6;
        break;
      case b:
        h = ((r - g) / diff + 4) / 6;
        break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

/**
 * Convert HSL to hex color
 * @param h - Hue (0-360)
 * @param s - Saturation (0-100)
 * @param l - Lightness (0-100)
 * @returns Hex color string
 */
export function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    g = 0;
    b = c;
  } else if (h >= 300 && h < 360) {
    r = c;
    g = 0;
    b = x;
  }

  const toHex = (n: number) => {
    const hex = Math.round((n + m) * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Get theme-aware profile color with adjusted lightness for optimal contrast
 * @param hexColor - Original hex color
 * @param isDark - Whether dark mode is active
 * @returns Adjusted color as HSL string
 */
export function getThemeAwareProfileColor(hexColor: string, isDark: boolean): string {
  const hsl = hexToHSL(hexColor);

  if (isDark) {
    // In dark mode, ensure colors are light enough to read
    // Increase lightness for dark colors, keep light colors light
    const adjustedL =
      hsl.l < 50
        ? Math.max(hsl.l + 30, 70) // Lighten dark colors significantly
        : Math.max(hsl.l, 75); // Keep light colors light

    // Slightly reduce saturation in dark mode to reduce eye strain
    const adjustedS = Math.max(hsl.s - 10, 40);

    return `hsl(${hsl.h}, ${adjustedS}%, ${adjustedL}%)`;
  } else {
    // In light mode, ensure colors are dark enough to read
    // Decrease lightness for light colors, keep dark colors dark
    const adjustedL =
      hsl.l > 50
        ? Math.min(hsl.l - 20, 40) // Darken light colors
        : Math.min(hsl.l, 35); // Keep dark colors dark

    // Keep full saturation in light mode for vibrancy
    const adjustedS = Math.min(hsl.s + 10, 90);

    return `hsl(${hsl.h}, ${adjustedS}%, ${adjustedL}%)`;
  }
}

/**
 * Calculate relative luminance of a color (WCAG formula)
 * @param r - Red value (0-255)
 * @param g - Green value (0-255)
 * @param b - Blue value (0-255)
 * @returns Relative luminance (0-1)
 */
function relativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const val = c / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Calculate contrast ratio between two colors (WCAG formula)
 * @param color1 - First hex color
 * @param color2 - Second hex color
 * @returns Contrast ratio (1-21)
 */
export function getContrastRatio(color1: string, color2: string): number {
  const rgb1 = hexToRGB(color1);
  const rgb2 = hexToRGB(color2);

  const lum1 = relativeLuminance(rgb1.r, rgb1.g, rgb1.b);
  const lum2 = relativeLuminance(rgb2.r, rgb2.g, rgb2.b);

  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Convert hex color to RGB
 * @param hex - Hex color string
 * @returns RGB object
 */
export function hexToRGB(hex: string): { r: number; g: number; b: number } {
  hex = hex.replace(/^#/, '');
  return {
    r: parseInt(hex.substring(0, 2), 16),
    g: parseInt(hex.substring(2, 4), 16),
    b: parseInt(hex.substring(4, 6), 16),
  };
}

/**
 * Check if a color meets WCAG AA contrast requirements
 * @param foreground - Foreground hex color
 * @param background - Background hex color
 * @param largeText - Whether text is large (18pt+ or 14pt+ bold)
 * @returns Whether contrast is adequate
 */
export function meetsWCAGContrast(
  foreground: string,
  background: string,
  largeText: boolean = false
): boolean {
  const ratio = getContrastRatio(foreground, background);
  return largeText ? ratio >= 3 : ratio >= 4.5;
}

/**
 * Get theme-aware border color with reduced opacity
 * @param hexColor - Original hex color
 * @param isDark - Whether dark mode is active
 * @returns HSL color string with appropriate opacity
 */
export function getThemeAwareBorderColor(hexColor: string, isDark: boolean): string {
  const hsl = hexToHSL(hexColor);

  if (isDark) {
    // Lighter border in dark mode
    const adjustedL = Math.max(hsl.l + 20, 60);
    return `hsl(${hsl.h}, ${hsl.s}%, ${adjustedL}%)`;
  } else {
    // Slightly darker border in light mode
    const adjustedL = Math.max(hsl.l - 10, 45);
    return `hsl(${hsl.h}, ${hsl.s}%, ${adjustedL}%)`;
  }
}

/**
 * Get contrasting text color (black or white) for a given background color.
 * Uses luminance calculation for optimal readability.
 * @param hexColor - Background hex color
 * @returns '#000000' for light backgrounds, '#ffffff' for dark backgrounds
 */
export function getContrastColor(hexColor: string): '#000000' | '#ffffff' {
  const { r, g, b } = hexToRGB(hexColor);
  // Using perceived luminance formula
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

/**
 * Get theme-aware solid color for banner backgrounds
 * @param hexColor - Original hex color
 * @param isDark - Whether dark mode is active
 * @returns Object with solid color (start and end are the same)
 */
export function getThemeAwareGradient(
  hexColor: string,
  isDark: boolean
): {
  start: string;
  end: string;
} {
  const hsl = hexToHSL(hexColor);

  if (isDark) {
    // Solid color in dark mode
    const solidColor = `hsl(${hsl.h}, ${Math.max(hsl.s - 15, 25)}%, ${Math.min(hsl.l + 15, 30)}%)`;
    return {
      start: solidColor,
      end: solidColor,
    };
  } else {
    // Solid color in light mode
    const solidColor = `hsl(${hsl.h}, ${Math.min(hsl.s + 15, 85)}%, ${Math.max(hsl.l - 25, 80)}%)`;
    return {
      start: solidColor,
      end: solidColor,
    };
  }
}
