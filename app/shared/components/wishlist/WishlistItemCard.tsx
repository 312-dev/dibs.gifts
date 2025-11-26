'use client';

import { useCallback } from 'react';
import { useSession } from 'next-auth/react';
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
} from 'lucide-react';
import { Badge, Tooltip, Card, CardContent, Button, Menu } from '@/shared/ui';
import { cn } from '@/lib/utils/cn';
import { AutoPanScroll } from '@/shared/components/AutoPanScroll';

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
  dibs: Array<{
    id: string;
    type: 'INDIVIDUAL' | 'GROUP_INITIATOR' | 'GROUP_PARTICIPANT';
    quantity: number;
    purchased: boolean;
    userId: string;
    groupId: string | null;
    targetParticipants?: number;
    user?: { email: string; displayName?: string | null };
  }>;
  hasDibs: boolean;
  totalClaimed: number;
}

interface WishlistItemCardProps {
  item: WishlistItemData;
  /** If true, shows dibs buttons. If false, item is view-only */
  canDib?: boolean;
  /** Called when user wants to dib this item */
  onCallDibs?: (item: WishlistItemData) => void;
  /** Called when user wants to undo their dib */
  onUndoDibs?: (item: WishlistItemData) => void;
  /** Called when user wants to start a group dib */
  onStartGroupDib?: (item: WishlistItemData) => void;
  /** Called when user wants to join an existing group dib */
  onJoinGroupDib?: (item: WishlistItemData) => void;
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
  className?: string;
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
  className,
}: WishlistItemCardProps) {
  const { data: session } = useSession();

  // Dib helper functions
  const dibsArray = item.dibs || [];

  const isItemDibbed = dibsArray.length > 0;

  const isItemFullyClaimed = useCallback(() => {
    const claimedQuantity = dibsArray.reduce((sum, dib) => sum + (dib.quantity || 1), 0);
    return claimedQuantity >= item.quantity;
  }, [dibsArray, item.quantity]);

  const isItemDibbedByCurrentUser = useCallback(() => {
    return dibsArray.some(
      (dib) => dib.type === 'INDIVIDUAL' && dib.user?.email === session?.user?.email
    );
  }, [dibsArray, session?.user?.email]);

  const hasGroupDib = useCallback(() => {
    return dibsArray.some(
      (dib) => dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    );
  }, [dibsArray]);

  const isUserInGroupDib = useCallback(() => {
    return dibsArray.some(
      (dib) =>
        (dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT') &&
        dib.user?.email === session?.user?.email
    );
  }, [dibsArray, session?.user?.email]);

  const isUserGroupDibInitiator = useCallback(() => {
    return dibsArray.some(
      (dib) => dib.type === 'GROUP_INITIATOR' && dib.user?.email === session?.user?.email
    );
  }, [dibsArray, session?.user?.email]);

  const getGroupDibInitiator = useCallback(() => {
    return dibsArray.find((dib) => dib.type === 'GROUP_INITIATOR');
  }, [dibsArray]);

  const getGroupDibParticipantCount = useCallback(() => {
    return dibsArray.filter(
      (dib) => dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    ).length;
  }, [dibsArray]);

  const isGroupDibEligible = useCallback(() => {
    const price = item.price ? Number(item.price) : 0;
    return price > 30 || price === 0;
  }, [item.price]);

  // Badge rendering
  const colorHex = item.colorHex;
  const hasValidHex = colorHex && /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(colorHex);
  const hasBadges = item.price != null || item.size || item.color || shipDirectlyToOwner;

  const badges = (
    <>
      {item.price != null && (
        <Badge className="bg-success/15 text-success border-success/30 font-semibold text-xs shrink-0">
          ${Number(item.price).toFixed(2)}
        </Badge>
      )}
      {item.size && (
        <Tooltip label="Size">
          <Badge variant="outline" className="text-xs gap-1 shrink-0">
            <Ruler className="h-3 w-3" />
            {item.size}
          </Badge>
        </Tooltip>
      )}
      {item.color && (
        <Tooltip label="Color">
          {hasValidHex ? (
            <Badge
              className="text-xs font-medium gap-1 shrink-0"
              style={{
                backgroundColor: colorHex,
                color: getContrastColor(colorHex!),
                borderColor: colorHex,
              }}
            >
              <Paintbrush className="h-3 w-3" />
              {item.color}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs gap-1 shrink-0">
              <Paintbrush className="h-3 w-3" />
              {item.color}
            </Badge>
          )}
        </Tooltip>
      )}
      {shipDirectlyToOwner && (
        <Tooltip label={shippingAddress ? `Ship to: ${shippingAddress.city}, ${shippingAddress.state}` : 'Ship directly to recipient'}>
          <Badge className="text-xs gap-1 bg-warning/15 text-warning border-warning/30 cursor-pointer shrink-0 whitespace-nowrap">
            <Package className="h-3 w-3" />
            Ship to me
          </Badge>
        </Tooltip>
      )}
    </>
  );

  const buttonSize = 'h-20 w-20 md:h-24 md:w-24';

  // Only dim the card if fully claimed AND current user is not involved
  const shouldDimCard = isItemFullyClaimed() && !isUserInGroupDib() && !isItemDibbedByCurrentUser();

  return (
    <Card
      className={cn(
        'border border-base-300',
        shouldDimCard && 'opacity-60',
        className
      )}
    >
      <CardContent className="p-4 sm:p-6">
        <div className="flex gap-3 md:gap-4">
          {/* Thumbnail */}
          <div className="flex bg-base-200 relative h-16 w-16 md:h-24 md:w-24 shrink-0 items-center justify-center rounded">
            {item.thumbnailUrl ? (
              <img
                src={item.thumbnailUrl}
                alt={item.name}
                className="h-full w-full rounded object-cover"
              />
            ) : (
              <span className="text-base-content/60 text-[10px] md:text-sm">No image</span>
            )}
          </div>

          {/* Item details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                {/* Item name */}
                <h3 className="text-base md:text-lg font-medium break-words line-clamp-2">
                  {item.quantity > 1 && (
                    <span className="text-sm text-base-content/40 font-normal mr-2">×{item.quantity}</span>
                  )}
                  {item.name}
                </h3>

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
              <p className="text-base-content/60 mt-1 text-sm line-clamp-2 md:line-clamp-none">
                {item.notes}
              </p>
            )}

            {/* Bottom row: View product link */}
            <div className="mt-2 flex items-center gap-3 flex-wrap">
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline"
                >
                  View Product →
                </a>
              )}
            </div>
          </div>

          {/* Dib button section */}
          {canDib && (
            <div className="shrink-0 flex flex-col items-center">
              {/* User is part of a group dib */}
              {isUserInGroupDib() ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    // If user is initiator, always open settings
                    // If user is participant and clicks settings icon, open settings
                    // Otherwise participant clicking main area opens leave dialog
                    const target = e.target as HTMLElement;
                    if (isUserGroupDibInitiator() || target.closest('[data-group-dib-settings]')) {
                      onGroupDibSettings?.(item);
                    } else {
                      onLeaveGroupDib?.(item);
                    }
                  }}
                  className={cn(
                    'rounded bg-secondary/20 border-2 border-secondary flex flex-col items-center justify-center gap-0.5 md:gap-1 relative transition-all hover:bg-secondary/30',
                    buttonSize
                  )}
                >
                  <Users className="h-5 w-5 md:h-6 md:w-6 text-secondary" />
                  <span className="text-[10px] md:text-xs font-medium text-secondary">group dibbed!</span>
                  <span className="text-[9px] md:text-[10px] text-base-content/60">
                    {getGroupDibParticipantCount()}/{getGroupDibInitiator()?.targetParticipants || '?'}
                  </span>
                  <div data-group-dib-settings className="absolute top-1 right-1 p-1 rounded-full hover:bg-secondary/30 transition-colors">
                    <Settings className="h-3 w-3 md:h-3.5 md:w-3.5 text-secondary" />
                  </div>
                </button>
              ) : isItemDibbedByCurrentUser() ? (
                /* User dibbed individually */
                <button
                  onClick={() => onUndoDibs?.(item)}
                  disabled={isDibPending || !onUndoDibs}
                  className={cn(
                    'rounded bg-success/20 border-2 border-success flex flex-col items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-error/20 hover:border-error disabled:opacity-50 group/dib',
                    buttonSize
                  )}
                >
                  <Check className="h-6 w-6 md:h-8 md:w-8 text-success group-hover/dib:hidden" />
                  <X className="h-6 w-6 md:h-8 md:w-8 text-error hidden group-hover/dib:block" />
                  <span className="text-[10px] md:text-xs font-medium text-success group-hover/dib:text-error">
                    <span className="group-hover/dib:hidden">dibbed!</span>
                    <span className="hidden group-hover/dib:inline">undo</span>
                  </span>
                </button>
              ) : hasGroupDib() ? (
                /* Item has an active group dib - show join button */
                <div className={cn('flex flex-col gap-0.5 md:gap-1', buttonSize)}>
                  <button
                    onClick={() => onJoinGroupDib?.(item)}
                    disabled={!onJoinGroupDib}
                    className="flex-1 rounded bg-secondary flex flex-col items-center justify-center gap-0.5 transition-all hover:bg-secondary/90 hover:scale-105 group disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Users className="h-5 w-5 md:h-6 md:w-6 text-secondary-content transition-transform group-hover:scale-110" />
                    <span className="text-[10px] md:text-[11px] font-semibold text-secondary-content">join group</span>
                  </button>
                  <div className="h-4 md:h-5 flex items-center justify-center text-[9px] md:text-[10px] text-base-content/60">
                    {getGroupDibParticipantCount()}/{getGroupDibInitiator()?.targetParticipants || '?'} joined
                  </div>
                </div>
              ) : !isItemDibbed ? (
                /* Item not claimed - show dib button */
                item.quantity === 1 && isGroupDibEligible() ? (
                  /* Single quantity eligible item - show dib button + group dib row */
                  <div className={cn('flex flex-col gap-0.5 md:gap-1', buttonSize)}>
                    <button
                      onClick={() => onCallDibs?.(item)}
                      disabled={isDibPending || !onCallDibs}
                      className="flex-1 rounded bg-primary flex flex-col items-center justify-center gap-0.5 transition-all hover:bg-primary/90 hover:scale-105 hover:rotate-2 group disabled:opacity-50"
                    >
                      <Gift className="h-5 w-5 md:h-6 md:w-6 text-primary-content transition-transform group-hover:scale-110" />
                      <span className="text-[10px] md:text-[11px] font-semibold text-primary-content">dib gift</span>
                    </button>
                    <div className="flex flex-row gap-1 md:gap-1.5 h-6 md:h-7 items-center">
                      <button
                        onClick={() => onStartGroupDib?.(item)}
                        disabled={!onStartGroupDib}
                        className="flex-1 h-full rounded bg-secondary/80 flex items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Users className="h-3 w-3 md:h-3.5 md:w-3.5 text-secondary-content" />
                        <span className="text-[9px] md:text-[10px] font-medium text-secondary-content">group</span>
                      </button>
                      <Tooltip label="Group dibs let multiple people chip in together for expensive gifts!" position="left">
                        <button className="flex h-3.5 w-3.5 md:h-4 md:w-4 items-center justify-center rounded-full bg-base-content/15 text-[9px] md:text-[10px] font-bold text-base-content hover:bg-base-content/25">
                          ?
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                ) : (
                  /* Multi-quantity or ineligible - regular dib button */
                  <button
                    onClick={() => onCallDibs?.(item)}
                    disabled={isDibPending || !onCallDibs}
                    className={cn(
                      'rounded bg-primary flex flex-col items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-primary/90 hover:scale-105 hover:rotate-2 group disabled:opacity-50',
                      buttonSize
                    )}
                  >
                    <Gift className="h-6 w-6 md:h-8 md:w-8 text-primary-content transition-transform group-hover:scale-110" />
                    <span className="text-[10px] md:text-xs font-semibold text-primary-content">dib gift</span>
                  </button>
                )
              ) : (
                /* Already claimed by someone else */
                <div className={cn('rounded bg-base-200 flex flex-col items-center justify-center gap-0.5 md:gap-1', buttonSize)}>
                  <Check className="h-6 w-6 md:h-8 md:w-8 text-base-content/40" />
                  <span className="text-[10px] md:text-xs text-base-content/50">dibbed</span>
                </div>
              )}

              {/* Claimed count indicator */}
              {(() => {
                const claimedQuantity = dibsArray.reduce((sum, dib) => sum + (dib.quantity || 1), 0);
                if (claimedQuantity > 0 && item.quantity > 1) {
                  return (
                    <span className="mt-1 text-[10px] md:text-xs text-base-content/50">
                      {claimedQuantity}/{item.quantity}
                    </span>
                  );
                }
                return null;
              })()}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
