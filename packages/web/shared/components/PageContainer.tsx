import { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface PageContainerProps {
  children: ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'max-w-2xl',
  md: 'max-w-5xl', // 1024px - matches nav container width
  lg: 'max-w-6xl', // 1152px
};

export function PageContainer({ children, className, size = 'lg' }: PageContainerProps) {
  return (
    <div className={cn('mx-auto px-4 pt-4 pb-8 sm:px-6 lg:px-8', sizeMap[size], className)}>
      {children}
    </div>
  );
}
