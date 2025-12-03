'use client';

import Link from 'next/link';
import { Link2 } from 'lucide-react';

interface ParentWishlist {
  id: string;
  name: string;
  eventName: string | null;
  itemCount: number;
}

interface ParentWishlistBannerProps {
  parentWishlists: ParentWishlist[];
  className?: string;
}

export function ParentWishlistBanner({
  parentWishlists,
  className = '',
}: ParentWishlistBannerProps) {
  if (parentWishlists.length === 0) {
    return null;
  }

  return (
    <div
      role="alert"
      className={`alert alert-info rounded-lg mb-4 ${className}`}
    >
      <Link2 className="h-5 w-5 shrink-0 self-start mt-0.5" />
      <div className="flex-1 text-sm">
        <span className="font-semibold">This is being celebrated with:</span>
        <ul className="list-disc list-inside mt-1 space-y-0.5">
          {parentWishlists.map((parent) => {
            const displayName = parent.eventName || parent.name;
            const itemText = parent.itemCount === 1 ? '1 item' : `${parent.itemCount} items`;
            return (
              <li key={parent.id}>
                <Link
                  href={`/wishlists/${parent.id}`}
                  className="link text-info-content font-semibold underline hover:opacity-80"
                >
                  {displayName}
                </Link>
                <span className="text-info-content/70 ml-1">({itemText})</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
