/**
 * Loader component
 * Built with daisyUI loading component
 */

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface LoaderProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'spinner' | 'dots' | 'ring' | 'ball' | 'bars' | 'infinity';
  className?: string;
}

const sizeMap = {
  xs: 'loading-xs',
  sm: 'loading-sm',
  md: 'loading-md',
  lg: 'loading-lg',
};

const variantMap = {
  spinner: 'loading-spinner',
  dots: 'loading-dots',
  ring: 'loading-ring',
  ball: 'loading-ball',
  bars: 'loading-bars',
  infinity: 'loading-infinity',
};

export const Loader: React.FC<LoaderProps> = ({
  size = 'md',
  variant = 'spinner',
  className,
}) => {
  return <span className={cn('loading', sizeMap[size], variantMap[variant], className)} />;
};
