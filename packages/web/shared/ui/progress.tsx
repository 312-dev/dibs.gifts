/**
 * Progress component
 * Built with daisyUI progress component
 */

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface ProgressProps extends React.HTMLAttributes<HTMLProgressElement> {
  value?: number;
  max?: number;
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'error';
}

const variantMap = {
  default: '',
  primary: 'progress-primary',
  secondary: 'progress-secondary',
  success: 'progress-success',
  error: 'progress-error',
};

const Progress = React.forwardRef<HTMLProgressElement, ProgressProps>(
  ({ className, value, max = 100, variant = 'primary', ...props }, ref) => {
    return (
      <progress
        ref={ref}
        className={cn('progress w-full', variantMap[variant], className)}
        value={value}
        max={max}
        {...props}
      />
    );
  }
);
Progress.displayName = 'Progress';

export { Progress };
