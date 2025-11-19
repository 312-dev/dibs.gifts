'use client';

import { MantineProvider, CSSVariablesResolver } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { DatesProvider } from '@mantine/dates';
import { useTheme } from '@/lib/utils/theme';
import { useEffect, useState } from 'react';
import { theme } from '../theme/theme';

const resolver: CSSVariablesResolver = (theme) => ({
  variables: {
    '--mantine-font-family-headings': theme.headings.fontFamily,
    '--mantine-font-family-monospace': theme.fontFamilyMonospace,
    '--mantine-font-family': theme.fontFamily,
    '--mantine-line-height': `${theme.lineHeights.md}`,
    '--mantine-font-size-xs': `${theme.fontSizes.xs}`,
    '--mantine-font-size-sm': `${theme.fontSizes.sm}`,
    '--mantine-font-size-md': `${theme.fontSizes.md}`,
    '--mantine-font-size-lg': `${theme.fontSizes.lg}`,
    '--mantine-font-size-xl': `${theme.fontSizes.xl}`,
  },
  light: {
    '--mantine-color-body': theme.white,
    '--mantine-color-text': theme.black,
    '--mantine-color-primary': theme.colors.primary[6],
    '--mantine-color-secondary': theme.colors.gray[5],
  },
  dark: {
    '--mantine-color-body': theme.colors.dark[7],
    '--mantine-color-text': theme.white,
    '--mantine-color-primary': theme.colors.primary[6],
    '--mantine-color-secondary': theme.colors.gray[5],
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
    <MantineProvider
      theme={theme}
      forceColorScheme={mounted ? colorScheme : 'light'}
      cssVariablesResolver={resolver}
    >
      <ModalsProvider>
        <DatesProvider settings={{ locale: 'en' }}>
          <Notifications position="top-right" />
          {children}
        </DatesProvider>
      </ModalsProvider>
    </MantineProvider>
  );
}
