'use client';

import Link from 'next/link';
import { Cake } from 'lucide-react';
import { Avatar } from '@/shared/ui';
import { getPossessive } from '@/lib/utils/wishlist-name';

interface NestedBirthdayCardProps {
  member: {
    user: {
      id: string;
      displayName: string | null;
      avatarUrl: string | null;
      showAge?: boolean;
      birthdayWishlistId?: string;
    };
  };
  turningAge: number;
  birthdayDisplay: string;
}

export function NestedBirthdayCard({
  member,
  turningAge,
  birthdayDisplay,
}: NestedBirthdayCardProps) {
  const birthdayHref = member.user.birthdayWishlistId
    ? `/wishlists/${member.user.birthdayWishlistId}`
    : null;

  const content = (
    <div className="flex items-center gap-3 py-2 px-3 rounded-lg bg-info/5 border-l-4 border-info/40 hover:bg-info/10 transition-colors">
      <Avatar
        src={member.user.avatarUrl}
        alt={member.user.displayName || 'User'}
        fallback={member.user.displayName?.charAt(0) || '?'}
        size="sm"
        className="ring-2 ring-info/20 shrink-0"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <Cake className="h-3.5 w-3.5 text-info shrink-0" />
          <span className="text-sm font-semibold text-base-content truncate">
            {getPossessive(member.user.displayName || 'User')} Birthday
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="badge badge-sm badge-info/20 text-info font-medium">
          {birthdayDisplay}
        </span>
        {member.user.showAge && (
          <span className="text-xs text-base-content/60">
            Turning {turningAge}
          </span>
        )}
      </div>
    </div>
  );

  // Prevent navigation to event page when clicking birthday card
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  if (birthdayHref) {
    return (
      <Link href={birthdayHref} onClick={handleClick}>
        {content}
      </Link>
    );
  }

  return content;
}
