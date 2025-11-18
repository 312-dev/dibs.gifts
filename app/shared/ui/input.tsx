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
    // Map custom sizes to Mantine sizes
    const sizeMap: Record<NonNullable<InputProps['size']>, MantineTextInputProps['size']> = {
      default: 'md',
      sm: 'sm',
      lg: 'lg',
    };

    return (
      <MantineTextInput
        ref={ref}
        size={sizeMap[size]}
        classNames={{
          wrapper: cn('w-full', className),
          input: cn(
            'border-input bg-background font-sans',
            'placeholder:text-muted-foreground',
            'focus:ring-2 focus:ring-ring focus:ring-offset-2',
            // Consistent readable font sizes
            size === 'sm' && 'text-sm',
            size === 'default' && 'text-base',
            size === 'lg' && 'text-lg'
          ),
          section: cn('text-muted-foreground pointer-events-none'),
        }}
        leftSectionPointerEvents="none"
        rightSectionPointerEvents="none"
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
