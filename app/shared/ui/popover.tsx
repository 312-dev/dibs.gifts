/**
 * Popover component wrapper
 * Built with daisyUI dropdown component
 * Supports Mantine-compatible compound component API
 */

'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface PopoverProps {
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'bottom-end';
  shadow?: string;
  withinPortal?: boolean;
  opened?: boolean;
  onChange?: (opened: boolean) => void;
}

const positionMap = {
  top: 'dropdown-top',
  bottom: 'dropdown-bottom',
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
}) => {
  const [uncontrolledOpened, setUncontrolledOpened] = React.useState(false);

  const opened = controlledOpened !== undefined ? controlledOpened : uncontrolledOpened;
  const setOpened = React.useCallback((newOpened: boolean) => {
    if (onChange) {
      onChange(newOpened);
    } else {
      setUncontrolledOpened(newOpened);
    }
  }, [onChange]);

  return (
    <PopoverContext.Provider value={{ opened, setOpened }}>
      <div className={cn('dropdown', positionMap[position], opened && 'dropdown-open')}>
        {children}
      </div>
    </PopoverContext.Provider>
  );
};

Popover.Target = ({ children }) => {
  const { setOpened } = React.useContext(PopoverContext);

  const handleClick = React.useCallback(() => {
    setOpened(true);
  }, [setOpened]);

  return React.cloneElement(children, {
    onClick: handleClick,
  });
};

Popover.Dropdown = ({ children, className }) => {
  return (
    <div
      tabIndex={0}
      className={cn(
        'dropdown-content z-[50] mt-2 rounded-lg shadow-lg',
        className
      )}
    >
      {children}
    </div>
  );
};

export type { PopoverProps, PopoverTargetProps, PopoverDropdownProps };
