'use client';

import * as React from 'react';
import { Checkbox as MantineCheckbox } from '@mantine/core';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  label?: React.ReactNode;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, checked, onCheckedChange, onChange, size: _size, label, ...props }, ref) => {
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (onChange) {
        onChange(event);
      }
      if (onCheckedChange) {
        onCheckedChange(event.target.checked);
      }
    };

    return (
      <MantineCheckbox
        ref={ref}
        checked={checked}
        onChange={handleChange}
        label={label}
        classNames={{
          root: 'flex items-center',
          input: cn(
            'h-4 w-4 shrink-0 cursor-pointer appearance-none rounded-sm border border-input bg-background',
            'ring-offset-background transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'checked:border-primary checked:bg-primary checked:text-primary-foreground',
            className
          ),
          icon: 'text-current pointer-events-none',
          inner: 'relative flex items-center justify-center',
        }}
        icon={({ className }) => <Check className={cn('h-3 w-3', className)} />}
        {...props}
      />
    );
  }
);

Checkbox.displayName = 'Checkbox';
