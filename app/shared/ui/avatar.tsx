'use client';

import * as React from 'react';
import { Avatar as MantineAvatar, AvatarProps as MantineAvatarProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface AvatarProps extends Omit<MantineAvatarProps, 'size'> {
  src?: string | null;
  alt?: string;
  fallback?: React.ReactNode;
  size?: 'default' | 'sm' | 'lg' | 'xl' | 'xxl';
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, size = 'default', src, alt, fallback, ...props }, ref) => {
    // Map custom sizes to Mantine sizes
    const sizeMap: Record<NonNullable<AvatarProps['size']>, MantineAvatarProps['size'] | number> = {
      default: 'md',
      sm: 'sm',
      lg: 'lg',
      xl: 'xl',
      xxl: 100,
    };

    return (
      <MantineAvatar
        ref={ref}
        src={src || undefined}
        alt={alt}
        size={sizeMap[size]}
        className={cn('border-2 border-border shadow-sm', className)}
        classNames={{
          placeholder: cn('bg-muted'),
        }}
        {...props}
      >
        {fallback}
      </MantineAvatar>
    );
  }
);

Avatar.displayName = 'Avatar';
