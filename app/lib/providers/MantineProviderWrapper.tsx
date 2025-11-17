'use client';

import { MantineProvider, createTheme } from '@mantine/core';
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

  // Use useEffect to detect client-side mounting
  // This pattern is acceptable for preventing hydration mismatches
  useEffect(() => {
    setMounted(true);
  }, []);

  // Wait for theme to be resolved to avoid hydration mismatch
  if (!mounted) {
    return null;
  }

  return (
    <MantineProvider theme={theme} forceColorScheme={resolvedTheme === 'dark' ? 'dark' : 'light'}>
      <Notifications position="top-right" />
      {children}
    </MantineProvider>
  );
}
