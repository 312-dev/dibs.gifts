'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Badge } from '@/shared/ui';
import { FileEdit, ChevronRight } from 'lucide-react';

interface UnpublishedDraftsBannerProps {
  /**
   * Layout variant for the banner display
   * - 'banner': Full-width banner shown at top of pages
   * - 'compact': Compact display for sidebars
   */
  variant?: 'banner' | 'compact';
}

export function UnpublishedDraftsBanner({
  variant = 'banner',
}: UnpublishedDraftsBannerProps) {
  const { data: drafts, isLoading } = trpc.item.getDrafts.useQuery();

  if (isLoading || !drafts || drafts.length === 0) {
    return null;
  }

  const draftCount = drafts.length;

  if (variant === 'compact') {
    return (
      <Link
        href="/wishlists/drafts"
        className="flex items-center gap-2 p-2 rounded-lg bg-warning/10 hover:bg-warning/20 transition-colors"
      >
        <FileEdit className="h-4 w-4 text-warning" />
        <span className="text-sm font-medium text-warning">
          {draftCount} unpublished {draftCount === 1 ? 'item' : 'items'}
        </span>
      </Link>
    );
  }

  // Banner variant
  return (
    <Link
      href="/wishlists/drafts"
      className="mb-6 block rounded-xl border-2 border-warning/30 bg-warning/5 p-4 hover:bg-warning/10 transition-colors group"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-warning/20 rounded-full p-2">
            <FileEdit className="h-5 w-5 text-warning" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black uppercase tracking-wide text-warning">
                Unpublished Drafts
              </span>
              <Badge className="bg-warning/20 text-warning border-warning/30 font-semibold">
                {draftCount}
              </Badge>
            </div>
            <p className="text-sm text-base-content/60 mt-0.5">
              You have {draftCount} {draftCount === 1 ? 'item' : 'items'} waiting to be published
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-warning opacity-60 group-hover:opacity-100 transition-opacity" />
      </div>
    </Link>
  );
}

/**
 * Hook to check if user has unpublished drafts
 */
export function useUnpublishedDraftsCount() {
  const { data: drafts, isLoading } = trpc.item.getDrafts.useQuery();
  return {
    count: drafts?.length ?? 0,
    isLoading,
    hasDrafts: (drafts?.length ?? 0) > 0,
  };
}
