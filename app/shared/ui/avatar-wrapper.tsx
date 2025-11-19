import * as React from 'react';
import { Avatar as RadixAvatar, AvatarImage, AvatarFallback } from './avatar';
import { cn } from '@/lib/utils';

interface AvatarWrapperProps {
  src?: string | null;
  alt?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-24 w-24 text-2xl',
};

export function Avatar({
  src,
  alt = '',
  fallback = '?',
  size = 'md',
  className,
}: AvatarWrapperProps) {
  return (
    <RadixAvatar className={cn(sizeClasses[size], className)}>
      {src && <AvatarImage src={src} alt={alt} />}
      <AvatarFallback>{fallback}</AvatarFallback>
    </RadixAvatar>
  );
}
