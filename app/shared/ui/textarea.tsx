import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const textareaVariants = cva('textarea textarea-bordered w-full', {
  variants: {
    textareaSize: {
      sm: 'textarea-sm text-sm',
      default: 'textarea-md text-base',
      lg: 'textarea-lg text-lg',
      md: 'textarea-md text-base', // Alias for callers that still pass md
    },
    variant: {
      default: '',
      error: 'textarea-error',
      success: 'textarea-success',
    },
  },
  defaultVariants: {
    textareaSize: 'default',
    variant: 'default',
  },
});

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  minRows?: number;
  size?: 'default' | 'sm' | 'lg' | 'md'; // Optional legacy size prop alias
}

/**
 * Textarea - Multi-line text input component
 * Pure daisyUI implementation with Tailwind utilities
 * Supports both textareaSize and size props for backward compatibility
 */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, textareaSize, size, variant, minRows = 3, ...props }, ref) => {
    // Support both textareaSize (preferred) and size (legacy alias)
    const finalSize = textareaSize || size || 'default';

    return (
      <textarea
        className={cn(textareaVariants({ textareaSize: finalSize, variant }), className)}
        ref={ref}
        rows={minRows}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
