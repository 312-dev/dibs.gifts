'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * Tabs - Tab navigation component
 * Built with daisyUI tabs component
 */

interface TabsContextValue {
  value: string;
  onValueChange: (value: string) => void;
}

const TabsContext = React.createContext<TabsContextValue | undefined>(undefined);

export interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ value, onValueChange, children, className }) => {
  return (
    <TabsContext.Provider value={{ value, onValueChange }}>
      <div className={cn('w-full', className)}>{children}</div>
    </TabsContext.Provider>
  );
};

export const TabsList = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('tabs tabs-boxed', className)} role="tablist" {...props} />
  )
);
TabsList.displayName = 'TabsList';

export interface TabsTabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const TabsTab = React.forwardRef<HTMLButtonElement, TabsTabProps>(
  ({ value, className, children, leftIcon, rightIcon, ...props }, ref) => {
    const context = React.useContext(TabsContext);
    if (!context) throw new Error('TabsTab must be used within Tabs');

    const isActive = context.value === value;

    return (
      <button
        ref={ref}
        role="tab"
        className={cn('tab', isActive && 'tab-active', className)}
        onClick={() => context.onValueChange(value)}
        {...props}
      >
        {leftIcon && <span className="inline-flex items-center mr-2">{leftIcon}</span>}
        {children}
        {rightIcon && <span className="inline-flex items-center ml-2">{rightIcon}</span>}
      </button>
    );
  }
);
TabsTab.displayName = 'TabsTab';

export interface TabsPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

export const TabsPanel = React.forwardRef<HTMLDivElement, TabsPanelProps>(
  ({ value, className, children, ...props }, ref) => {
    const context = React.useContext(TabsContext);
    if (!context) throw new Error('TabsPanel must be used within Tabs');

    if (context.value !== value) return null;

    return (
      <div ref={ref} role="tabpanel" className={cn('pt-4', className)} {...props}>
        {children}
      </div>
    );
  }
);
TabsPanel.displayName = 'TabsPanel';

// Compound component pattern for backwards compatibility
Tabs.List = TabsList;
Tabs.Tab = TabsTab;
Tabs.Panel = TabsPanel;
