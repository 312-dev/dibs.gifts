import * as React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

export interface EmptyProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link' | 'destructive' | 'success';
  };
}

const Empty = React.forwardRef<HTMLDivElement, EmptyProps>(
  ({ className, icon: Icon, title, description, action, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col items-center justify-center px-4 py-12 text-center',
          className
        )}
        {...props}
      >
        {Icon && (
          <div className="bg-base-200 mb-4 rounded-full p-4">
            <Icon className="h-8 w-8 text-base-content opacity-50" />
          </div>
        )}
        <h3 className="mb-2 text-lg font-semibold">{title}</h3>
        {description && (
          <p className="text-base-content/60 mb-4 max-w-md text-sm">{description}</p>
        )}
        {action && (
          <Button variant={action.variant || 'default'} onClick={action.onClick}>
            {action.label}
          </Button>
        )}
      </div>
    );
  }
);
Empty.displayName = 'Empty';

export { Empty };
