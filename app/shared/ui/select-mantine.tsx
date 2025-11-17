'use client';

import * as React from 'react';
import { Select as MantineSelect, SelectProps as MantineSelectProps } from '@mantine/core';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface SelectProps extends Omit<MantineSelectProps, 'data'> {
  data: Array<{ value: string; label: string }>;
}

export const Select = React.forwardRef<HTMLInputElement, SelectProps>(
  ({ className, data, ...props }, ref) => {
    return (
      <MantineSelect
        ref={ref}
        data={data}
        unstyled
        classNames={{
          input: cn(
            'flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2',
            'text-sm shadow-sm ring-offset-background',
            'placeholder:text-muted-foreground',
            'focus:outline-none focus:ring-1 focus:ring-ring',
            'disabled:cursor-not-allowed disabled:opacity-50',
            className
          ),
          dropdown: cn(
            'z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md',
            'animate-in fade-in-0 zoom-in-95'
          ),
          option: cn(
            'relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none',
            'hover:bg-accent hover:text-accent-foreground',
            'data-[disabled]:pointer-events-none data-[disabled]:opacity-50'
          ),
        }}
        rightSection={<ChevronDown className="h-4 w-4 opacity-50" />}
        {...props}
      />
    );
  }
);

Select.displayName = 'Select';
