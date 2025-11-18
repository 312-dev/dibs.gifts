import * as React from 'react';
import { cn } from '@/lib/utils/cn';
import { Label } from './label';

export interface FormFieldProps {
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * FormField - Standardized form field wrapper
 * Encapsulates label, description, input, and error display
 * Uses daisyUI form-control and label classes
 */
export const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  ({ label, description, error, required, htmlFor, className, children }, ref) => {
    return (
      <div ref={ref} className={cn('form-control w-full', className)}>
        {label && (
          <Label htmlFor={htmlFor} className="label">
            <span className="label-text">
              {label}
              {required && <span className="text-error ml-1">*</span>}
            </span>
          </Label>
        )}
        {children}
        {(description || error) && (
          <Label className="label">
            {error ? (
              <span className="label-text-alt text-error">{error}</span>
            ) : description ? (
              <span className="label-text-alt text-base-content/60">{description}</span>
            ) : null}
          </Label>
        )}
      </div>
    );
  }
);

FormField.displayName = 'FormField';
