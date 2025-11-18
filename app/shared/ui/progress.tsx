/**
 * Progress component wrapper
 * Re-exports Mantine Progress for consistent imports
 */

import { Progress as MantineProgress, type ProgressProps } from '@mantine/core';

export const Progress = MantineProgress;
export type { ProgressProps };
