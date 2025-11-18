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
        color="primary"
        classNames={{
          input: cn(
            'border-input bg-background cursor-pointer',
            'focus:ring-2 focus:ring-ring focus:ring-offset-2',
            className
          ),
        }}
        icon={({ className }) => <Check className={cn('h-3 w-3', className)} />}
        {...props}
      />
    );
  }
);

Checkbox.displayName = 'Checkbox';
