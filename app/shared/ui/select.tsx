'use client';

import * as React from 'react';
import { Select as MantineSelect, SelectProps as MantineSelectProps } from '@mantine/core';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface SelectProps extends Omit<MantineSelectProps, 'data'> {
  data: Array<{ value: string; label: string; disabled?: boolean }>;
}

export const Select = React.forwardRef<HTMLInputElement, SelectProps>(
  ({ className, data, ...props }, ref) => {
    return (
      <MantineSelect
        ref={ref}
        data={data}
        comboboxProps={{
          zIndex: 300,
          withinPortal: true,
        }}
        classNames={{
          wrapper: cn('w-full', className),
          input: cn(
            'border-input bg-background font-sans',
            'placeholder:text-muted-foreground',
            'focus:ring-2 focus:ring-ring focus:ring-offset-2',
            // Consistent readable font size
            'text-base'
          ),
          dropdown: cn(
            'bg-popover text-popover-foreground border-border',
            'font-sans text-base'
          ),
          option: cn(
            'font-sans text-base',
            'data-[combobox-selected]:bg-accent data-[combobox-selected]:text-accent-foreground'
          ),
        }}
        rightSection={<ChevronDown className="h-4 w-4 opacity-50" />}
        {...props}
      />
    );
  }
);

Select.displayName = 'Select';
