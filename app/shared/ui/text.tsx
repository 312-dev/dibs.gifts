"use client";

import { Text as MantineText, TextProps as MantineTextProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface TextProps extends Omit<MantineTextProps, 'classNames'> {
  className?: string;
}

/**
 * Text - Typography component
 * Wrapper around Mantine Text with Tailwind styling
 */
export const Text = ({ className, ...props }: TextProps) => (
  <MantineText
    unstyled
    className={cn('text-foreground', className)}
    {...props}
  />
);
