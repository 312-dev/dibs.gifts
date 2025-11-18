"use client";

import { Text as MantineText, TextProps as MantineTextProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';
import * as React from 'react';

export interface TextProps extends Omit<MantineTextProps, 'classNames'> {
  className?: string;
  children?: React.ReactNode;
}

/**
 * Text - Typography component
 * Wrapper around Mantine Text with Tailwind styling
 */
export const Text = ({ className, children, ...props }: TextProps) => (
  <MantineText
    unstyled
    className={cn('text-foreground', className)}
    {...props}
  >
    {children}
  </MantineText>
);
