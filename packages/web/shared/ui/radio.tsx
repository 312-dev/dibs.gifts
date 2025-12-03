import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface RadioProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'radio-sm',
  md: 'radio-md',
  lg: 'radio-lg',
};

const RadioComponent = React.forwardRef<HTMLInputElement, RadioProps>(
  ({ className, label, size = 'md', ...props }, ref) => {
    const radio = (
      <input
        ref={ref}
        type="radio"
        className={cn('radio radio-primary', sizeMap[size], className)}
        {...props}
      />
    );

    if (label) {
      return (
        <label className="flex items-center gap-2 cursor-pointer">
          {radio}
          <span className="label-text">{label}</span>
        </label>
      );
    }

    return radio;
  }
);

RadioComponent.displayName = 'Radio';

/**
 * RadioGroup - Radio group wrapper
 */
export interface RadioGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical';
  value?: string;
  onValueChange?: (value: string) => void;
}

export const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(
  ({ className, orientation = 'vertical', children, value, onValueChange, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex gap-3',
          orientation === 'horizontal' ? 'flex-row' : 'flex-col',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

RadioGroup.displayName = 'RadioGroup';

/**
 * Export Radio with Group attached
 */
export const Radio = Object.assign(RadioComponent, {
  Group: RadioGroup,
});
