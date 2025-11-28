'use client';

import { forwardRef } from 'react';
import Link from 'next/link';
import { Lightbulb, MapPin, Copy } from 'lucide-react';
import { Tooltip } from '@/shared/ui';
import { CopyableAddressLine } from './CopyableAddressLine';
import { notifications } from '@/shared/lib/toast';

interface ShippingAddress {
  name?: string | null;
  street?: string | null;
  street2?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  country?: string | null;
  specialInstructions?: string | null;
}

interface GiftInfoSectionProps {
  giftPreferences?: string | null;
  shippingAddress?: ShippingAddress | null;
  isOwner: boolean;
  hasDirectShipItems?: boolean;
  allowOfflistIdeas?: boolean;
  shakeGiftPreferences?: boolean;
  /** Custom handler for editing gift preferences (e.g., open modal instead of navigating) */
  onEditGiftPreferences?: () => void;
  /** Custom handler for editing shipping address (e.g., open modal instead of navigating) */
  onEditShippingAddress?: () => void;
}

export const GiftInfoSection = forwardRef<HTMLDivElement, GiftInfoSectionProps>(
  function GiftInfoSection(
    {
      giftPreferences,
      shippingAddress,
      isOwner,
      hasDirectShipItems = false,
      allowOfflistIdeas = true,
      shakeGiftPreferences = false,
      onEditGiftPreferences,
      onEditShippingAddress,
    },
    ref
  ) {
    // Determine visibility
    const showGiftIdeas = allowOfflistIdeas !== false && (isOwner || giftPreferences);
    const showShipping = isOwner || (shippingAddress?.street && hasDirectShipItems);

    // Don't render anything if neither section should be shown
    if (!showGiftIdeas && !showShipping) {
      return null;
    }

    const handleCopyFullAddress = async () => {
      if (!shippingAddress) return;
      const lines = [
        shippingAddress.name,
        shippingAddress.street,
        shippingAddress.street2,
        [shippingAddress.city, shippingAddress.state, shippingAddress.zipCode].filter(Boolean).join(', '),
        shippingAddress.country,
      ].filter(Boolean);
      await navigator.clipboard.writeText(lines.join('\n'));
      notifications.success('Address copied to clipboard');
    };

    return (
      <div className="mt-4 flex flex-col sm:flex-row gap-3">
        {/* Gift Preferences - Takes 3/4 width */}
        {showGiftIdeas && (
          <div
            ref={ref}
            className={`flex-1 sm:flex-[3] rounded-lg border border-accent/20 bg-accent/5 px-3 py-2.5 transition-transform ${shakeGiftPreferences ? 'animate-shake' : ''}`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-accent shrink-0" />
                <span className="text-xs font-semibold text-accent uppercase tracking-wide">Offlist Ideas</span>
              </div>
              {isOwner && (
                onEditGiftPreferences ? (
                  <button
                    type="button"
                    onClick={onEditGiftPreferences}
                    className="text-xs text-accent hover:underline shrink-0"
                  >
                    Edit
                  </button>
                ) : (
                  <Link href="/account#gift-preferences" className="text-xs text-accent hover:underline shrink-0">
                    Edit
                  </Link>
                )
              )}
            </div>
            <div className="pl-6">
              {giftPreferences ? (
                <p className="text-sm text-base-content leading-relaxed line-clamp-3">
                  {giftPreferences}
                </p>
              ) : (
                <p className="text-sm text-base-content/60 italic">
                  No gift preferences set
                </p>
              )}
            </div>
          </div>
        )}

        {/* Shipping Address - Takes 1/3 width */}
        {showShipping && (
          <div className="flex-1 sm:min-w-[33%] rounded-lg border border-base-300 bg-base-200/50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-base-content/80 shrink-0" />
                <span className="text-xs font-semibold text-base-content/80 uppercase tracking-wide">Shipping</span>
              </div>
              {isOwner ? (
                onEditShippingAddress ? (
                  <button
                    type="button"
                    onClick={onEditShippingAddress}
                    className="text-xs text-primary hover:underline shrink-0"
                  >
                    Edit
                  </button>
                ) : (
                  <Link href="/account#shipping-address" className="text-xs text-primary hover:underline shrink-0">
                    Edit
                  </Link>
                )
              ) : shippingAddress?.street && (
                <Tooltip label="Copy full address">
                  <button
                    type="button"
                    onClick={handleCopyFullAddress}
                    className="btn btn-ghost btn-xs gap-1"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </Tooltip>
              )}
            </div>
            <div className="pl-6">
              {shippingAddress?.street ? (
                <div className="space-y-0.5">
                  {shippingAddress.name && (
                    <CopyableAddressLine
                      text={shippingAddress.name}
                      className="block text-sm text-base-content font-medium"
                    />
                  )}
                  <CopyableAddressLine
                    text={shippingAddress.street}
                    className="block text-sm text-base-content"
                  />
                  {shippingAddress.street2 && (
                    <CopyableAddressLine
                      text={shippingAddress.street2}
                      className="block text-sm text-base-content"
                    />
                  )}
                  {(shippingAddress.city || shippingAddress.state || shippingAddress.zipCode) && (
                    <CopyableAddressLine
                      text={[
                        shippingAddress.city,
                        shippingAddress.state,
                        shippingAddress.zipCode
                      ].filter(Boolean).join(', ')}
                      className="block text-sm text-base-content"
                    />
                  )}
                  {shippingAddress.country && (
                    <CopyableAddressLine
                      text={shippingAddress.country}
                      className="block text-sm text-base-content"
                    />
                  )}
                  {shippingAddress.specialInstructions && (
                    <p className="text-xs text-base-content/70 italic mt-1">
                      {shippingAddress.specialInstructions}
                    </p>
                  )}
                </div>
              ) : isOwner ? (
                <p className="text-sm text-base-content/60 italic">
                  No shipping address set
                </p>
              ) : null}
            </div>
          </div>
        )}
      </div>
    );
  }
);
