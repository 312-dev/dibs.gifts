/**
 * Loader component wrapper
 * Re-exports Mantine Loader for consistent imports
 */

import { Loader as MantineLoader, type LoaderProps } from '@mantine/core';

export const Loader = MantineLoader;
export type { LoaderProps };
