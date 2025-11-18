import { cn } from '@/lib/utils/cn';
import React from 'react';

export interface GroupProps extends React.HTMLAttributes<HTMLDivElement> {
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
  wrap?: 'wrap' | 'nowrap';
}

const gapMap = {
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
};

const alignMap = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const justifyMap = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
  around: 'justify-around',
};

/**
 * Group - Horizontal layout component
 * Pure Tailwind implementation with Flexbox
 */
export const Group = React.forwardRef<HTMLDivElement, GroupProps>(
  ({ gap = 'md', align = 'center', justify = 'start', wrap = 'nowrap', className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-row',
          gapMap[gap],
          alignMap[align],
          justifyMap[justify],
          wrap === 'wrap' ? 'flex-wrap' : 'flex-nowrap',
          className
        )}
        {...props}
      />
    );
  }
);

Group.displayName = 'Group';
