import * as React from 'react';
import { Textarea as MantineTextarea, TextareaProps as MantineTextareaProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export type TextareaProps = MantineTextareaProps;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <MantineTextarea
        ref={ref}
        minRows={3}
        classNames={{
          wrapper: cn('w-full', className),
          input: cn(
            'border-input bg-background font-sans',
            'placeholder:text-muted-foreground',
            'focus:ring-2 focus:ring-ring focus:ring-offset-2',
            // Consistent readable font size
            'text-base'
          ),
        }}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
