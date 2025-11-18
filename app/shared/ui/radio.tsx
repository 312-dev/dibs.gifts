"use client";

import { Radio as MantineRadio, RadioProps as MantineRadioProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface RadioProps extends MantineRadioProps {
  className?: string;
}

/**
 * Radio - Radio button component
 * Wrapper around Mantine Radio with custom styling
 */
const RadioComponent = ({ className, ...props }: RadioProps) => (
  <MantineRadio
    color="primary"
    classNames={{
      radio: cn(
        'border-primary cursor-pointer',
        'focus:ring-2 focus:ring-ring focus:ring-offset-2',
        className
      ),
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
