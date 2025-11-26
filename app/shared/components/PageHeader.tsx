'use client';

import { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { HomePageIconToggle, MobilePageIcon } from './HomePageToggle';
import { PagePinButton } from './PagePinButton';

type HomePageType = 'dashboard' | 'wishlists' | 'groups' | 'group';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  extra?: ReactNode; // Additional content below header (e.g., toggles, filters)
  icon?: LucideIcon;
  /** Enable home page toggle on the icon (desktop only) */
  homePageToggle?: {
    pageType: HomePageType;
    groupId?: string;
  };
  /** Enable pin button for the page */
  pinnable?: {
    path: string;
    title: string;
  };
}

export function PageHeader({ title, description, action, extra, icon: Icon, homePageToggle, pinnable }: PageHeaderProps) {
  return (
    <div className="mb-8">
      {/* Header with title and optional action */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3 sm:gap-4">
          {Icon && (
            <>
              {/* Desktop: Interactive home page toggle on icon */}
              {homePageToggle ? (
                <HomePageIconToggle
                  pageType={homePageToggle.pageType}
                  groupId={homePageToggle.groupId}
                  defaultIcon={Icon}
                />
              ) : (
                <div className="hidden sm:flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-primary/10 shrink-0">
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                </div>
              )}
              {/* Mobile: Static icon (no toggle) */}
              <MobilePageIcon icon={Icon} />
            </>
          )}
          <div>
            <h1 className="heading-1 font-heading font-bold tracking-tight">
              {title}{pinnable && (
                <>
                  {' '}
                  <PagePinButton
                    path={pinnable.path}
                    title={pinnable.title}
                    className="inline align-middle"
                  />
                </>
              )}
            </h1>
            {description && <p className="font-sans text-base-content/60 text-base sm:text-lg mt-1 sm:mt-2">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0 flex justify-center sm:justify-end">{action}</div>}
      </div>
      {extra && <div className="mt-4">{extra}</div>}
    </div>
  );
}
