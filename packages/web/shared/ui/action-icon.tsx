/**
 * ActionIcon component
 * Built with daisyUI button component
 */

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface ActionIconProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

const variantMap = {
  default: 'btn-primary',
  ghost: 'btn-ghost',
  outline: 'btn-outline',
};

const sizeMap = {
  sm: 'btn-sm',
  md: 'btn-md',
  lg: 'btn-lg',
};

export const ActionIcon = React.forwardRef<HTMLButtonElement, ActionIconProps>(
  ({ variant = 'ghost', size = 'md', className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn('btn btn-square', variantMap[variant], sizeMap[size], className)}
        {...props}
      />
    );
  }
);
ActionIcon.displayName = 'ActionIcon';
