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
        classNames={{
          wrapper: cn('w-full', className),
          input: cn(
            'flex h-10 w-full items-center justify-between whitespace-nowrap rounded-xl border-2 border-primary/30',
            'bg-primary/5 px-4 py-2.5',
            'text-sm font-semibold text-foreground',
            'placeholder:text-muted-foreground',
            'shadow-[0_4px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.12)]',
            'dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)] dark:hover:shadow-[0_6px_20px_rgba(0,0,0,0.4)]',
            'transition-all duration-300 ease-out',
            'hover:border-primary/50 hover:scale-[1.02] hover:-translate-y-0.5',
            'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 dark:focus:ring-offset-0',
            'active:scale-[0.98]',
            'disabled:cursor-not-allowed disabled:opacity-50'
          ),
          dropdown: cn(
            'z-[60] min-w-[8rem] overflow-hidden rounded-xl border-2 border-primary/30',
            'bg-popover text-popover-foreground',
            'shadow-[0_8px_32px_rgba(0,0,0,0.15)]',
            'dark:shadow-[0_8px_32px_rgba(0,0,0,0.5)]',
            'backdrop-blur-sm',
            'animate-zoom-in'
          ),
          option: cn(
            'relative flex w-full cursor-default select-none items-center rounded-lg py-2.5 pl-3 pr-8 text-sm font-medium outline-none',
            'transition-all duration-150 ease-out',
            'hover:bg-accent/20',
            'hover:text-accent hover:-translate-x-0.5 hover:scale-[1.03]',
            'data-[selected]:bg-primary/15',
            'data-[selected]:text-primary data-[selected]:font-bold',
            'data-[disabled]:pointer-events-none data-[disabled]:opacity-50'
          ),
        }}
        rightSection={
          <ChevronDown className="h-5 w-5 transition-transform duration-300 ease-out" />
        }
        {...props}
      />
    );
  }
);

Select.displayName = 'Select';
