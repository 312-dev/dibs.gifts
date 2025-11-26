/**
 * Popover component wrapper
 * Built with daisyUI dropdown component
 * Exposes a compound component API
 */

'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface PopoverProps {
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'bottom-end' | 'bottom-start';
  shadow?: string;
  withinPortal?: boolean;
  width?: string | number;
  opened?: boolean;
  onChange?: (opened: boolean) => void;
  className?: string;
}

const positionMap: Record<string, string> = {
  top: 'dropdown-top',
  bottom: 'dropdown-bottom',
  'bottom-start': 'dropdown-bottom dropdown-start',
  'bottom-end': 'dropdown-end',
  left: 'dropdown-left',
  right: 'dropdown-right',
};

export interface PopoverTargetProps {
  children: React.ReactElement;
}

export interface PopoverDropdownProps {
  children: React.ReactNode;
  className?: string;
}

interface PopoverComponent extends React.FC<PopoverProps> {
  Target: React.FC<PopoverTargetProps>;
  Dropdown: React.FC<PopoverDropdownProps>;
}

const PopoverContext = React.createContext<{
  opened: boolean;
  setOpened: (opened: boolean) => void;
}>({
  opened: false,
  setOpened: () => {},
});

export const Popover: PopoverComponent = ({
  children,
  position = 'bottom',
  opened: controlledOpened,
  onChange,
  className,
}) => {
  const [uncontrolledOpened, setUncontrolledOpened] = React.useState(false);
  const popoverRef = React.useRef<HTMLDivElement>(null);

  const opened = controlledOpened !== undefined ? controlledOpened : uncontrolledOpened;
  const setOpened = React.useCallback((newOpened: boolean) => {
    if (onChange) {
      onChange(newOpened);
    } else {
      setUncontrolledOpened(newOpened);
    }
  }, [onChange]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setOpened(false);
      }
    };

    if (opened) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [opened, setOpened]);

  return (
    <PopoverContext.Provider value={{ opened, setOpened }}>
      <div ref={popoverRef} className={cn('dropdown', positionMap[position], opened && 'dropdown-open', className)}>
        {children}
      </div>
    </PopoverContext.Provider>
  );
};

const PopoverTargetComponent: React.FC<PopoverTargetProps> = ({ children }) => {
  const { opened, setOpened } = React.useContext(PopoverContext);

  const handleClick = React.useCallback(() => {
    setOpened(!opened);
  }, [opened, setOpened]);

  return React.cloneElement(children as React.ReactElement<{ onClick?: () => void }>, {
    onClick: handleClick,
  });
};

const PopoverDropdownComponent: React.FC<PopoverDropdownProps> = ({ children, className }) => {
  return (
    <div
      tabIndex={0}
      className={cn(
        'dropdown-content z-50 mt-2 rounded-lg shadow-lg',
        className
      )}
    >
      {children}
    </div>
  );
};

Popover.Target = PopoverTargetComponent;
Popover.Dropdown = PopoverDropdownComponent;
