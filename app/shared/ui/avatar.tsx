import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const avatarVariants = cva('avatar', {
  variants: {
    size: {
      default: 'w-12 h-12',
      sm: 'w-8 h-8',
      lg: 'w-16 h-16',
      xl: 'w-24 h-24',
      xxl: 'w-32 h-32',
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
      <div ref={ref} className={cn(avatarVariants({ size }), className)}>
        <div
          className={cn(
            'rounded-full border-2 border-base-300 shadow-sm',
            avatarVariants({ size })
          )}
        >
          {showFallback ? (
            <div className="flex h-full w-full items-center justify-center bg-primary text-primary-content font-bold">
              {fallback || '?'}
            </div>
          ) : (
            <img
              src={src}
              alt={alt || 'Avatar'}
              onError={() => setImageError(true)}
              className="rounded-full object-cover"
            />
          )}
        </div>
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';
