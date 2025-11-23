import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';
import { handleInputEnter } from '@/lib/utils/formKeyHandler';

const inputVariants = cva('input input-bordered w-full', {
  variants: {
    inputSize: {
      sm: 'input-sm text-sm',
      default: 'input-md text-base',
      lg: 'input-lg text-lg',
      md: 'input-md text-base', // Alias for callers that still pass md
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
  size?: 'default' | 'sm' | 'lg' | 'md'; // Optional legacy size prop alias
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Called when Enter is pressed. Useful for auto-save forms or modal inputs. */
  onEnterSubmit?: () => void;
}

/**
 * Input - Text input component
 * Pure daisyUI implementation with Tailwind utilities
 * Supports both inputSize and size props for backward compatibility
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, inputSize, size, variant, type, leftIcon, rightIcon, onEnterSubmit, onKeyDown, ...props }, ref) => {
    // Support both inputSize (preferred) and size (legacy alias)
    const finalSize = inputSize || size || 'default';

    // Combine onEnterSubmit with any existing onKeyDown
    const handleKeyDown = React.useMemo(() => {
      if (!onEnterSubmit && !onKeyDown) return undefined;

      const enterHandler = onEnterSubmit ? handleInputEnter(onEnterSubmit) : undefined;

      return (e: React.KeyboardEvent<HTMLInputElement>) => {
        enterHandler?.(e);
        onKeyDown?.(e);
      };
    }, [onEnterSubmit, onKeyDown]);

    if (leftIcon || rightIcon) {
      return (
        <label
          className={cn(
            'input input-bordered flex items-center gap-2 w-full',
            inputVariants({ inputSize: finalSize, variant }),
            className
          )}
        >
          {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
          <input type={type} className="grow bg-transparent" ref={ref} onKeyDown={handleKeyDown} {...props} />
          {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
        </label>
      );
    }

    return (
      <input
        type={type}
        className={cn(inputVariants({ inputSize: finalSize, variant }), className)}
        ref={ref}
        onKeyDown={handleKeyDown}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
