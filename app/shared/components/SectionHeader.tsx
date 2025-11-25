import { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { CardHeader, CardTitle, CardDescription } from '@/shared/ui';
import { cn } from '@/lib/utils/cn';

interface SectionHeaderProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  /** Custom class for the icon box (e.g., "bg-primary/10" for colored sections) */
  iconBoxClassName?: string;
  /** Custom class for the icon (e.g., "text-primary" for colored sections) */
  iconClassName?: string;
}

export function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
  iconBoxClassName,
  iconClassName,
}: SectionHeaderProps) {
  return (
    <CardHeader className="pb-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cn('icon-box-md', iconBoxClassName)}>
            <Icon className={cn('h-5 w-5 text-base-content opacity-70', iconClassName)} />
          </div>
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </CardHeader>
  );
}
