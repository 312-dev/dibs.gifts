"use client";

import { Radio as MantineRadio, RadioProps as MantineRadioProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface RadioProps extends MantineRadioProps {
  className?: string;
}

/**
 * Radio - Radio button component
 * Wrapper around Mantine Radio with Tailwind styling
 */
const RadioComponent = ({ className, ...props }: RadioProps) => (
  <MantineRadio
    unstyled
    classNames={{
      root: cn('flex items-center gap-2', className),
      radio: cn(
        'h-4 w-4 rounded-full border border-primary text-primary',
        'ring-offset-background',
        'hover:border-primary/80',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50'
      ),
      label: cn('text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'),
    }}
    {...props}
  />
);

/**
 * RadioGroup - Radio group wrapper
 */
export const RadioGroup = MantineRadio.Group;

/**
 * Export Radio with Group attached
 */
export const Radio = Object.assign(RadioComponent, {
  Group: RadioGroup,
});
