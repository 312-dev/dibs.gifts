'use client';

import { useState, useEffect } from 'react';

export type Theme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'theme';

/**
 * Gets the current system theme preference
 */
export function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Resolves the actual theme to apply (handles 'system' preference)
 */
export function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme === 'system') {
    return getSystemTheme();
  }
  return theme;
}

/**
 * Gets the stored theme preference from localStorage
 */
export function getStoredTheme(): Theme | null {
  if (typeof window === 'undefined') return null;
  try {
    return (localStorage.getItem(STORAGE_KEY) as Theme) || null;
  } catch {
    return null;
  }
}

/**
 * Stores the theme preference in localStorage
 */
export function setStoredTheme(theme: Theme): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore localStorage errors
  }
}

// Theme colors for browser toolbar
const THEME_COLORS = {
  light: '#422AD5',
  dark: '#605DFF',
};

/**
 * Updates the theme-color meta tag for browser toolbar
 * Uses a data attribute to track our managed meta tag to avoid conflicts with React
 */
function updateThemeColorMeta(resolvedTheme: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;

  const color = THEME_COLORS[resolvedTheme];

  // Look for existing meta tags with theme-color
  const existingMetas = document.querySelectorAll('meta[name="theme-color"]');

  if (existingMetas.length > 0) {
    // Update existing meta tags in place instead of removing them
    // This prevents conflicts with React's DOM management
    existingMetas.forEach((meta) => {
      meta.setAttribute('content', color);
      // Remove media attribute if present so all metas have same color
      meta.removeAttribute('media');
    });
  } else {
    // Only create a new meta tag if none exist
    // Mark it with a data attribute so we know it's ours
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    meta.setAttribute('data-dynamic-theme', 'true');
    document.head.appendChild(meta);
  }
}

/**
 * Applies the theme to the document by setting data-theme attribute
 */
export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;

  const resolvedTheme = resolveTheme(theme);
  document.documentElement.setAttribute('data-theme', resolvedTheme);

  // Also set class for compatibility with other libraries (optional)
  if (resolvedTheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }

  // Update browser toolbar color
  updateThemeColorMeta(resolvedTheme);
}

/**
 * Gets the current theme preference (from storage or defaults to 'system')
 */
export function getCurrentTheme(): Theme {
  return getStoredTheme() || 'system';
}

/**
 * Sets and applies a new theme
 */
export function setTheme(theme: Theme): void {
  setStoredTheme(theme);
  applyTheme(theme);

  // Dispatch custom event so components can react to theme changes
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
  }
}

/**
 * Listens for system theme changes and applies them if user preference is 'system'
 */
export function listenToSystemThemeChanges(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const handler = () => {
    const currentTheme = getCurrentTheme();
    if (currentTheme === 'system') {
      applyTheme('system');
      callback();
    }
  };

  // Modern browsers
  if (mediaQuery.addEventListener) {
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  } else {
    // Fallback for older browsers
    mediaQuery.addListener(handler);
    return () => mediaQuery.removeListener(handler);
  }
}

/**
 * React hook for using theme state
 * Compatible with next-themes API for easy migration
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>('system');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const currentTheme = getCurrentTheme();
    setThemeState(currentTheme);
    setResolvedTheme(resolveTheme(currentTheme));

    // Listen for theme changes
    const handleThemeChange = (e: CustomEvent<{ theme: Theme }>) => {
      setThemeState(e.detail.theme);
      setResolvedTheme(resolveTheme(e.detail.theme));
    };

    window.addEventListener('themechange', handleThemeChange as EventListener);

    // Listen for system theme changes
    const cleanup = listenToSystemThemeChanges(() => {
      const currentTheme = getCurrentTheme();
      setResolvedTheme(resolveTheme(currentTheme));
    });

    return () => {
      window.removeEventListener('themechange', handleThemeChange as EventListener);
      cleanup();
    };
  }, []);

  const setThemeValue = (newTheme: Theme) => {
    setTheme(newTheme);
    setThemeState(newTheme);
    setResolvedTheme(resolveTheme(newTheme));
  };

  return {
    theme,
    setTheme: setThemeValue,
    resolvedTheme,
    systemTheme: getSystemTheme(),
  };
}
