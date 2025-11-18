/**
 * Image component
 * Simple image component with fallback support
 */

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallback?: React.ReactNode;
}

export const Image = React.forwardRef<HTMLImageElement, ImageProps>(
  ({ className, fallback, onError, ...props }, ref) => {
    const [hasError, setHasError] = React.useState(false);

    const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
      setHasError(true);
      onError?.(e);
    };

    if (hasError && fallback) {
      return <div className={className}>{fallback}</div>;
    }

    return <img ref={ref} className={cn('object-cover', className)} onError={handleError} {...props} />;
  }
);
Image.displayName = 'Image';
