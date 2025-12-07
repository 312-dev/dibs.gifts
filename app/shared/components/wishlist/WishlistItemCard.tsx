'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';
import {
  Gift,
  Check,
  Users,
  Settings,
  Ruler,
  Paintbrush,
  Package,
  X,
  MoreVertical,
  Pencil,
  Trash2,
  MessageCircle,
  ExternalLink,
  Expand,
  Infinity,
  EyeOff,
} from 'lucide-react';
import { Badge, Tooltip, Card, CardContent, Button, Menu, ImageLightbox } from '@/shared/ui';
import { cn } from '@/lib/utils/cn';
import { AutoPanScroll } from '@/shared/components/AutoPanScroll';
import { ItemReactionBar } from '@/shared/components/ItemReactionBar';
import type { ReactionSummary } from '@/shared/hooks/useItemReactions';

// Check if peek-proof mode is active by checking DOM class
// (avoids hook call that would break Rules of Hooks when rendered in lists)
function isPeekProofModeActive(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('peek-proof-mode');
}

// Show toast when trying to dib in peek-proof mode
function showPeekProofToast() {
  toast('Peek-Proof Mode is on. Turn it off to dib items.', {
    icon: <EyeOff className="h-5 w-5 text-info" />,
    duration: 4000,
    style: {
      background: 'oklch(var(--in))',
      color: 'oklch(var(--inc))',
      border: 'none',
    },
  });
}

