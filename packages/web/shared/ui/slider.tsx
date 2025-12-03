/**
 * Slider component
 * Built with daisyUI range component
 */

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  variant?: 'primary' | 'secondary' | 'accent';
}

const variantMap = {
  primary: 'range-primary',
  secondary: 'range-secondary',
  accent: 'range-accent',
};

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ variant = 'primary', className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type="range"
        className={cn('range', variantMap[variant], className)}
        {...props}
      />
    );
  }
);
Slider.displayName = 'Slider';
