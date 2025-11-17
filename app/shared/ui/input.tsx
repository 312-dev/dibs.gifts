import * as React from 'react';
import {
  TextInput as MantineTextInput,
  TextInputProps as MantineTextInputProps,
} from '@mantine/core';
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
          wrapper: cn('relative'),
          input: cn(
            'flex w-full rounded-md border border-input bg-background py-2',
            props.leftSection ? 'pl-10' : 'pl-3',
            props.rightSection ? 'pr-10' : 'pr-3',
            'text-base ring-offset-background',
            'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
            'placeholder:text-muted-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'md:text-sm',
            sizeClasses[size],
            className
          ),
          section: cn(
            'text-muted-foreground',
            'absolute top-0 bottom-0',
            'flex items-center justify-center',
            'w-10 h-full',
            'pointer-events-none'
          ),
        }}
        leftSectionPointerEvents="none"
        rightSectionPointerEvents="none"
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
