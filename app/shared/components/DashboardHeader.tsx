'use client';

import { HomePageToggle } from './HomePageToggle';
import { YouveGotSection } from './YouveGotSection';
import { PendingGroupInvites } from './PendingGroupInvites';

interface DashboardHeaderProps {
  firstName: string;
}

export function DashboardHeader({ firstName }: DashboardHeaderProps) {
  return (
    <header className="mb-8">
      <YouveGotSection firstName={firstName} />
      <HomePageToggle pageType="dashboard" />
      <PendingGroupInvites variant="banner" />
    </header>
  );
}
