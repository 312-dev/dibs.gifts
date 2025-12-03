import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';
import { handleCommentEnter } from '@/lib/utils/formKeyHandler';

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
  /**
   * Called when Enter is pressed (for comment-style textareas).
   * When set, Enter submits and Shift+Enter inserts a newline.
   * If not set, Enter inserts a newline as normal.
   */
  onEnterSubmit?: () => void;
}

/**
 * Textarea - Multi-line text input component
 * Pure daisyUI implementation with Tailwind utilities
 * Supports both textareaSize and size props for backward compatibility
 */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, textareaSize, size, variant, minRows = 3, onEnterSubmit, onKeyDown, ...props }, ref) => {
    // Support both textareaSize (preferred) and size (legacy alias)
    const finalSize = textareaSize || size || 'default';

    // Combine onEnterSubmit with any existing onKeyDown
    const handleKeyDown = React.useMemo(() => {
      if (!onEnterSubmit && !onKeyDown) return undefined;

      const enterHandler = onEnterSubmit ? handleCommentEnter(onEnterSubmit) : undefined;

      return (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        enterHandler?.(e);
        onKeyDown?.(e);
      };
    }, [onEnterSubmit, onKeyDown]);

    return (
      <textarea
        className={cn(textareaVariants({ textareaSize: finalSize, variant }), className)}
        ref={ref}
        rows={minRows}
        onKeyDown={handleKeyDown}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
