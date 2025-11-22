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
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function AvatarStack({ members, maxVisible = 5, size = 'md', className }: AvatarStackProps) {
  const visibleMembers = members.slice(0, maxVisible);
  const remainingCount = Math.max(0, members.length - maxVisible);

  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
  };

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
    sm: '-space-x-1.5',
    md: '-space-x-2',
    lg: '-space-x-2.5',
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
                className={cn('relative rounded-full', sizeClasses[size])}
                style={{ zIndex: visibleMembers.length - index }}
              >
                <Avatar
                  src={avatarUrl}
                  alt={displayName}
                  className="cursor-default border-2 border-base-300"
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
            'bg-base-200 text-base-content/60 ml-2 flex items-center justify-center rounded-full px-3 py-1 text-xs font-medium',
            size === 'sm' && 'px-2 py-0.5 text-[10px]',
            size === 'lg' && 'px-4 py-1.5 text-sm'
          )}
        >
          +{remainingCount} {remainingCount === 1 ? 'member' : 'members'}
        </div>
      )}
    </div>
  );
}
