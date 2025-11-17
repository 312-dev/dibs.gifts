import { ReactNode } from 'react';
import Link from 'next/link';
import { Anchor, Breadcrumbs as MantineBreadcrumbs, Text as MantineText } from '@mantine/core';

interface Breadcrumb {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  breadcrumbs?: Breadcrumb[];
}

export function PageHeader({ title, description, action, breadcrumbs }: PageHeaderProps) {
  return (
    <div className="mb-8">
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <MantineBreadcrumbs className="mb-6 text-sm text-muted-foreground">
          {breadcrumbs.map((crumb, index) => {
            if (crumb.href) {
              return (
                <Anchor
                  key={index}
                  component={Link}
                  href={crumb.href}
                  className="hover:text-primary transition-colors"
                >
                  {crumb.label}
                </Anchor>
              );
            }
            return (
              <MantineText key={index} component="span" c="dimmed">
                {crumb.label}
              </MantineText>
            );
          })}
        </MantineBreadcrumbs>
      )}

      {/* Header with title and optional action */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="mb-2 font-heading text-5xl font-bold tracking-tight">{title}</h1>
          {description && <p className="text-muted-foreground text-lg">{description}</p>}
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
    </div>
  );
}
