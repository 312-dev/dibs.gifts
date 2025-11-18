'use client';

import * as React from 'react';
import { Modal as MantineModal, ModalProps as MantineModalProps } from '@mantine/core';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface ModalProps extends Omit<MantineModalProps, 'opened'> {
  opened: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
}

export const Modal = React.forwardRef<HTMLDivElement, ModalProps>(
  ({ className, title, children, ...props }, _ref) => {
    return (
      <MantineModal
        centered
        padding="lg"
        radius="md"
        withCloseButton
        classNames={{
          overlay: cn('bg-overlay/80'),
          content: cn('bg-background border shadow-lg', className),
          header: cn('flex flex-col space-y-1.5'),
          title: cn('font-heading text-xl font-semibold leading-none tracking-tight'),
          close: cn(
            'opacity-70 transition-opacity',
            'hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2'
          ),
        }}
        title={title}
        closeButtonProps={{
          icon: <X className="h-4 w-4" />,
        }}
        {...props}
      >
        {children}
      </MantineModal>
    );
  }
);

Modal.displayName = 'Modal';

export const ModalHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col space-y-1.5 text-center sm:text-left', className)} {...props} />
);
ModalHeader.displayName = 'ModalHeader';

export const ModalFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)}
    {...props}
  />
);
ModalFooter.displayName = 'ModalFooter';

export const ModalTitle = ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h2 className={cn('font-heading text-xl font-semibold leading-none tracking-tight', className)} {...props} />
);
ModalTitle.displayName = 'ModalTitle';

export const ModalDescription = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('font-sans text-sm text-muted-foreground', className)} {...props} />
);
ModalDescription.displayName = 'ModalDescription';
