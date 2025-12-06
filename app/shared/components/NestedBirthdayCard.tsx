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
  /** Event ID to navigate to when clicked */
  eventId?: string;
  /** Whether this is the first item in the list (for rounded top border) */
  isFirst?: boolean;
  /** Whether this is the last item in the list (for rounded bottom border) */
  isLast?: boolean;
  /** Whether the birthday has already passed */
  hasPassed?: boolean;
}

export function NestedBirthdayCard({
  member,
  turningAge,
  birthdayDisplay,
  eventId,
  isFirst = false,
  isLast = false,
  hasPassed = false,
}: NestedBirthdayCardProps) {
  // Navigate to parent event if available
  const href = eventId ? `/events/${eventId}` : null;

  const content = (
    <div
      className={`flex items-center gap-3 py-2 px-3 bg-info/5 border-l-4 border-info/40 hover:bg-info/10 transition-colors ${
        isFirst ? 'rounded-tl-lg' : ''
      } ${isLast ? 'rounded-bl-lg' : ''}`}
    >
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
        <span
          className={`badge badge-sm font-medium ${
            hasPassed ? 'badge-warning/20 text-warning' : 'badge-info/20 text-info'
          }`}
        >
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

  if (href) {
    return (
      <Link href={href} onClick={handleClick}>
        {content}
      </Link>
    );
  }

  return content;
}
