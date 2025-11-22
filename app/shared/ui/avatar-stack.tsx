import * as React from 'react';
import { Avatar } from './avatar';
import { cn } from '@/lib/utils';
import { Tooltip } from './tooltip';

interface Member {
  id: string;
  displayName?: string | null;
  email?: string;
  avatarUrl?: string | null;
  perGroupDisplayName?: string | null;
  perGroupAvatarUrl?: string | null;
}

interface AvatarStackProps {
  members: Member[];
  maxVisible?: number;
  size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function AvatarStack({ members, maxVisible = 5, size = 'md', className }: AvatarStackProps) {
  const visibleMembers = members.slice(0, maxVisible);
  const remainingCount = Math.max(0, members.length - maxVisible);

  const getDisplayName = (member: Member) => {
    return member.perGroupDisplayName || member.displayName || member.email || 'Unknown';
  };

  const getAvatarUrl = (member: Member) => {
    return member.perGroupAvatarUrl || member.avatarUrl;
  };

  const getInitials = (name: string) => {
    const parts = name.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const overlapClasses = {
    xxs: '-space-x-0.5',
    xs: '-space-x-1',
    sm: '-space-x-1.5',
    md: '-space-x-2',
    lg: '-space-x-2.5',
  };

  const borderClasses = {
    xxs: 'border border-base-100',
    xs: 'border border-base-100',
    sm: 'border-2 border-base-100',
    md: 'border-2 border-base-100',
    lg: 'border-2 border-base-100',
  };

  return (
    <div className={cn('flex items-center', className)}>
      <div className={cn('flex', overlapClasses[size])}>
        {visibleMembers.map((member, index) => {
          const displayName = getDisplayName(member);
          const avatarUrl = getAvatarUrl(member);
          const initials = getInitials(displayName);

          return (
            <Tooltip key={member.id} label={displayName}>
              <div
                className="relative rounded-full"
                style={{ zIndex: visibleMembers.length - index }}
              >
                <Avatar
                  src={avatarUrl}
                  alt={displayName}
                  size={size}
                  className={cn('cursor-default', borderClasses[size])}
                  fallback={initials}
                />
              </div>
            </Tooltip>
          );
        })}
      </div>

      {remainingCount > 0 && (
        <div
          className={cn(
            'bg-base-200 text-base-content/60 ml-1.5 flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-medium',
            size === 'xxs' && 'ml-0.5 px-1 py-0 text-[8px]',
            size === 'xs' && 'ml-1 px-1.5 py-0 text-[9px]',
            size === 'sm' && 'px-2 py-0.5 text-[10px]',
            size === 'lg' && 'ml-2 px-4 py-1.5 text-sm'
          )}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
}
