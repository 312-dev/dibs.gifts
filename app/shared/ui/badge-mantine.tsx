import * as React from 'react';
import { Badge as MantineBadge, BadgeProps as MantineBadgeProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface BadgeProps extends Omit<MantineBadgeProps, 'variant'> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success';
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = 'default', children, ...props }, ref) => {
    const variantClasses = {
      default: 'border-transparent bg-primary text-primary-content hover:bg-primary/80',
      secondary: 'border-transparent bg-secondary text-secondary-content hover:bg-secondary/80',
      destructive:
        'border-transparent bg-error text-error-content hover:bg-error/80',
      outline: 'text-base-content',
      success: 'border-transparent bg-success text-success-content hover:bg-success/80',
    };

    return (
      <MantineBadge
        ref={ref}
        unstyled
        className={cn(
          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
          variantClasses[variant],
          className
        )}
        {...props}
      >
        {children}
      </MantineBadge>
    );
  }
);

Badge.displayName = 'Badge';
