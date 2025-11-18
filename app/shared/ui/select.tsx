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
        unstyled
        comboboxProps={{
          zIndex: 300,
          withinPortal: true,
        }}
        classNames={{
          wrapper: cn('w-full', className),
          input: cn(
            'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2',
            'text-base ring-offset-background',
            'font-[family-name:var(--font-nunito)]',
            'placeholder:text-muted-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'md:text-sm'
          ),
          dropdown: cn(
            'min-w-[8rem] overflow-hidden rounded-md border border-border',
            'bg-popover text-popover-foreground shadow-md',
            'font-[family-name:var(--font-nunito)]',
            'p-1'
          ),
          option: cn(
            'relative flex w-full cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none',
            'transition-colors',
            'font-[family-name:var(--font-nunito)]',
            'hover:bg-accent hover:text-accent-foreground',
            'data-[selected]:bg-accent data-[selected]:text-accent-foreground',
            'data-[disabled]:pointer-events-none data-[disabled]:opacity-50'
          ),
        }}
        rightSection={
          <ChevronDown className="h-4 w-4 opacity-50" />
        }
        {...props}
      />
    );
  }
);

Select.displayName = 'Select';
