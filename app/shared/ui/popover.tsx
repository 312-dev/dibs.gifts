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
  setOpened: (opened: boolean | ((prev: boolean) => boolean)) => void;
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
  const openedRef = React.useRef(opened);
  openedRef.current = opened;

  const setOpened = React.useCallback((newOpened: boolean | ((prev: boolean) => boolean)) => {
    const nextValue = typeof newOpened === 'function' ? newOpened(openedRef.current) : newOpened;
    if (onChange) {
      onChange(nextValue);
    } else {
      setUncontrolledOpened(nextValue);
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

  const contextValue = React.useMemo(() => ({ opened, setOpened }), [opened, setOpened]);

  return (
    <PopoverContext.Provider value={contextValue}>
      <div ref={popoverRef} className={cn('dropdown', positionMap[position], opened && 'dropdown-open', className)}>
        {children}
      </div>
    </PopoverContext.Provider>
  );
};

const PopoverTargetComponent: React.FC<PopoverTargetProps> = ({ children }) => {
  const { setOpened } = React.useContext(PopoverContext);

  const handleClick = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setOpened((prev) => !prev);
  }, [setOpened]);

  return React.cloneElement(children as React.ReactElement<{ onClick?: (e: React.MouseEvent) => void }>, {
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
