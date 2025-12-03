import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const avatarVariants = cva('', {
  variants: {
    size: {
      default: 'w-12 h-12',
      xxs: 'w-5 h-5',
      xs: 'w-6 h-6',
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-12 h-12',
      xl: 'w-16 h-16',
      xxl: 'w-24 h-24',
      full: 'w-full h-full',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

export interface AvatarProps extends VariantProps<typeof avatarVariants> {
  src?: string | null;
  alt?: string;
  fallback?: React.ReactNode;
  className?: string;
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ src, alt, fallback, size, className }, ref) => {
    const [imageError, setImageError] = React.useState(false);

    const showFallback = !src || imageError;

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-full overflow-hidden',
          avatarVariants({ size }),
          className
        )}
      >
        {showFallback ? (
          <div className="flex h-full w-full items-center justify-center bg-primary text-primary-content font-bold rounded-full">
            {fallback || '?'}
          </div>
        ) : (
          <img
            src={src}
            alt={alt || 'Avatar'}
            onError={() => setImageError(true)}
            className="h-full w-full rounded-full object-cover"
          />
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';
