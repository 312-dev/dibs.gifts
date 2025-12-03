'use client';

import { YouveGotSection } from './YouveGotSection';
import { PendingGroupInvites } from './PendingGroupInvites';
import { DashboardModuleEditor } from './DashboardModuleEditor';

interface DashboardHeaderProps {
  firstName: string;
}

export function DashboardHeader({ firstName }: DashboardHeaderProps) {
  return (
    <header>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <YouveGotSection firstName={firstName} />
        </div>
        <div className="shrink-0 mt-1">
          <DashboardModuleEditor />
        </div>
      </div>
      <PendingGroupInvites variant="banner" />
    </header>
  );
}
