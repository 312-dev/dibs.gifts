'use client';

import { Link2, Plus } from 'lucide-react';

interface LinkListPromptProps {
  hasAvailableLists: boolean;
  hasExistingLink: boolean;
  isOwner: boolean;
  onLinkClick: () => void;
}

export function LinkListPrompt({
  hasAvailableLists,
  hasExistingLink,
  isOwner,
  onLinkClick,
}: LinkListPromptProps) {
  // Don't show if not owner or if there's already a linked list
  if (!isOwner || hasExistingLink) {
    return null;
  }

  // Don't show if no lists are available to link
  if (!hasAvailableLists) {
    return null;
  }

  return (
    <div className="mt-8">
      {/* Divider with link icon */}
      <div className="flex items-center gap-4 mb-4">
        <div className="flex-1 border-t border-dashed border-base-300" />
        <div className="flex items-center gap-2 text-base-content/50">
          <Link2 className="h-4 w-4" />
        </div>
        <div className="flex-1 border-t border-dashed border-base-300" />
      </div>

      {/* Link prompt text link */}
      <button
        onClick={onLinkClick}
        className="w-full text-center text-sm text-base-content/70 hover:text-primary transition-colors flex items-center justify-center gap-1.5 font-medium"
      >
        <Plus className="h-4 w-4" />
        Link another list
      </button>
    </div>
  );
}
