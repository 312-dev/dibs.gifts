'use client';

import * as React from 'react';
import { Divider as MantineDivider, DividerProps as MantineDividerProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface DividerProps extends Omit<MantineDividerProps, 'orientation'> {
  orientation?: 'horizontal' | 'vertical';
  decorative?: boolean;
}

export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  ({ className, orientation = 'horizontal', decorative: _decorative = true, ...props }, ref) => {
    return (
      <MantineDivider
        ref={ref}
        orientation={orientation}
        unstyled
        className={cn(
          'bg-border shrink-0',
          orientation === 'horizontal' ? 'h-[1px] w-full' : 'h-full w-[1px]',
          className
        )}
        {...props}
      />
    );
  }
);

Divider.displayName = 'Divider';
