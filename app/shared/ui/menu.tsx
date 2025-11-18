'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * Menu - Dropdown menu component
 * Built with daisyUI menu component
 */
export const Menu = React.forwardRef<HTMLUListElement, React.HTMLAttributes<HTMLUListElement>>(
  ({ className, ...props }, ref) => (
    <ul ref={ref} className={cn('menu bg-base-100 rounded-box', className)} {...props} />
  )
);
Menu.displayName = 'Menu';

export const MenuItem = React.forwardRef<HTMLLIElement, React.HTMLAttributes<HTMLLIElement>>(
  ({ className, ...props }, ref) => <li ref={ref} className={className} {...props} />
);
MenuItem.displayName = 'MenuItem';

export const MenuLabel = React.forwardRef<
  HTMLLIElement,
  React.HTMLAttributes<HTMLLIElement>
>(({ className, children, ...props }, ref) => (
  <li ref={ref} className={cn('menu-title', className)} {...props}>
    <span>{children}</span>
  </li>
));
MenuLabel.displayName = 'MenuLabel';

export const MenuDivider = () => <li><hr /></li>;
MenuDivider.displayName = 'MenuDivider';

// For compatibility with old API structure
export const MenuTarget = ({ children }: { children: React.ReactNode }) => <>{children}</>;
MenuTarget.displayName = 'MenuTarget';

export const MenuDropdown = Menu;
MenuDropdown.displayName = 'MenuDropdown';
