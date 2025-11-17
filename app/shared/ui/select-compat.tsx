"use client";

/**
 * Select compatibility layer
 * Maps shadcn Select API (composite pattern) to Mantine Select (simple data prop)
 */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { Select as MantineSelect } from '@mantine/core';
import { cn } from '@/lib/utils/cn';
import { ChevronDown } from 'lucide-react';

// Context to share state between composite components
interface SelectContextValue {
  value: string | undefined;
  onValueChange: ((value: string) => void) | undefined;
  data: Array<{ value: string; label: string }>;
  setData: (data: Array<{ value: string; label: string }>) => void;
  disabled?: boolean;
  placeholder?: string;
}

const SelectContext = createContext<SelectContextValue | undefined>(undefined);

export interface SelectProps {
  value?: string;
  onValueChange?: (value: any) => void;
  defaultValue?: string;
  disabled?: boolean;
  children: React.ReactNode;
}

export function Select({ value, onValueChange, defaultValue, disabled, children }: SelectProps) {
  const [data, setData] = useState<Array<{ value: string; label: string }>>([]);
  const [placeholder, setPlaceholder] = useState<string>('');

  return (
    <SelectContext.Provider value={{ value, onValueChange, data, setData, disabled, placeholder }}>
      <div className="relative">{children}</div>
    </SelectContext.Provider>
  );
}

export function SelectTrigger({ children, className, id }: { children?: React.ReactNode; className?: string; id?: string }) {
  const context = useContext(SelectContext);
  if (!context) throw new Error('SelectTrigger must be used within Select');

  return (
    <MantineSelect
      id={id}
      unstyled
      value={context.value}
      onChange={(value) => context.onValueChange?.(value || '')}
      data={context.data}
      disabled={context.disabled}
      placeholder={context.placeholder}
      classNames={{
        input: cn(
          'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2',
          'text-base ring-offset-background',
          'placeholder:text-muted-foreground',
          'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'md:text-sm',
          className
        ),
        dropdown: cn(
          'z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md',
        ),
        option: cn(
          'relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none',
          'hover:bg-accent hover:text-accent-foreground',
          'data-[selected]:bg-accent data-[selected]:text-accent-foreground',
        ),
      }}
      rightSection={<ChevronDown className="h-4 w-4 opacity-50" />}
    />
  );
}

export function SelectValue({ placeholder }: { placeholder?: string }) {
  // This component is just a placeholder - SelectTrigger handles the value display
  return null;
}

export function SelectContent({ children, className }: { children: React.ReactNode; className?: string }) {
  const context = useContext(SelectContext);
  if (!context) throw new Error('SelectContent must be used within Select');

  // Extract data from children (SelectItem components)
  useEffect(() => {
    const items: Array<{ value: string; label: string }> = [];

    React.Children.forEach(children, (child) => {
      if (React.isValidElement(child)) {
        const props = child.props as any;
        if (props.value !== undefined) {
          items.push({
            value: props.value,
            label: typeof props.children === 'string' ? props.children : props.value,
          });
        }
      }
    });

    if (items.length > 0) {
      context.setData(items);
    }
  }, [children]);

  return null;
}

export function SelectItem({ value, children, disabled }: { value: string; children: React.ReactNode; disabled?: boolean }) {
  // Data extraction happens in SelectContent - just return null
  return null;
}

// Placeholder exports for unused components
export const SelectGroup = ({ children }: { children: React.ReactNode }) => <>{children}</>;
export const SelectLabel = ({ children }: { children: React.ReactNode }) => null;
export const SelectSeparator = () => null;
export const SelectScrollUpButton = () => null;
export const SelectScrollDownButton = () => null;
