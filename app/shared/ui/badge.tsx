import * as React from 'react';
import { Badge as MantineBadge, BadgeProps as MantineBadgeProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface BadgeProps extends Omit<MantineBadgeProps, 'variant'> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success';
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = 'default', children, ...props }, ref) => {
    // Map custom variants to Mantine variant + color
    const variantConfig: Record<
      NonNullable<BadgeProps['variant']>,
      { variant: MantineBadgeProps['variant']; color?: string; className?: string }
    > = {
      default: {
        variant: 'light',
        color: 'primary',
      },
      secondary: {
        variant: 'light',
        className: 'bg-secondary/15 text-secondary-foreground border-secondary/30',
      },
      destructive: {
        variant: 'light',
        color: 'red',
      },
      outline: {
        variant: 'outline',
        className: 'text-foreground border-border',
      },
      success: {
        variant: 'light',
        color: 'green',
      },
    };

    const config = variantConfig[variant];

    return (
      <MantineBadge
        ref={ref}
        variant={config.variant}
        color={config.color}
        className={cn(
          'font-bold uppercase tracking-wider border',
          'focus:ring-ring focus:ring-2 focus:ring-offset-2',
          config.className,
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
