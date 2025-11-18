'use client';

import * as React from 'react';
import { Button as MantineButton, ButtonProps as MantineButtonProps } from '@mantine/core';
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
  ({ className, variant = 'default', size = 'default', asChild: _asChild, ...props }, ref) => {
    // Map variant to Tailwind classes (Mantine will be unstyled/minimal)
    const variantClasses = {
      default: 'bg-primary text-primary-foreground border-2 border-primary transform -translate-y-1 hover:bg-primary/90 hover:-translate-y-0.5 active:translate-y-0 active:shadow-none',
      destructive: 'bg-destructive text-destructive-foreground border-2 border-destructive transform -translate-y-1 hover:bg-destructive/90 hover:-translate-y-0.5 active:translate-y-0 active:shadow-none',
      outline: 'border-2 border-border bg-transparent transform -translate-y-1 hover:bg-muted hover:border-primary/30 hover:-translate-y-0.5 active:translate-y-0',
      secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
      ghost: 'hover:bg-accent hover:text-accent-foreground',
      link: 'text-primary underline-offset-4 hover:underline',
    };

    const sizeClasses = {
      default: 'h-10 px-4 py-2',
      sm: 'h-9 rounded-md px-3 py-1 text-sm',
      lg: 'h-11 rounded-md px-8',
      icon: 'h-10 w-10',
    };

    return (
      <MantineButton
        ref={ref}
        unstyled
        className={cn(
          'dib-button inline-flex flex-row items-center justify-center gap-2 rounded-lg text-sm font-semibold whitespace-nowrap tracking-wide',
          'ring-offset-background transition-all duration-150',
          'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
          'disabled:pointer-events-none disabled:opacity-50',
          '[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
          '[&_.mantine-Button-inner]:flex [&_.mantine-Button-inner]:w-full',
          '[&_.mantine-Button-label]:flex [&_.mantine-Button-label]:items-center [&_.mantine-Button-label]:gap-2',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
