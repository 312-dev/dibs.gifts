import { cn } from '@/lib/utils/cn';
import * as React from 'react';

export interface TextProps extends React.HTMLAttributes<HTMLElement> {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  variant?: 'default' | 'muted' | 'primary' | 'secondary' | 'accent';
  as?: 'p' | 'span' | 'div' | 'label';
}

const sizeMap = {
  xs: 'text-helper',
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
};

const weightMap = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

const variantMap = {
  default: 'text-base-content',
  muted: 'text-base-content/60',
  primary: 'text-primary',
  secondary: 'text-secondary',
  accent: 'text-accent',
};

/**
 * Text - Typography component
 * Pure Tailwind implementation with Tailwind text utilities
 */
export const Text = React.forwardRef<HTMLElement, TextProps>(
  ({ size = 'md', weight = 'normal', variant = 'default', as = 'p', className, children, ...props }, ref) => {
    const Component = as;
    return (
      <Component
        ref={ref as any}
        className={cn(
          sizeMap[size],
          weightMap[weight],
          variantMap[variant],
          className
        )}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

Text.displayName = 'Text';
