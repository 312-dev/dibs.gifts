import * as React from 'react';
import { Badge as MantineBadge, BadgeProps as MantineBadgeProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface BadgeProps extends Omit<MantineBadgeProps, 'variant'> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success';
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = 'default', children, ...props }, ref) => {
    const variantClasses = {
      default: 'bg-primary/15 text-primary border-primary/30',
      secondary: 'bg-secondary/15 text-secondary-foreground border-secondary/30',
      destructive: 'bg-destructive/15 text-destructive border-destructive/30',
      outline: 'text-foreground border-border bg-transparent',
      success: 'bg-success/15 text-success border-success/30',
    };

    return (
      <MantineBadge
        ref={ref}
        unstyled
        className={cn(
          'inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider transition-colors',
          'focus:ring-ring focus:ring-2 focus:ring-offset-2 focus:outline-none',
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
