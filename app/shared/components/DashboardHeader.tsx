'use client';

import { YouveGotSection } from './YouveGotSection';
import { PendingGroupInvites } from './PendingGroupInvites';

interface DashboardHeaderProps {
  firstName: string;
}

export function DashboardHeader({ firstName }: DashboardHeaderProps) {
  return (
    <header>
      <YouveGotSection firstName={firstName} />
      <PendingGroupInvites variant="banner" />
    </header>
  );
}
