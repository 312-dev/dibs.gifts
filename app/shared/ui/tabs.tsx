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

interface TabsComponent extends React.FC<TabsProps> {
  List: typeof TabsList;
  Tab: typeof TabsTab;
  Panel: typeof TabsPanel;
}

export const Tabs: TabsComponent = Object.assign(
  ({ value, onValueChange, children, className }: TabsProps) => {
    return (
      <TabsContext.Provider value={{ value, onValueChange }}>
        <div className={cn('w-full', className)}>{children}</div>
      </TabsContext.Provider>
    );
  },
  {
    List: {} as typeof TabsList,
    Tab: {} as typeof TabsTab,
    Panel: {} as typeof TabsPanel,
  }
);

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
        className={cn('tab cursor-pointer', isActive && 'tab-active', className)}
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

// Assign compound components after definition
Tabs.List = TabsList;
Tabs.Tab = TabsTab;
Tabs.Panel = TabsPanel;
