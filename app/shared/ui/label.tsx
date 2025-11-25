import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export type LabelProps = React.LabelHTMLAttributes<HTMLLabelElement>;

/**
 * Label - Form label component
 * Pure daisyUI implementation - compatible with daisyUI label classes
 */
export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, ...props }, ref) => {
    return (
      <label
        ref={ref}
        className={cn('label text-sm font-medium text-base-content py-1', className)}
        {...props}
      />
    );
  }
);

Label.displayName = 'Label';
