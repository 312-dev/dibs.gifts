'use client';

import { useState, useRef, useEffect } from 'react';
import { Smile } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AVAILABLE_REACTIONS, ReactionSummary } from '@/shared/hooks/useItemReactions';

export interface ItemReactionBarProps {
  itemId: string;
  reactionSummary: ReactionSummary | undefined;
  onToggleReaction: (emoji: string) => void;
  isToggling?: boolean;
  disabled?: boolean;
}

/**
 * Reaction bar component that shows reaction badges with counts.
 * On hover, expands to show all available reactions as a picker.
 *
 * Uses CSS group-hover for the expand/collapse animation.
 */
export function ItemReactionBar({
  itemId,
  reactionSummary,
  onToggleReaction,
  isToggling = false,
  disabled = false,
}: ItemReactionBarProps) {
  const hasReactions = reactionSummary && reactionSummary.total > 0;
  const isDisabled = disabled || isToggling;
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleToggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isDisabled) {
      setIsOpen((prev) => !prev);
    }
  };

  const handleClick = (e: React.MouseEvent, emoji: string) => {
    e.stopPropagation();
    if (!isDisabled) {
      onToggleReaction(emoji);
      setIsOpen(false);
    }
  };

  // Shared picker JSX (used in both branches)
  const renderPicker = () => (
    <div className={cn(
      "absolute left-0 -top-1 flex items-center gap-0.5 rounded-full bg-base-200 p-0.5 opacity-0 scale-75 pointer-events-none transition-all duration-200 group-hover/react:opacity-100 group-hover/react:scale-100 group-hover/react:pointer-events-auto shadow-lg border border-base-300 z-10",
      isOpen && "opacity-100 scale-100 pointer-events-auto"
    )}>
      {AVAILABLE_REACTIONS.map(({ emoji, icon: Icon, label }) => {
        const isSelected = reactionSummary?.userReaction?.emoji === emoji;
        return (
          <button
            key={emoji}
            onClick={(e) => handleClick(e, emoji)}
            disabled={isDisabled}
            className={`rounded-full p-1 transition-all hover:scale-110 ${
              isSelected
                ? 'bg-primary text-primary-content'
                : 'text-base-content/70 hover:bg-base-300'
            }`}
            title={label}
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );

  if (hasReactions) {
    // When there are reactions, show badges that expand to picker on hover
    return (
      <div ref={containerRef} className="group/react relative inline-flex items-center gap-1">
        {Object.entries(reactionSummary.summary).map(([emoji, count]) => {
          const ReactionIcon =
            AVAILABLE_REACTIONS.find((r) => r.emoji === emoji)?.icon || AVAILABLE_REACTIONS[0].icon;
          const isUserReaction = reactionSummary.userReaction?.emoji === emoji;
          return (
            <button
              key={emoji}
              onClick={handleToggleOpen}
              disabled={isDisabled}
              className={cn(
                "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs transition-all group-hover/react:opacity-0 group-hover/react:scale-0 group-hover/react:pointer-events-none",
                isUserReaction
                  ? 'bg-primary/20 text-primary border border-primary/30'
                  : 'bg-base-200 text-base-content/70 hover:bg-base-300',
                isOpen && "opacity-0 scale-0 pointer-events-none"
              )}
            >
              <ReactionIcon className="h-3 w-3" />
              <span>{count}</span>
            </button>
          );
        })}
        {/* Expanded reaction picker - appears on hover */}
        {renderPicker()}
      </div>
    );
  }

  // When there are no reactions, show smile icon that expands to picker
  return (
    <div ref={containerRef} className="group/react relative inline-flex items-center w-fit">
      <button
        onClick={handleToggleOpen}
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-base-200 p-1 text-base-content/50 transition-all hover:bg-base-300 group-hover/react:opacity-0 group-hover/react:scale-0 group-hover/react:pointer-events-none",
          isOpen && "opacity-0 scale-0 pointer-events-none"
        )}
      >
        <Smile className="h-3.5 w-3.5" />
      </button>
      {renderPicker()}
    </div>
  );
}
