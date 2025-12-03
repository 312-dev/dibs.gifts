import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical';
  label?: React.ReactNode;
  labelPosition?: 'left' | 'center' | 'right';
}

/**
 * Divider - Separator component
 * Uses daisyUI divider component with label support
 */
export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  ({ className, orientation = 'horizontal', label, labelPosition = 'center', ...props }, ref) => {
    if (label) {
      // daisyUI divider with label
      return (
        <div
          ref={ref}
          className={cn(
            'divider',
            orientation === 'vertical' && 'divider-horizontal',
            labelPosition === 'left' && 'divider-start',
            labelPosition === 'right' && 'divider-end',
            className
          )}
          {...props}
        >
          {label}
        </div>
      );
    }

    // Simple divider without label
    return (
      <div
        ref={ref}
        className={cn(
          'divider',
          orientation === 'vertical' && 'divider-horizontal',
          className
        )}
        {...props}
      />
    );
  }
);

Divider.displayName = 'Divider';
