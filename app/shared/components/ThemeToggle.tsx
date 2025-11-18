'use client';

import { useTheme } from 'next-themes';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ThemeToggleProps {
  value?: 'light' | 'dark' | 'system';
  onChange?: (theme: 'light' | 'dark' | 'system') => void;
  className?: string;
}

export function ThemeToggle({ value, onChange, className = '' }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Use controlled value if provided, otherwise use next-themes state
  const currentTheme = value || theme || 'system';

  // Sync the next-themes state with the controlled value when it loads
  useEffect(() => {
    if (value && theme !== value && mounted) {
      setTheme(value);
    }
  }, [value, theme, setTheme, mounted]);

  // This pattern is acceptable for preventing hydration mismatches
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    if (onChange) {
      onChange(newTheme);
    } else {
      setTheme(newTheme);
    }
  };

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="bg-muted/20 h-10 w-full animate-pulse rounded-lg" />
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
      <div className="bg-muted/20 inline-flex rounded-lg border p-1">
        {options.map((option) => {
          const Icon = option.icon;
          const isActive = currentTheme === option.value;

          return (
            <button
              key={option.value}
              onClick={() => handleThemeChange(option.value)}
              className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors transition-shadow ${
                isActive
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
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
      <p className="text-muted-foreground mt-2 text-xs">
        {currentTheme === 'system'
          ? 'Theme will match your system preferences'
          : `Using ${currentTheme} theme`}
      </p>
    </div>
  );
}
