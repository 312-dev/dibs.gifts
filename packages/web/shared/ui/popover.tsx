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
  targetRef: React.MutableRefObject<HTMLElement | null>;
}>({
  opened: false,
  setOpened: () => {},
  targetRef: { current: null },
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
  const targetRef = React.useRef<HTMLElement | null>(null);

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
      // Don't close if clicking on the target (let the target's onClick handle toggle)
      if (targetRef.current && targetRef.current.contains(event.target as Node)) {
        return;
      }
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

  const contextValue = React.useMemo(() => ({ opened, setOpened, targetRef }), [opened, setOpened]);

  return (
    <PopoverContext.Provider value={contextValue}>
      <div ref={popoverRef} className={cn('dropdown', positionMap[position], opened && 'dropdown-open', className)}>
        {children}
      </div>
    </PopoverContext.Provider>
  );
};

const PopoverTargetComponent: React.FC<PopoverTargetProps> = ({ children }) => {
  const { setOpened, targetRef } = React.useContext(PopoverContext);
  const localRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    targetRef.current = localRef.current;
  }, [targetRef]);

  const handleClick = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    setOpened((prev) => {
      if (prev) {
        target.blur();
      }
      return !prev;
    });
  }, [setOpened]);

  const handleMouseDown = React.useCallback((e: React.MouseEvent) => {
    // Prevent the document mousedown listener (handleClickOutside) from firing
    // when clicking the target itself. This prevents a race condition where
    // handleClickOutside closes the popover before handleClick can toggle it.
    e.stopPropagation();
  }, []);

  return React.cloneElement(children as React.ReactElement<{ onClick?: (e: React.MouseEvent) => void; onMouseDown?: (e: React.MouseEvent) => void; ref?: React.Ref<HTMLElement> }>, {
    onClick: handleClick,
    onMouseDown: handleMouseDown,
    ref: localRef,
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
