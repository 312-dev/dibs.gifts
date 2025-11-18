import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const inputVariants = cva('input input-bordered w-full', {
  variants: {
    inputSize: {
      sm: 'input-sm text-sm',
      default: 'input-md text-base',
      lg: 'input-lg text-lg',
      md: 'input-md text-base', // Mantine compatibility
    },
    variant: {
      default: '',
      error: 'input-error',
      success: 'input-success',
    },
  },
  defaultVariants: {
    inputSize: 'default',
    variant: 'default',
  },
});

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  size?: 'default' | 'sm' | 'lg' | 'md'; // Backward compatibility with Mantine
}

/**
 * Input - Text input component
 * Pure daisyUI implementation with Tailwind utilities
 * Supports both inputSize and size props for backward compatibility
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, inputSize, size, variant, type, ...props }, ref) => {
    // Support both inputSize (new) and size (Mantine compatibility)
    const finalSize = inputSize || size || 'default';

    return (
      <input
        type={type}
        className={cn(inputVariants({ inputSize: finalSize, variant }), className)}
        ref={ref}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
