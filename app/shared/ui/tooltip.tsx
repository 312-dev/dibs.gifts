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
 * Supports tap-to-show on mobile devices
 */
export const Tooltip = ({ label, position = 'top', children, className }: TooltipProps) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const handleClick = (e: React.MouseEvent) => {
    // Toggle tooltip on click/tap
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  // Close tooltip when clicking outside
  React.useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = () => setIsOpen(false);
    document.addEventListener('click', handleClickOutside);
    // Auto-close after 3 seconds
    const timeout = setTimeout(() => setIsOpen(false), 3000);

    return () => {
      document.removeEventListener('click', handleClickOutside);
      clearTimeout(timeout);
    };
  }, [isOpen]);

  return (
    <span
      className={cn('tooltip inline', positionMap[position], isOpen && 'tooltip-open', className)}
      data-tip={label}
      onClick={handleClick}
    >
      {children}
    </span>
  );
};
