'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/shared/ui';
import { usePendingInvitesCount } from './PendingGroupInvites';

export function GroupsCardContent() {
  const { count: pendingInvitesCount, hasPendingInvites } = usePendingInvitesCount();

  return (
    <div className="w-full">
      <Link href="/groups" className="block">
        <Button variant="secondary" size="lg" className="w-full relative">
          {hasPendingInvites && (
            <style>{`
              @keyframes intensePulse {
                0%, 100% {
                  opacity: 1;
                  transform: scale(1);
                  box-shadow: 0 0 12px rgba(255, 255, 255, 0.9);
                }
                50% {
                  opacity: 0;
                  transform: scale(0.5);
                  box-shadow: 0 0 0px rgba(255, 255, 255, 0);
                }
              }
            `}</style>
          )}
          <span>View Groups</span>
          {hasPendingInvites && (
            <div className="absolute right-4 flex items-center gap-2">
              <span className="text-xs font-medium text-secondary-content/80">
                {pendingInvitesCount} invite{pendingInvitesCount > 1 ? 's' : ''}
              </span>
              <div className="w-2 h-2 relative">
                <div
                  className="absolute inset-0 bg-secondary-content rounded-full"
                  style={{
                    animation: 'intensePulse 1.2s ease-in-out infinite'
                  }}
                />
                <div className="absolute inset-0 bg-secondary-content rounded-full opacity-40" />
              </div>
            </div>
          )}
        </Button>
      </Link>
    </div>
  );
}
