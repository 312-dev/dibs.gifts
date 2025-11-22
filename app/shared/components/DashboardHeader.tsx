'use client';

import { HomePageToggle } from './HomePageToggle';
import { YouveGotSection } from './YouveGotSection';
import { PendingGroupInvites } from './PendingGroupInvites';

interface DashboardHeaderProps {
  firstName: string;
}

export function DashboardHeader({ firstName }: DashboardHeaderProps) {
  return (
    <header>
      <YouveGotSection firstName={firstName} />
      <div className="mb-8">
        <HomePageToggle pageType="dashboard" />
      </div>
      <PendingGroupInvites variant="banner" />
    </header>
  );
}
