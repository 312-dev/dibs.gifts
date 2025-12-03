'use client';

import { Sun, Moon, Monitor } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { getCurrentTheme, setTheme as applyTheme, listenToSystemThemeChanges, type Theme } from '@/lib/utils/theme';

interface ThemeToggleProps {
  value?: Theme;
  onChange?: (theme: Theme) => void;
  className?: string;
}

export function ThemeToggle({ value, onChange, className = '' }: ThemeToggleProps) {
  const [mounted, setMounted] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<Theme>('system');

  // Initialize theme state
  useEffect(() => {
    setMounted(true);
    const storedTheme = value || getCurrentTheme();
    setCurrentTheme(storedTheme);
  }, [value]);

  // Listen to theme changes from other sources
  useEffect(() => {
    const handleThemeChange = (e: CustomEvent<{ theme: Theme }>) => {
      if (!value) {
        // Only update if uncontrolled
        setCurrentTheme(e.detail.theme);
      }
    };

    window.addEventListener('themechange', handleThemeChange as EventListener);
    return () => window.removeEventListener('themechange', handleThemeChange as EventListener);
  }, [value]);

  // Listen to system theme changes
  useEffect(() => {
    if (!mounted) return;
    return listenToSystemThemeChanges(() => {
      // Force re-render when system theme changes and we're in system mode
      if (currentTheme === 'system') {
        setCurrentTheme('system');
      }
    });
  }, [mounted, currentTheme]);

  // Sync controlled value changes
  useEffect(() => {
    if (value && mounted) {
      setCurrentTheme(value);
      applyTheme(value);
    }
  }, [value, mounted]);

  const handleThemeChange = useCallback((newTheme: Theme) => {
    if (onChange) {
      onChange(newTheme);
    } else {
      applyTheme(newTheme);
      setCurrentTheme(newTheme);
    }
  }, [onChange]);

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="bg-base-200/20 h-10 w-full animate-pulse rounded-lg" />
      </div>
    );
  }

  const options = [
    { value: 'light', icon: Sun, label: 'Light' },
    { value: 'dark', icon: Moon, label: 'Dark' },
    { value: 'system', icon: Monitor, label: 'System' },
  ] as const;

  return (
    <div className={className}>
      <div className="bg-base-200/20 inline-flex rounded-lg border p-1">
        {options.map((option) => {
          const Icon = option.icon;
          const isActive = currentTheme === option.value;

          return (
            <button
              key={option.value}
              onClick={() => handleThemeChange(option.value)}
              className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-base-100 text-base-content shadow-sm'
                  : 'text-base-content/60 hover:text-base-content hover:bg-base-200/50'
              } `}
              aria-label={`Switch to ${option.label.toLowerCase()} theme`}
              aria-pressed={isActive}
            >
              <Icon className="h-4 w-4" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
      <p className="text-base-content/60 mt-2 text-xs">
        {currentTheme === 'system'
          ? 'Theme will match your system preferences'
          : `Using ${currentTheme} theme`}
      </p>
    </div>
  );
}
