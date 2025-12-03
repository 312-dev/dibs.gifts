import * as React from 'react';
import { cn } from '@/lib/utils/cn';

const sizeClasses = {
  xs: 'select-xs text-xs',
  sm: 'select-sm text-sm',
  md: 'text-base',
  lg: 'select-lg text-lg',
};

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  options?: Array<{ value: string; label: string; disabled?: boolean }>;
  data?: Array<{ value: string; label: string; disabled?: boolean }>; // Optional legacy alias for options
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

/**
 * Select - Dropdown select component
 * Pure daisyUI implementation with Tailwind utilities
 * Supports both 'options' and 'data' props for backward compatibility
 */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, data, children, size = 'md', ...props }, ref) => {
    // Support both 'options' and 'data' props (data is the legacy alias)
    const selectOptions = options || data;

    return (
      <div className="relative w-full">
        <select className={cn('select select-bordered w-full', sizeClasses[size], className)} ref={ref} {...props}>
          {selectOptions
            ? selectOptions.map((option) => (
                <option key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </option>
              ))
            : children}
        </select>
      </div>
    );
  }
);

Select.displayName = 'Select';
