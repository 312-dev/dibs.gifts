"use client";

import { Group as MantineGroup, GroupProps as MantineGroupProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface GroupProps extends Omit<MantineGroupProps, 'classNames'> {
  className?: string;
}

/**
 * Group - Horizontal layout component
 * Wrapper around Mantine Group with Tailwind styling
 */
export const Group = ({ className, gap = 'md', ...props }: GroupProps) => (
  <MantineGroup
    unstyled
    gap={gap}
    className={cn('flex flex-row items-center', className)}
    {...props}
  />
);
