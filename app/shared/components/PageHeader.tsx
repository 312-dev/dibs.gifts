import { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  extra?: ReactNode; // Additional content below header (e.g., toggles, filters)
}

export function PageHeader({ title, description, action, extra }: PageHeaderProps) {
  return (
    <div className="mb-8">
      {/* Header with title and optional action */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="heading-1 mb-2 font-heading font-bold tracking-tight">{title}</h1>
          {description && <p className="font-sans text-base-content/60 text-lg">{description}</p>}
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
      {extra && <div className="mt-4">{extra}</div>}
    </div>
  );
}
