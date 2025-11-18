'use client';

import { MantineProvider, createTheme } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { DatesProvider } from '@mantine/dates';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

// Theme configuration that inherits CSS variables from globals.css
// This ensures Mantine components use our brand colors and design tokens
const theme = createTheme({
  primaryColor: 'primary',
  defaultRadius: 'lg', // Maps to --radius: 1rem
  fontFamily: 'var(--font-nunito), sans-serif',
  headings: {
    fontFamily: 'var(--font-poppins), sans-serif',
  },
  colors: {
    // Define custom color palette that maps to CSS variables
    // Mantine will use these for color variants (e.g., primary.0 through primary.9)
    primary: [
      'var(--primary)',
      'var(--primary)',
      'var(--primary)',
      'var(--primary)',
      'var(--primary)',
      'var(--primary)',
      'var(--primary)',
      'var(--primary)',
      'var(--primary)',
      'var(--primary)',
    ],
  },
  other: {
    // Store semantic colors for easy access in components
    success: 'var(--success)',
    warning: 'var(--warning)',
    danger: 'var(--danger)',
    info: 'var(--info)',
  },
});

export function MantineProviderWrapper({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>(
    resolvedTheme === 'dark' ? 'dark' : 'light'
  );

  // Use useEffect to detect client-side mounting
  // This pattern is acceptable for preventing hydration mismatches
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setColorScheme(resolvedTheme === 'dark' ? 'dark' : 'light');
  }, [resolvedTheme]);

  // Always render MantineProvider to ensure portals work correctly
  // Use 'light' as default until theme is resolved to prevent hydration mismatch
  return (
    <MantineProvider theme={theme} forceColorScheme={mounted ? colorScheme : 'light'}>
      <ModalsProvider>
        <DatesProvider settings={{ locale: 'en' }}>
          <Notifications position="top-right" />
          {children}
        </DatesProvider>
      </ModalsProvider>
    </MantineProvider>
  );
}
