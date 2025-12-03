/**
 * Switch component
 * Built with daisyUI toggle component
 */

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onCheckedChange?: (checked: boolean) => void;
}

const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, onCheckedChange, onChange, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e);
      onCheckedChange?.(e.target.checked);
    };

    return (
      <input
        type="checkbox"
        className={cn('toggle toggle-primary', className)}
        ref={ref}
        onChange={handleChange}
        {...props}
      />
    );
  }
);
Switch.displayName = 'Switch';

export { Switch };
