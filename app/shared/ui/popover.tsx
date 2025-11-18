/**
 * Popover component wrapper
 * Built with daisyUI dropdown component
 */

'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface PopoverProps {
  children: React.ReactNode;
  content: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

const positionMap = {
  top: 'dropdown-top',
  bottom: 'dropdown-bottom',
  left: 'dropdown-left',
  right: 'dropdown-right',
};

export const Popover: React.FC<PopoverProps> = ({
  children,
  content,
  position = 'bottom',
  className,
}) => {
  return (
    <div className={cn('dropdown', positionMap[position], className)}>
      <div tabIndex={0} role="button">
        {children}
      </div>
      <div tabIndex={0} className="dropdown-content z-[1] card card-compact bg-base-100 shadow">
        <div className="card-body">{content}</div>
      </div>
    </div>
  );
};

// Compatibility exports for old Mantine API
export interface PopoverTargetProps {
  children: React.ReactNode;
}

export interface PopoverDropdownProps {
  children: React.ReactNode;
}

export type { PopoverProps };
