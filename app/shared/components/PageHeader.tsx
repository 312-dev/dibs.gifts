import { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  extra?: ReactNode; // Additional content below header (e.g., toggles, filters)
  icon?: LucideIcon;
}

export function PageHeader({ title, description, action, extra, icon: Icon }: PageHeaderProps) {
  return (
    <div className="mb-8">
      {/* Header with title and optional action */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          {Icon && (
            <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-primary/10 shrink-0">
              <Icon className="h-6 w-6 text-primary" />
            </div>
          )}
          <div>
            <h1 className="heading-1 mb-2 font-heading font-bold tracking-tight">{title}</h1>
            {description && <p className="font-sans text-base-content/60 text-lg">{description}</p>}
          </div>
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
      {extra && <div className="mt-4">{extra}</div>}
    </div>
  );
}
