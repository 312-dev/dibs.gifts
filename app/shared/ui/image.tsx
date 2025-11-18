/**
 * Image component wrapper
 * Re-exports Mantine Image for consistent imports
 */

import { Image as MantineImage, type ImageProps } from '@mantine/core';

export const Image = MantineImage;
export type { ImageProps };
