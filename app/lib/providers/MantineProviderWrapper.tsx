'use client';

import { MantineProvider, createTheme } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import '@mantine/dates/styles.css';

// Use Mantine's default theme with minimal overrides
// Styling is handled by Tailwind via unstyled components + className
const theme = createTheme({
  primaryColor: 'gray',
  primaryShade: 8,
  defaultRadius: 'md',
  fontFamily: 'inherit',
  headings: {
    fontFamily: 'inherit',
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
        <Notifications position="top-right" />
        {children}
      </ModalsProvider>
    </MantineProvider>
  );
}
