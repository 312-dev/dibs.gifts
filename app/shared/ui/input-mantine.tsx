import * as React from 'react';
import { TextInput as MantineTextInput, TextInputProps as MantineTextInputProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface InputProps extends Omit<MantineTextInputProps, 'size'> {
  size?: 'default' | 'sm' | 'lg';
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, size = 'default', ...props }, ref) => {
    const sizeClasses = {
      default: 'h-10',
      sm: 'h-9 text-sm',
      lg: 'h-11',
    };

    return (
      <MantineTextInput
        ref={ref}
        unstyled
        classNames={{
          input: cn(
            'flex w-full rounded-md border border-base-300 bg-base-100 px-3 py-2',
            'font-sans text-base ring-offset-base-100',
            'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-base-content',
            'placeholder:text-base-content/60',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'md:text-sm',
            sizeClasses[size],
            className
          ),
        }}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
