'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface TooltipProps {
  label: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactElement;
  className?: string;
}

const positionMap = {
  top: 'tooltip-top',
  bottom: 'tooltip-bottom',
  left: 'tooltip-left',
  right: 'tooltip-right',
};

/**
 * Tooltip - Hover tooltip component
 * Built with daisyUI tooltip component
 */
export const Tooltip = ({ label, position = 'top', children, className }: TooltipProps) => {
  return (
    <div className={cn('tooltip', positionMap[position], className)} data-tip={label}>
      {children}
    </div>
  );
};
