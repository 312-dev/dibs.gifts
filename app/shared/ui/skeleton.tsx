'use client';

import * as React from 'react';
import { Skeleton as MantineSkeleton, SkeletonProps as MantineSkeletonProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface SkeletonProps extends Omit<MantineSkeletonProps, 'classNames'> {
  className?: string;
}

/**
 * Skeleton - Loading placeholder component
 * Wrapper around Mantine Skeleton with Tailwind styling
 */
export const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, ...props }, ref) => (
    <MantineSkeleton
      ref={ref}
      unstyled
      className={cn('bg-muted animate-pulse rounded-md', className)}
      {...props}
    />
  )
);

Skeleton.displayName = 'Skeleton';
