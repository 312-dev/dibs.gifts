'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import {
  Button as MantineButton,
  ButtonProps as MantineButtonProps,
  MantineColor,
} from '@mantine/core';
import { cn } from '@/lib/utils/cn';

// Extend Mantine's ButtonProps to preserve all Mantine features (leftSection, loading, etc.)
// while adding our custom variant names and HTML button attributes
export interface ButtonProps
  extends Omit<MantineButtonProps, 'variant' | 'size'>,
    Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof MantineButtonProps> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';

    // Map custom variants to Mantine variants + color
    const variantConfig: Record<
      NonNullable<ButtonProps['variant']>,
      { variant: MantineButtonProps['variant']; color?: MantineColor; className?: string }
    > = {
      default: {
        variant: 'filled',
        className:
          'border-2 border-primary shadow-[0_4px_0_0_oklch(var(--primary))] transform -translate-y-1 hover:-translate-y-0.5 active:translate-y-0 active:shadow-none',
      },
      destructive: {
        variant: 'filled',
        color: 'red',
        className:
          'border-2 border-red-600 shadow-[0_4px_0_0_rgb(220_38_38)] transform -translate-y-1 hover:-translate-y-0.5 active:translate-y-0 active:shadow-none',
      },
      outline: {
        variant: 'outline',
        className:
          'border-2 transform -translate-y-1 hover:bg-muted hover:border-primary/30 hover:-translate-y-0.5 active:translate-y-0',
      },
      secondary: {
        variant: 'light',
        className: 'bg-secondary hover:bg-secondary/80',
      },
      ghost: {
        variant: 'subtle',
      },
      link: {
        variant: 'subtle',
        className: 'text-primary underline-offset-4 hover:underline hover:bg-transparent',
      },
    };

    // Map custom sizes to Mantine sizes
    const sizeMap: Record<NonNullable<ButtonProps['size']>, MantineButtonProps['size']> = {
      default: 'md',
      sm: 'sm',
      lg: 'lg',
      icon: 'md',
    };

    const config = variantConfig[variant];

    return (
      <MantineButton
        ref={ref}
        component={Comp}
        variant={config.variant}
        color={config.color}
        size={sizeMap[size]}
        className={cn(
          'font-semibold tracking-wide transition-[colors,transform,shadow] duration-150 ease-out',
          'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2',
          size === 'icon' && 'w-10',
          config.className,
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
