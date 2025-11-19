"use client";

import * as React from 'react';
import { Checkbox as MantineCheckbox } from '@mantine/core';
import { cn } from '@/lib/utils/cn';
import { Check } from 'lucide-react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, checked, onCheckedChange, onChange, size, ...props }, ref) => {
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
        unstyled
        checked={checked}
        onChange={handleChange}
        classNames={{
          root: 'flex items-center',
          input: cn(
            'peer h-4 w-4 shrink-0 rounded-sm border border-primary',
            'ring-offset-background',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'data-[checked]:bg-primary data-[checked]:text-primary-foreground',
            className
          ),
          icon: 'text-current',
        }}
        icon={({ className }) => <Check className={cn('h-3 w-3', className)} />}
        {...props}
      />
    );
  }
);

Checkbox.displayName = 'Checkbox';
