"use client";

import { Tooltip as MantineTooltip, TooltipProps as MantineTooltipProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface TooltipProps extends MantineTooltipProps {
  className?: string;
}

/**
 * Tooltip - Hover tooltip component
 * Wrapper around Mantine Tooltip with Tailwind styling
 */
export const Tooltip = ({ className, ...props }: TooltipProps) => (
  <MantineTooltip
    classNames={{
      tooltip: cn(
        'rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground shadow-md',
        className
      ),
    }}
    {...props}
  />
);
