"use client";

/**
 * AlertDialog compatibility layer
 * Maps shadcn AlertDialog API to Mantine Modal with confirmation styling
 */
import React, { createContext, useContext } from 'react';
import { Modal } from '@mantine/core';
import { ModalHeader, ModalFooter, ModalTitle, ModalDescription } from './modal-mantine';
import { Button } from './button';
import { cn } from '@/lib/utils/cn';

// Context to share state between composite components
interface AlertDialogContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AlertDialogContext = createContext<AlertDialogContextValue | undefined>(undefined);

export interface AlertDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export function AlertDialog({ open = false, onOpenChange, children }: AlertDialogProps) {
  return (
    <AlertDialogContext.Provider value={{ open, onOpenChange: onOpenChange || (() => {}) }}>
      {children}
    </AlertDialogContext.Provider>
  );
}

export function AlertDialogContent({ children, className }: { children: React.ReactNode; className?: string }) {
  const context = useContext(AlertDialogContext);
  if (!context) throw new Error('AlertDialogContent must be used within AlertDialog');

  return (
    <Modal
      opened={context.open}
      onClose={() => context.onOpenChange(false)}
      centered
      classNames={{
        content: cn('max-w-md', className),
      }}
    >
      {children}
    </Modal>
  );
}

// Re-export Modal components with AlertDialog naming
export const AlertDialogHeader = ModalHeader;
export const AlertDialogFooter = ModalFooter;
export const AlertDialogTitle = ModalTitle;
export const AlertDialogDescription = ModalDescription;

// AlertDialog specific action buttons
export function AlertDialogAction({
  children,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button onClick={onClick} {...props}>
      {children}
    </Button>
  );
}

export function AlertDialogCancel({
  children,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const context = useContext(AlertDialogContext);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (onClick) onClick(e);
    if (context) context.onOpenChange(false);
  };

  return (
    <Button variant="outline" onClick={handleClick} {...props}>
      {children || 'Cancel'}
    </Button>
  );
}

// Placeholder exports for unused shadcn props (for compatibility)
export const AlertDialogTrigger = ({ children, asChild }: { children: React.ReactNode; asChild?: boolean }) => <>{children}</>;
export const AlertDialogPortal = ({ children }: { children: React.ReactNode }) => <>{children}</>;
export const AlertDialogOverlay = () => null;
