"use client";

import { Stack as MantineStack, StackProps as MantineStackProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface StackProps extends Omit<MantineStackProps, 'classNames'> {
  className?: string;
}

/**
 * Stack - Vertical layout component
 * Wrapper around Mantine Stack with Tailwind styling
 */
export const Stack = ({ className, gap = 'md', ...props }: StackProps) => (
  <MantineStack
    unstyled
    gap={gap}
    className={cn('flex flex-col', className)}
    {...props}
  />
);
