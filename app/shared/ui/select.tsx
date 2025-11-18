import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options?: Array<{ value: string; label: string; disabled?: boolean }>;
  data?: Array<{ value: string; label: string; disabled?: boolean }>; // Backward compatibility with Mantine API
}

/**
 * Select - Dropdown select component
 * Pure daisyUI implementation with Tailwind utilities
 * Supports both 'options' and 'data' props for backward compatibility
 */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, data, children, ...props }, ref) => {
    // Support both 'options' and 'data' props (data for backward compatibility with Mantine)
    const selectOptions = options || data;

    return (
      <div className="relative w-full">
        <select className={cn('select select-bordered w-full', className)} ref={ref} {...props}>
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
