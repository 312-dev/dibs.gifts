'use client';

import * as React from 'react';
import { Avatar as MantineAvatar, AvatarProps as MantineAvatarProps } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

export interface AvatarProps extends MantineAvatarProps {
  src?: string | null;
  alt?: string;
  fallback?: React.ReactNode;
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, src, alt, fallback, ...props }, ref) => {
    return (
      <MantineAvatar
        ref={ref}
        src={src || undefined}
        alt={alt}
        unstyled
        className={cn(
          'relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-border shadow-sm',
          className
        )}
        classNames={{
          placeholder: cn('flex h-full w-full items-center justify-center rounded-full bg-muted'),
          image: cn('aspect-square h-full w-full'),
        }}
        {...props}
      >
        {fallback}
      </MantineAvatar>
    );
  }
);

Avatar.displayName = 'Avatar';
