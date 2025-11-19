"use client";

/**
 * Dialog compatibility layer
 * Maps shadcn Dialog API to Mantine Modal
 */
import React, { createContext, useContext } from 'react';
import { Modal } from '@mantine/core';
import { ModalHeader, ModalFooter, ModalTitle, ModalDescription } from './modal-mantine';
import { cn } from '@/lib/utils/cn';

// Context to share state between composite components
interface DialogContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DialogContext = createContext<DialogContextValue | undefined>(undefined);

export interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export function Dialog({ open = false, onOpenChange, children }: DialogProps) {
  return (
    <DialogContext.Provider value={{ open, onOpenChange: onOpenChange || (() => {}) }}>
      {children}
    </DialogContext.Provider>
  );
}

export function DialogContent({ children, className }: { children: React.ReactNode; className?: string }) {
  const context = useContext(DialogContext);
  if (!context) throw new Error('DialogContent must be used within Dialog');

  return (
    <Modal
      opened={context.open}
      onClose={() => context.onOpenChange(false)}
      centered
      classNames={{
        content: cn('max-w-2xl', className),
      }}
    >
      {children}
    </Modal>
  );
}

// Re-export Modal components with Dialog naming
export const DialogHeader = ModalHeader;
export const DialogFooter = ModalFooter;
export const DialogTitle = ModalTitle;
export const DialogDescription = ModalDescription;

// Placeholder exports for unused shadcn props (for compatibility)
export const DialogTrigger = ({ children, asChild }: { children: React.ReactNode; asChild?: boolean }) => <>{children}</>;
export const DialogPortal = ({ children }: { children: React.ReactNode }) => <>{children}</>;
export const DialogOverlay = () => null;
export const DialogClose = ({ children, asChild }: { children: React.ReactNode; asChild?: boolean }) => <>{children}</>;
