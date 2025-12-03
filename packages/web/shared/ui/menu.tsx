'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * Menu - Dropdown menu component with a compound API
 * Built with daisyUI dropdown primitives
 */

interface MenuContextType {
  opened: boolean;
  close: () => void;
}

const MenuContext = React.createContext<MenuContextType | null>(null);

interface MenuProps {
  children: React.ReactNode;
  position?: 'bottom-start' | 'bottom-end' | 'bottom' | 'top-start' | 'top-end' | 'top' | 'left' | 'right';
  shadow?: string;
  withinPortal?: boolean;
  zIndex?: number;
}

function MenuRoot({ children, position = 'bottom-end' }: MenuProps) {
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const close = React.useCallback(() => {
    // DaisyUI dropdowns are focus-based, so we need to blur the active element
    // and remove focus from the dropdown to close it
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    // Also remove focus from the dropdown itself
    const focusableEl = dropdownRef.current?.querySelector('[tabindex="0"]');
    if (focusableEl instanceof HTMLElement) {
      focusableEl.blur();
    }
  }, []);

  const positionClasses = {
    'bottom-start': 'dropdown-bottom dropdown-start',
    'bottom-end': 'dropdown-bottom dropdown-end',
    'bottom': 'dropdown-bottom',
    'top-start': 'dropdown-top dropdown-start',
    'top-end': 'dropdown-top dropdown-end',
    'top': 'dropdown-top',
    'left': 'dropdown-left',
    'right': 'dropdown-right',
  };

  return (
    <MenuContext.Provider value={{ opened: false, close }}>
      <div ref={dropdownRef} className={cn('dropdown overflow-visible', positionClasses[position])}>
        {children}
      </div>
    </MenuContext.Provider>
  );
}

function MenuTarget({ children }: { children: React.ReactElement }) {
  return (
    <div tabIndex={0} role="button">
      {children}
    </div>
  );
}

function MenuDropdown({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ul
      tabIndex={-1}
      className={cn("dropdown-content menu bg-base-200 rounded-box z-1000 w-52 p-2 shadow-lg border border-base-300", className)}
    >
      {children}
    </ul>
  );
}

interface MenuItemProps extends Omit<React.HTMLAttributes<HTMLLIElement>, 'onClick'> {
  leftSection?: React.ReactNode;
  rightSection?: React.ReactNode;
  color?: string;
  disabled?: boolean;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

function MenuItem({
  children,
  leftSection,
  rightSection,
  color,
  disabled,
  onClick,
  className,
  ...props
}: MenuItemProps) {
  const context = React.useContext(MenuContext);

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (disabled) return;
    onClick?.(event);
    context?.close();
  };

  const colorClasses = color === 'red' ? 'text-error hover:bg-error/10' : '';
  const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed' : '';

  return (
    <li className={className} {...props}>
      <a
        onClick={handleClick}
        className={cn(
          'flex items-center gap-2',
          colorClasses,
          disabledClasses
        )}
      >
        {leftSection && <span className="shrink-0">{leftSection}</span>}
        <span className="flex-1">{children}</span>
        {rightSection && <span className="shrink-0">{rightSection}</span>}
      </a>
    </li>
  );
}

function MenuDivider() {
  // In daisyUI, an empty <li> in a menu automatically renders as a separator line
  return <li />;
}

function MenuLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <li className={cn('menu-title', className)}>
      <span>{children}</span>
    </li>
  );
}

// Main export with compound components
export const Menu = Object.assign(MenuRoot, {
  Target: MenuTarget,
  Dropdown: MenuDropdown,
  Item: MenuItem,
  Divider: MenuDivider,
  Label: MenuLabel,
});

// Named exports for flexibility
export { MenuTarget, MenuDropdown, MenuItem, MenuDivider, MenuLabel };
