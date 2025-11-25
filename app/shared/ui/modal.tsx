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
    const contentRef = React.useRef<HTMLDivElement>(null);
    const thumbRef = React.useRef<HTMLDivElement>(null);
    const trackRef = React.useRef<HTMLDivElement>(null);
    const [hasOverflow, setHasOverflow] = React.useState(false);
    const rafRef = React.useRef<number | null>(null);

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

    // Update thumb position directly via DOM for smooth performance
    const updateThumbPosition = React.useCallback(() => {
      const el = contentRef.current;
      const thumb = thumbRef.current;
      const track = trackRef.current;
      if (!el || !thumb || !track) return;

      const trackHeight = track.clientHeight;
      const thumbHeight = Math.max((el.clientHeight / el.scrollHeight) * trackHeight, 30);
      const scrollableHeight = el.scrollHeight - el.clientHeight;
      const scrollProgress = scrollableHeight > 0 ? el.scrollTop / scrollableHeight : 0;
      const thumbTop = scrollProgress * (trackHeight - thumbHeight);

      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translateY(${thumbTop}px)`;
    }, []);

    // Check for overflow and set up scrollbar
    const checkOverflow = React.useCallback(() => {
      const el = contentRef.current;
      if (!el) return;

      const overflow = el.scrollHeight > el.clientHeight;
      setHasOverflow(overflow);

      if (overflow) {
        // Use RAF to ensure DOM is ready
        requestAnimationFrame(updateThumbPosition);
      }
    }, [updateThumbPosition]);

    // Scroll handler using RAF for smooth updates
    const handleScroll = React.useCallback(() => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(updateThumbPosition);
    }, [updateThumbPosition]);

    React.useEffect(() => {
      if (!opened) return;

      const el = contentRef.current;
      if (!el) return;

      // Initial check
      checkOverflow();

      // Update on scroll - use passive for better performance
      el.addEventListener('scroll', handleScroll, { passive: true });

      // Update on resize or content changes
      const resizeObserver = new ResizeObserver(checkOverflow);
      resizeObserver.observe(el);

      return () => {
        el.removeEventListener('scroll', handleScroll);
        resizeObserver.disconnect();
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
        }
      };
    }, [opened, checkOverflow, handleScroll]);

    if (!opened) return null;

    return (
      <div className="modal modal-open px-4" style={zIndex ? { zIndex } : undefined}>
        <div className={cn('modal-box relative max-h-[80vh] overflow-hidden p-0 w-full', sizeMap[size], className)}>
          {/* Custom scrollbar track - always visible */}
          {hasOverflow && (
            <div
              ref={trackRef}
              className="absolute right-1 top-1 bottom-1 w-2 rounded-full bg-base-300 z-10 pointer-events-none"
              aria-hidden="true"
            >
              {/* Scrollbar thumb - using transform for GPU acceleration */}
              <div
                ref={thumbRef}
                className="absolute right-0 w-2 rounded-full bg-primary will-change-transform"
                style={{ top: 0 }}
              />
            </div>
          )}
          {/* Scrollable content */}
          <div
            ref={(node) => {
              contentRef.current = node;
              if (typeof ref === 'function') ref(node);
              else if (ref) ref.current = node;
            }}
            className="overflow-y-auto max-h-[80vh] p-6 scrollbar-none"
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
