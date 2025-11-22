import * as React from 'react';
import { Textarea as MantineTextarea, TextareaProps as MantineTextareaProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface TextareaProps extends MantineTextareaProps {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <MantineTextarea
        ref={ref}
        unstyled
        classNames={{
          input: cn(
            'flex min-h-[80px] w-full rounded-md border border-base-300 bg-base-100 px-3 py-2',
            'font-sans text-base ring-offset-base-100',
            'placeholder:text-base-content/60',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'md:text-sm',
            className
          ),
        }}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
