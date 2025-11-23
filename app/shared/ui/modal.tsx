'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface ModalProps {
  opened: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  centered?: boolean;
  children: React.ReactNode;
  className?: string;
  /** z-index for stacking modals - use higher values for nested modals */
  zIndex?: number;
}

const sizeMap = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
};

export const Modal = React.forwardRef<HTMLDivElement, ModalProps>(
  ({ opened, onClose, title, size = 'md', centered = true, children, className, zIndex }, ref) => {
    React.useEffect(() => {
      if (opened) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
      return () => {
        document.body.style.overflow = '';
      };
    }, [opened]);

    if (!opened) return null;

    return (
      <div className="modal modal-open" style={zIndex ? { zIndex } : undefined}>
        <div
          ref={ref}
          className={cn('modal-box max-h-[80vh] overflow-y-auto', sizeMap[size], className)}
        >
          {title && (
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading text-xl font-bold leading-tight">{title}</h3>
              <button
                onClick={onClose}
                className="btn btn-sm btn-circle btn-ghost"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {children}
        </div>
        <div className="modal-backdrop" onClick={onClose}>
          <button>close</button>
        </div>
      </div>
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
  <h2
    className={cn('font-heading text-xl font-semibold leading-tight tracking-tight', className)}
    {...props}
  />
);
ModalTitle.displayName = 'ModalTitle';

export const ModalDescription = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('text-sm text-base-content/60 leading-relaxed', className)} {...props} />
);
ModalDescription.displayName = 'ModalDescription';