// Helper to determine text color for colored badges
function getContrastColor(hexColor: string): string {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

export interface WishlistItemData {
  id: string;
  name: string;
  notes: string | null;
  url: string | null;
  price: string | null;
  quantity: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  sortOrder: number;
  thumbnailUrl: string | null;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  createdAt: Date;
  isDraft?: boolean;
  dibs: Array<{
    id: string;
    type: 'INDIVIDUAL' | 'GROUP_INITIATOR' | 'GROUP_PARTICIPANT';
    quantity: number;
    purchased: boolean;
    userId: string;
    groupId: string | null;
    user?: { email: string; displayName?: string | null };
    /** Effective display name when viewer shares a group with dibber */
    effectiveDisplayName?: string | null;
    /** Contribution amount for group dibs */
    contributionAmount?: number | null;
  }>;
  hasDibs: boolean;
  totalClaimed: number;
}

interface WishlistItemCardProps {
  item: WishlistItemData;
  /** If true, shows dibs buttons. If false, item is view-only */
  canDib?: boolean;
  /** Called when user wants to dib this item. buttonRect is the position of the dib button for confetti. */
  onCallDibs?: (item: WishlistItemData, buttonRect?: DOMRect) => void;
  /** Called when user wants to undo their dib */
  onUndoDibs?: (item: WishlistItemData) => void;
  /** Called when user wants to start a group dib. buttonRect is the position of the button for confetti. */
  onStartGroupDib?: (item: WishlistItemData, buttonRect?: DOMRect) => void;
  /** Called when user wants to join an existing group dib. buttonRect is the position of the button for confetti. */
  onJoinGroupDib?: (item: WishlistItemData, buttonRect?: DOMRect) => void;
  /** Called when user clicks group dib settings (for initiator or participant) */
  onGroupDibSettings?: (item: WishlistItemData) => void;
  /** Called when user wants to leave a group dib */
  onLeaveGroupDib?: (item: WishlistItemData) => void;
  /** Whether a dib action is currently in progress */
  isDibPending?: boolean;
  /** Show shipping badge with this address */
  shippingAddress?: {
    street?: string | null;
    city?: string | null;
    state?: string | null;
    zipCode?: string | null;
    country?: string | null;
  } | null;
  /** Whether to show "Ship to me" badge */
  shipDirectlyToOwner?: boolean;
  /** If true, shows edit/delete menu for this item */
  canManageItem?: boolean;
  /** Called when user wants to edit this item */
  onEdit?: (item: WishlistItemData) => void;
  /** Called when user wants to delete this item */
  onDelete?: (item: WishlistItemData) => void;
  /** Whether to render without the Card wrapper (for use inside DraggableItemCard) */
  renderWithoutCard?: boolean;
  /** Reactions & Comments - Group context props */
  groupId?: string;
  /** Reaction summary for this item */
  reactionSummary?: ReactionSummary;
  /** Called when user toggles a reaction */
  onToggleReaction?: (emoji: string) => void;
  /** Whether a reaction toggle is in progress */
  isTogglingReaction?: boolean;
  /** Number of comments on this item */
  commentCount?: number;
  /** Number of unread comments */
  unreadCount?: number;
  /** Whether comments section is expanded */
  isCommentsExpanded?: boolean;
  /** Called when user wants to toggle comments visibility */
  onToggleComments?: () => void;
  className?: string;
  /** Optional subtitle shown after the item name (e.g., "Ideated by User") */
  subtitle?: React.ReactNode;
  /** Whether this item is currently the active item (for mobile touch state) */
  isActive?: boolean;
  /** Called when user touches/clicks this item on mobile */
  onSetActive?: (itemId: string | null) => void;
}

export function WishlistItemCard({
  item,
  canDib = true,
  onCallDibs,
  onUndoDibs,
  onStartGroupDib,
  onJoinGroupDib,
  onGroupDibSettings,
  onLeaveGroupDib,
  isDibPending = false,
  shippingAddress,
  shipDirectlyToOwner,
  canManageItem = false,
  onEdit,
  onDelete,
  renderWithoutCard = false,
  groupId,
  reactionSummary,
  onToggleReaction,
  isTogglingReaction,
  commentCount,
  unreadCount,
  isCommentsExpanded,
  onToggleComments,
  className,
  subtitle,
  isActive = false,
  onSetActive,
}: WishlistItemCardProps) {
  const { data: session } = useSession();
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Dib helper functions (plain functions to avoid hook count issues when rendered in lists)
  const dibsArray = item.dibs || [];

  const isItemDibbed = dibsArray.length > 0;

  const isItemFullyClaimed = () => {
    const claimedQuantity = dibsArray.reduce((sum, dib) => sum + (dib.quantity || 1), 0);
    return claimedQuantity >= item.quantity;
  };

  const isItemDibbedByCurrentUser = () => {
    return dibsArray.some(
      (dib) => dib.type === 'INDIVIDUAL' && dib.user?.email === session?.user?.email
    );
  };

  const hasGroupDib = () => {
    return dibsArray.some(
      (dib) => dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    );
  };

  const isUserInGroupDib = () => {
    return dibsArray.some(
      (dib) =>
        (dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT') &&
        dib.user?.email === session?.user?.email
    );
  };

  const isUserGroupDibInitiator = () => {
    return dibsArray.some(
      (dib) => dib.type === 'GROUP_INITIATOR' && dib.user?.email === session?.user?.email
    );
  };

  const getGroupDibInitiator = () => {
    return dibsArray.find((dib) => dib.type === 'GROUP_INITIATOR');
  };

  const getGroupDibParticipantCount = () => {
    return dibsArray.filter(
      (dib) => dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    ).length;
  };

  const isGroupDibEligible = () => {
    // All items are now eligible for group dibs (no minimum price)
    return true;
  };

  // Get single dibber's display name (for non-group dibs)
  const getSingleDibberDisplayName = () => {
    // Only show for single individual dibs (not group dibs)
    const individualDibs = dibsArray.filter((dib) => dib.type === 'INDIVIDUAL');
    if (individualDibs.length === 1) {
      const dib = individualDibs[0];
      // If we have an effective display name, the viewer shares a group with the dibber
      if (dib.effectiveDisplayName) {
        return `Dibbed by ${dib.effectiveDisplayName}`;
      }
      // Otherwise, viewer doesn't share a group - keep identity private
      return 'Dibbed by someone else';
    }
    // Multiple individual dibs or no dibs
    return null;
  };

  // Badge rendering
  const colorHex = item.colorHex;
  const hasValidHex = colorHex && /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(colorHex);
  const hasBadges = item.price != null || item.size || item.color || shipDirectlyToOwner;

  const badges = (
    <>
      {item.price != null && (
        <Badge className="bg-success/15 text-success border-success/30 font-semibold text-sm shrink-0">
          ${Number(item.price).toFixed(2)}
        </Badge>
      )}
      {item.size && (
        <Tooltip label="Size">
          <Badge variant="outline" className="text-sm gap-1 shrink-0">
            <Ruler className="h-3.5 w-3.5" />
            {item.size}
          </Badge>
        </Tooltip>
      )}
      {item.color && (
        <Tooltip label="Color">
          {hasValidHex ? (
            <Badge
              className="text-sm font-medium gap-1 shrink-0"
              style={{
                backgroundColor: colorHex,
                color: getContrastColor(colorHex!),
                borderColor: colorHex,
              }}
            >
              <Paintbrush className="h-3.5 w-3.5" />
              {item.color}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-sm gap-1 shrink-0">
              <Paintbrush className="h-3.5 w-3.5" />
              {item.color}
            </Badge>
          )}
        </Tooltip>
      )}
      {shipDirectlyToOwner && (
        <Tooltip label={shippingAddress ? `Ship to: ${shippingAddress.city}, ${shippingAddress.state}` : 'Ship directly to recipient'}>
          <Badge className="text-sm gap-1 bg-warning/15 text-warning border-warning/30 cursor-pointer shrink-0 whitespace-nowrap">
            <Package className="h-3.5 w-3.5" />
            Ship to me
          </Badge>
        </Tooltip>
      )}
    </>
  );

  const buttonSize = 'h-20 w-20 md:h-24 md:w-24';

  // Only dim the card if fully claimed AND current user is not involved AND not a joinable group dib
  const shouldDimCard = isItemFullyClaimed() && !isUserInGroupDib() && !isItemDibbedByCurrentUser() && !hasGroupDib();

  // Determine if reactions/comments should be visible
  // Always show if: unread comments, comments expanded, or active on mobile
  // On desktop: show on hover (via group-hover)
  const hasUnreadComments = unreadCount != null && unreadCount > 0;
  const shouldAlwaysShowControls = hasUnreadComments || isCommentsExpanded || isActive;

  // Handle mobile touch interactions
  const handleTouchStart = () => {
    if (onSetActive) {
      onSetActive(item.id);
    }
  };

  // The content that renders inside the card (or standalone when renderWithoutCard=true)
  const content = (
    <div
      className={cn('flex gap-3 md:gap-4 group/item', renderWithoutCard && shouldDimCard && 'item-card-dimmed')}
      onTouchStart={handleTouchStart}
    >
      {/* Thumbnail - hidden on mobile, shown on desktop (mobile uses full-width image above card) */}
      <div className="hidden md:flex bg-base-200 relative h-24 w-24 shrink-0 items-center justify-center rounded group/thumb">
        {item.thumbnailUrl ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setLightboxOpen(true);
            }}
            className="block h-full w-full relative cursor-zoom-in"
            aria-label="View full image"
          >
            <img
              src={item.thumbnailUrl}
              alt={item.name}
              className="h-full w-full rounded object-cover"
            />
            {/* Expand icon - bottom right corner */}
            <div className="absolute bottom-1.5 right-1.5 p-1 rounded bg-base-100/80 text-base-content/70 group-hover/thumb:bg-base-100 group-hover/thumb:text-base-content transition-colors">
              <Expand className="h-3.5 w-3.5" />
            </div>
          </button>
        ) : (
          <span className="text-base-content/60 text-sm">No image</span>
        )}
      </div>

      {/* Item details */}
      <div className="flex-1 min-w-0 flex gap-3">
        <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {/* Item name */}
            <h3 className="text-lg md:text-xl font-medium wrap-break-word line-clamp-2">
              {item.quantity > 1 && (
                <span className="text-base text-base-content/40 font-normal mr-2">×{item.quantity}</span>
              )}
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="hover:text-primary transition-colors"
                >
                  {item.name}
                  <ExternalLink className="inline-block ml-1.5 h-[1em] w-[1em] align-baseline relative -top-[0.05em]" />
                </a>
              ) : (
                item.name
              )}
            </h3>

            {/* Subtitle (e.g., "Ideated by User") */}
            {subtitle && (
              <div className="text-xs text-base-content/50 mt-0.5">{subtitle}</div>
            )}

            {/* Badges */}
            {hasBadges && (
              <>
                {/* Mobile: horizontal scroll */}
                <div className="mt-1 md:hidden">
                  <AutoPanScroll>{badges}</AutoPanScroll>
                </div>
                {/* Desktop: flex-wrap */}
                <div className="mt-1 hidden md:flex flex-wrap items-center gap-2">
                  {badges}
                </div>
              </>
            )}
          </div>
          {/* Actions menu for owner/collaborator */}
          {canManageItem && (
            <Menu shadow="md" position="bottom-end">
              <Menu.Target>
                <Button variant="ghost" size="icon" className="h-8 w-8 p-0 shrink-0" title="Item actions">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </Menu.Target>
              <Menu.Dropdown className="min-w-[150px]">
                <Menu.Item onClick={() => onEdit?.(item)}>
                  <div className="flex items-center gap-2">
                    <Pencil className="h-4 w-4" />
                    <span>Edit</span>
                  </div>
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item onClick={() => onDelete?.(item)} color="red">
                  <div className="flex items-center gap-2">
                    <Trash2 className="h-4 w-4" />
                    <span>Delete</span>
                  </div>
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          )}
        </div>

        {/* Notes */}
        {item.notes && (
          <p className="text-base-content/60 mt-1.5 text-base whitespace-pre-line">
            {item.notes
              .split('\n')
              .map(line => line.trim())
              .filter(line => line.length > 0)
              .join('\n')}
          </p>
        )}

        {/* Reactions + Comments row (for group context) */}
        {groupId && (
          <div className="mt-2 flex items-center gap-3 flex-wrap">
            {/* Reaction badges - hidden on desktop unless active/unread/expanded, shown on hover */}
            {onToggleReaction && (
              <div className={cn(
                "flex items-center transition-opacity duration-200",
                !shouldAlwaysShowControls && "md:opacity-0 md:group-hover/item:opacity-100"
              )}>
                <ItemReactionBar
                  itemId={item.id}
                  reactionSummary={reactionSummary}
                  onToggleReaction={onToggleReaction}
                  isToggling={isTogglingReaction}
                />
              </div>
            )}

            {/* See comments link */}
            {onToggleComments && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleComments();
                }}
                className={cn(
                  "comments-toggle-button inline-flex items-center gap-1.5 text-sm text-base-content/60 hover:text-base-content transition-opacity duration-200",
                  // Always show if unread comments, otherwise hide on desktop until hover
                  !shouldAlwaysShowControls && "md:opacity-0 md:group-hover/item:opacity-100"
                )}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>
                  {isCommentsExpanded
                    ? 'Hide comments'
                    : commentCount
                      ? 'See comments'
                      : 'Add a comment'
                  }
                </span>
                {/* Unread badge with glow effect */}
                {!isCommentsExpanded && unreadCount != null && unreadCount > 0 && (
                  <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-content animate-pulse shadow-[0_0_8px_rgba(var(--p)/0.6)]">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

          </div>
        )}
        </div>

        {/* Join Group Dib Button - Floating Right */}
        {canDib && hasGroupDib() && !isUserInGroupDib() && !isItemDibbedByCurrentUser() && (
          <div className="group-dib-join-button shrink-0 self-start">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (isPeekProofModeActive()) {
                  showPeekProofToast();
                } else {
                  onJoinGroupDib?.(item, e.currentTarget.getBoundingClientRect());
                }
              }}
              disabled={!onJoinGroupDib}
              className="rounded bg-secondary px-4 py-2 flex flex-col items-center justify-center gap-0.5 transition-all hover:bg-secondary/90 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden min-w-20"
            >
              {/* Corner ribbon */}
              <div className="absolute top-0 right-0 h-12 w-12 pointer-events-none">
                <div className="absolute transform rotate-45 bg-accent text-accent-content text-center font-bold py-0.5 right-[-26px] top-1.5 w-20 text-[10px] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.4)]">
                  join
                </div>
              </div>
              <Users className="h-5 w-5 text-secondary-content" />
              <span className="text-xs font-semibold text-secondary-content">group dib</span>
              <span className="group-dib-participants text-[10px] text-secondary-content/70 flex items-center gap-0.5">
                {getGroupDibParticipantCount()} / <Infinity className="h-3 w-3 inline" />
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Dib button section */}
      {canDib && !(hasGroupDib() && !isUserInGroupDib() && !isItemDibbedByCurrentUser()) && (
        <div className="shrink-0 flex flex-col items-center">
          {/* User is part of a group dib */}
          {isUserInGroupDib() ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                // Both initiators and participants open settings dialog
                // Leave/Disband actions are available within the settings dialog
                onGroupDibSettings?.(item);
              }}
              className={cn(
                'group-dib-button rounded bg-secondary/20 border-2 border-secondary flex flex-col items-center justify-center gap-0.5 md:gap-1 relative transition-all hover:bg-secondary/30',
                buttonSize
              )}
            >
              <Users className="h-5 w-5 md:h-6 md:w-6 text-secondary" />
              <span className="text-xs md:text-sm font-medium text-secondary">group dib!</span>
              <span className="group-dib-participants text-[10px] md:text-xs text-base-content/60 flex items-center gap-0.5">
                {getGroupDibParticipantCount()} / <Infinity className="h-3 w-3 inline" />
              </span>
              <div className="group-dib-settings absolute top-1 right-1 p-1 rounded-full hover:bg-secondary/30 transition-colors">
                <Settings className="h-3 w-3 md:h-3.5 md:w-3.5 text-secondary" />
              </div>
            </button>
          ) : isItemDibbedByCurrentUser() ? (
            /* User dibbed individually */
            <button
              onClick={() => isPeekProofModeActive() ? showPeekProofToast() : onUndoDibs?.(item)}
              disabled={isDibPending || !onUndoDibs}
              className={cn(
                'dib-button-dibbed rounded bg-success/20 border-2 border-success flex flex-col items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-error/20 hover:border-error disabled:opacity-50 group/dib',
                buttonSize
              )}
            >
              <Check className="dib-icon-check h-6 w-6 md:h-8 md:w-8 text-success group-hover/dib:hidden" />
              <Gift className="dib-icon-gift hidden h-6 w-6 md:h-8 md:w-8 text-primary" />
              <X className="h-6 w-6 md:h-8 md:w-8 text-error hidden group-hover/dib:block" />
              <span className="text-xs md:text-sm font-medium text-success group-hover/dib:text-error">
                <span className="dib-text-dibbed group-hover/dib:hidden">dibbed!</span>
                <span className="dib-text-standard hidden text-primary">dib gift</span>
                <span className="hidden group-hover/dib:inline">undo</span>
              </span>
            </button>
          ) : !isItemFullyClaimed() ? (
            /* Item has available quantity - show dib button */
            item.quantity === 1 && isGroupDibEligible() ? (
              /* Single quantity eligible item - show dib button + group dib row */
              <div className={cn('flex flex-col gap-0.5 md:gap-1', buttonSize)}>
                <button
                  onClick={(e) => isPeekProofModeActive() ? showPeekProofToast() : onCallDibs?.(item, e.currentTarget.getBoundingClientRect())}
                  disabled={isDibPending || !onCallDibs}
                  className="dib-button-standard flex-1 rounded bg-primary flex flex-col items-center justify-center gap-0.5 transition-all hover:bg-primary/90 hover:scale-105 hover:rotate-2 group disabled:opacity-50"
                >
                  <Gift className="h-5 w-5 md:h-6 md:w-6 text-primary-content transition-transform group-hover:scale-110" />
                  <span className="text-xs md:text-sm font-semibold text-primary-content">dib gift</span>
                </button>
                <div className="group-dib-info flex flex-row gap-1 md:gap-1.5 h-6 md:h-7 items-center">
                  <button
                    onClick={(e) => isPeekProofModeActive() ? showPeekProofToast() : onStartGroupDib?.(item, e.currentTarget.getBoundingClientRect())}
                    disabled={!onStartGroupDib}
                    className="flex-1 h-full rounded bg-secondary/80 flex items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Users className="h-3 w-3 md:h-3.5 md:w-3.5 text-secondary-content" />
                    <span className="text-[10px] md:text-xs font-medium text-secondary-content">group</span>
                  </button>
                  <Tooltip label="Group dibs let multiple people chip in together for expensive gifts!" position="left">
                    <button className="flex h-3.5 w-3.5 md:h-4 md:w-4 items-center justify-center rounded-full bg-base-content/15 text-[10px] md:text-xs font-bold text-base-content hover:bg-base-content/25">
                      ?
                    </button>
                  </Tooltip>
                </div>
              </div>
            ) : (
              /* Multi-quantity or ineligible - regular dib button */
              <button
                onClick={(e) => isPeekProofModeActive() ? showPeekProofToast() : onCallDibs?.(item, e.currentTarget.getBoundingClientRect())}
                disabled={isDibPending || !onCallDibs}
                className={cn(
                  'dib-button-standard rounded bg-primary flex flex-col items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-primary/90 hover:scale-105 hover:rotate-2 group disabled:opacity-50',
                  buttonSize
                )}
              >
                <Gift className="h-6 w-6 md:h-8 md:w-8 text-primary-content transition-transform group-hover:scale-110" />
                <span className="text-xs md:text-sm font-semibold text-primary-content">dib gift</span>
              </button>
            )
          ) : (
            /* Already claimed by someone else */
            (() => {
              const tooltipLabel = getSingleDibberDisplayName() || 'Dibbed';
              const isPeekProof = isPeekProofModeActive();
              const buttonContent = (
                <div
                  className={cn('dib-button-claimed rounded border-2 border-base-300 bg-base-200 flex flex-col items-center justify-center gap-0.5 md:gap-1 cursor-default', buttonSize)}
                  onClick={isPeekProof ? showPeekProofToast : undefined}
                  role={isPeekProof ? 'button' : undefined}
                  tabIndex={isPeekProof ? 0 : undefined}
                >
                  <Check className="dib-icon-check h-6 w-6 md:h-8 md:w-8 text-base-content/40" />
                  <Gift className="dib-icon-gift hidden h-6 w-6 md:h-8 md:w-8 text-primary" />
                  <span className="dib-text-dibbed text-xs md:text-sm text-base-content/50">dibbed</span>
                  <span className="dib-text-standard hidden text-xs md:text-sm font-semibold text-primary">dib gift</span>
                </div>
              );
              // Don't show tooltip in peek-proof mode to avoid revealing who dibbed
              return isPeekProof ? buttonContent : (
                <Tooltip label={tooltipLabel} position="left">
                  {buttonContent}
                </Tooltip>
              );
            })()
          )}

          {/* Claimed count indicator */}
          {(() => {
            const claimedQuantity = dibsArray.reduce((sum, dib) => sum + (dib.quantity || 1), 0);
            if (claimedQuantity > 0 && item.quantity > 1) {
              return (
                <span className="claimed-quantity-indicator mt-1 text-xs md:text-sm text-base-content/50">
                  {claimedQuantity}/{item.quantity}
                </span>
              );
            }
            return null;
          })()}
        </div>
      )}
    </div>
  );

  // Lightbox for viewing full image
  const lightbox = item.thumbnailUrl && (
    <ImageLightbox
      src={item.thumbnailUrl}
      alt={item.name}
      opened={lightboxOpen}
      onClose={() => setLightboxOpen(false)}
    />
  );

  // If renderWithoutCard is true, return just the content (for use inside DraggableItemCard)
  if (renderWithoutCard) {
    return (
      <>
        {content}
        {lightbox}
      </>
    );
  }

  // Otherwise, wrap in Card
  return (
    <>
      <Card
        className={cn(
          'border border-base-300',
          shouldDimCard && 'item-card-dimmed',
          className
        )}
        data-item-claimed={shouldDimCard}
      >
        <CardContent className="p-4 sm:p-6">
          {content}
        </CardContent>
      </Card>
      {lightbox}
    </>
  );
}
