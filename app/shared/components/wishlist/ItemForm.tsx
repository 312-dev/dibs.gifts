'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Input,
  Label,
  Textarea,
  Button,
  Select,
  ColorPicker,
  Tooltip,
} from '@/shared/ui';
import {
  RefreshCw,
  X,
  Image as ImageIcon,
  AlertTriangle,
  Eye,
  EyeOff,
  Users,
  Info,
  Expand,
} from 'lucide-react';
import { ImageLightbox } from '@/shared/ui';

export interface ItemFormData {
  name: string;
  url: string;
  price: string;
  quantity: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  notes: string;
  thumbnailUrl: string;
  size: string;
  color: string;
  colorHex: string;
  shipDirectlyToOwner: boolean;
  // Idea-specific fields
  visibility?: 'visible' | 'chip-in' | 'hidden';
}

export const EMPTY_ITEM_FORM_DATA: ItemFormData = {
  name: '',
  url: '',
  price: '',
  quantity: '1',
  priority: 'MEDIUM',
  notes: '',
  thumbnailUrl: '',
  size: '',
  color: '',
  colorHex: '',
  shipDirectlyToOwner: false,
  visibility: 'visible',
};

export const EMPTY_IDEA_FORM_DATA: ItemFormData = {
  name: '',
  url: '',
  price: '',
  quantity: '1',
  priority: 'MEDIUM',
  notes: '',
  thumbnailUrl: '',
  size: '',
  color: '',
  colorHex: '',
  shipDirectlyToOwner: false,
  visibility: 'visible',
};

interface ItemFormProps {
  data: ItemFormData;
  onChange: (data: ItemFormData) => void;
  onSubmit: () => void;
  onFetchMetadata: () => void;
  onImageUpload: (file: File) => void;
  isFetchingMetadata: boolean;
  hasShippingAddress: boolean;
  imageInputId: string;
  /** Called when the URL field loses focus - used to cancel in-flight fetch */
  onCancelFetch?: () => void;
  /** Mode: 'item' (default) shows all fields, 'idea' hides priority/size/color/ship-to-me and shows visibility options */
  mode?: 'item' | 'idea';
  /** Hide visibility options in idea mode (used when editing existing offlist items - visibility managed through dib interface) */
  hideVisibilityOptions?: boolean;
  /** If true, this is a public list not part of a group - only 'hidden' visibility is available */
  isPublicList?: boolean;
  /** Suggested name from metadata (shown as "Replace with..." link) */
  suggestedName?: string | null;
  /** Callback when user accepts the suggested name */
  onAcceptSuggestedName?: () => void;
  /** Suggested image from metadata (shown as "Use image from URL?" link) */
  suggestedImage?: string | null;
  /** Callback when user accepts the suggested image */
  onAcceptSuggestedImage?: () => void;
}

export function ItemForm({
  data,
  onChange,
  onSubmit,
  onFetchMetadata,
  onImageUpload,
  isFetchingMetadata,
  hasShippingAddress,
  imageInputId,
  onCancelFetch,
  mode = 'item',
  hideVisibilityOptions = false,
  isPublicList = false,
  suggestedName,
  onAcceptSuggestedName,
  suggestedImage,
  onAcceptSuggestedImage,
}: ItemFormProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Track URL at time of focus to detect changes on blur
  const urlOnFocusRef = useRef<string>('');
  const isUrlFocusedRef = useRef(false);

  // Handle URL field focus - cancel any in-flight fetch and store current URL
  const handleUrlFocus = useCallback(() => {
    isUrlFocusedRef.current = true;
    urlOnFocusRef.current = data.url;
    // If a fetch is in progress and user clicks back into URL field, cancel it
    if (isFetchingMetadata && onCancelFetch) {
      onCancelFetch();
    }
  }, [data.url, isFetchingMetadata, onCancelFetch]);

  // Handle URL field blur - auto-fetch if URL changed and is valid
  const handleUrlBlur = useCallback(() => {
    isUrlFocusedRef.current = false;
    const urlChanged = data.url !== urlOnFocusRef.current;
    const hasValidUrl = data.url && data.url.trim().length > 0;

    // Auto-fetch if URL changed and we have a valid URL
    if (urlChanged && hasValidUrl && !isFetchingMetadata) {
      // Small delay to allow click on the manual fetch button to take precedence
      setTimeout(() => {
        // Only fetch if still not focused (user didn't immediately click back)
        if (!isUrlFocusedRef.current) {
          onFetchMetadata();
        }
      }, 100);
    }
  }, [data.url, isFetchingMetadata, onFetchMetadata]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      onImageUpload(file);
    }
  };

  const handleImageClick = () => {
    document.getElementById(imageInputId)?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImageUpload(file);
  };

  return (
    <div className="space-y-3">
      {/* Thumbnail - horizontal rectangle */}
      <div
        className={`relative flex h-40 w-full items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
          isDragging
            ? 'border-primary bg-primary/10'
            : data.thumbnailUrl
              ? 'border-transparent'
              : 'border-base-content/25 hover:border-primary/50 cursor-pointer'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={data.thumbnailUrl ? undefined : handleImageClick}
      >
        {data.thumbnailUrl ? (
          <div className="relative h-full w-full group/thumb">
            {/* Clickable image area for lightbox */}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="block h-full w-full cursor-zoom-in"
              aria-label="View full image"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={data.thumbnailUrl}
                alt="Thumbnail"
                className="h-full w-full rounded-lg object-cover"
                onError={() => onChange({ ...data, thumbnailUrl: '' })}
              />
              {/* Expand icon - bottom right corner */}
              <div className="absolute bottom-2 right-2 p-1.5 rounded bg-base-100/80 text-base-content/70 group-hover/thumb:bg-base-100 group-hover/thumb:text-base-content transition-colors">
                <Expand className="h-4 w-4" />
              </div>
            </button>
            {/* Action buttons - top right */}
            <div className="absolute top-1 right-1 flex gap-1">
              <button
                type="button"
                className="bg-base-100/80 hover:bg-base-100 text-base-content/70 hover:text-base-content rounded-full p-1.5 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  handleImageClick();
                }}
                title="Change image"
              >
                <ImageIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="bg-error text-error-content hover:bg-error/90 rounded-full p-1.5 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange({ ...data, thumbnailUrl: '' });
                }}
                title="Remove image"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-base-content/60">
            <ImageIcon className="h-6 w-6" />
            <p className="text-sm">Drop or click to add image</p>
          </div>
        )}
      </div>
      {suggestedImage && onAcceptSuggestedImage && (
        <button
          type="button"
          onClick={onAcceptSuggestedImage}
          className="text-xs text-primary hover:underline"
        >
          Use image from URL?
        </button>
      )}
      <input
        id={imageInputId}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Form Fields */}
      <div>
        <Label htmlFor="itemName">Item Name *</Label>
        <Input
          id="itemName"
          size="sm"
          value={data.name}
          onChange={(e) => onChange({ ...data, name: e.target.value })}
          placeholder="e.g., Wireless Headphones"
          onEnterSubmit={() => data.name.trim() && onSubmit()}
        />
        {suggestedName && onAcceptSuggestedName && (
          <button
            type="button"
            onClick={onAcceptSuggestedName}
            className="text-xs text-primary hover:underline mt-1"
          >
            Replace with &ldquo;{suggestedName}&rdquo;?
          </button>
        )}
      </div>
      <div>
        <Label htmlFor="itemUrl">URL</Label>
        <div className="flex gap-2">
          <Input
            id="itemUrl"
            size="sm"
            value={data.url}
            onChange={(e) => onChange({ ...data, url: e.target.value })}
            onFocus={handleUrlFocus}
            onBlur={handleUrlBlur}
            placeholder="https://..."
            className="flex-1"
            onEnterSubmit={() => data.name.trim() && onSubmit()}
          />
          {isFetchingMetadata ? (
            <div className="flex items-center justify-center w-9 h-9">
              <RefreshCw className="h-4 w-4 animate-spin text-primary" />
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onFetchMetadata}
              disabled={!data.url}
              title="Fetch details from URL"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="itemPrice">Price</Label>
          <Input
            id="itemPrice"
            size="sm"
            type="number"
            step="0.01"
            value={data.price}
            onChange={(e) => onChange({ ...data, price: e.target.value })}
            placeholder="0.00"
            onEnterSubmit={() => data.name.trim() && onSubmit()}
          />
        </div>
        <div>
          <Label htmlFor="itemQuantity">Quantity</Label>
          <Input
            id="itemQuantity"
            size="sm"
            type="number"
            min="1"
            value={data.quantity}
            onChange={(e) => onChange({ ...data, quantity: e.target.value })}
            placeholder="1"
            onEnterSubmit={() => data.name.trim() && onSubmit()}
          />
        </div>
      </div>
      {/* Priority (item mode only) + Size/Color (both modes) */}
      <div className={`grid gap-2 ${mode === 'item' ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {mode === 'item' && (
          <div>
            <Label htmlFor="itemPriority">Priority</Label>
            <Select
              id="itemPriority"
              size="sm"
              value={data.priority}
              onChange={(e) =>
                onChange({ ...data, priority: e.target.value as 'LOW' | 'MEDIUM' | 'HIGH' })
              }
              data={[
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
              ]}
            />
          </div>
        )}
        <div>
          <Label htmlFor="itemSize">Size</Label>
          <Input
            id="itemSize"
            size="sm"
            value={data.size}
            onChange={(e) => onChange({ ...data, size: e.target.value })}
            placeholder="e.g., XL"
            onEnterSubmit={() => data.name.trim() && onSubmit()}
          />
        </div>
        <div>
          <Label htmlFor="itemColor">Color</Label>
          <ColorPicker
            id="itemColor"
            size="sm"
            value={data.color}
            onChange={(value) => onChange({ ...data, color: value })}
            hexValue={data.colorHex}
            onHexChange={(hex) => onChange({ ...data, colorHex: hex })}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="itemNotes">Notes</Label>
        <Textarea
          id="itemNotes"
          size="sm"
          value={data.notes}
          onChange={(e) => onChange({ ...data, notes: e.target.value })}
          placeholder={mode === 'idea' ? "Why this would be a great gift..." : "Any additional details..."}
          rows={2}
        />
      </div>

      {/* Visibility Options - only shown in idea mode when not editing existing items */}
      {mode === 'idea' && !hideVisibilityOptions && (
        <div className="space-y-2">
          <Label>Who can see this item?</Label>
          <div className="space-y-2">
            {/* Group members can see - disabled for public lists */}
            {isPublicList ? (
              <Tooltip label="Not available on public lists without a group">
                <label className="flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-not-allowed opacity-50 border-base-300">
                  <input
                    type="radio"
                    name="ideaVisibility"
                    checked={false}
                    disabled
                    className="radio radio-info radio-sm"
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium">Group members can see</span>
                    <p className="text-xs text-base-content/60">Others will see this as dibbed by you</p>
                  </div>
                  <Eye className="h-5 w-5 text-info shrink-0" />
                </label>
              </Tooltip>
            ) : (
              <label className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                data.visibility === 'visible'
                  ? 'border-info bg-info/10'
                  : 'border-base-300 hover:border-info/50'
              }`}>
                <input
                  type="radio"
                  name="ideaVisibility"
                  checked={data.visibility === 'visible'}
                  onChange={() => onChange({ ...data, visibility: 'visible' })}
                  className="radio radio-info radio-sm"
                />
                <div className="flex-1">
                  <span className="text-sm font-medium">Group members can see</span>
                  <p className="text-xs text-base-content/60">Others will see this as dibbed by you</p>
                </div>
                <Eye className="h-5 w-5 text-info shrink-0" />
              </label>
            )}

            {/* Group members can chip in - disabled for public lists */}
            {isPublicList ? (
              <Tooltip label="Not available on public lists without a group">
                <label className="flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-not-allowed opacity-50 border-base-300">
                  <input
                    type="radio"
                    name="ideaVisibility"
                    checked={false}
                    disabled
                    className="radio radio-success radio-sm"
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium">Group members can chip in</span>
                    <p className="text-xs text-base-content/60">Start a group gift others can join</p>
                  </div>
                  <Users className="h-5 w-5 text-success shrink-0" />
                </label>
              </Tooltip>
            ) : (
              <label className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                data.visibility === 'chip-in'
                  ? 'border-success bg-success/10'
                  : 'border-base-300 hover:border-success/50'
              }`}>
                <input
                  type="radio"
                  name="ideaVisibility"
                  checked={data.visibility === 'chip-in'}
                  onChange={() => onChange({ ...data, visibility: 'chip-in' })}
                  className="radio radio-success radio-sm"
                />
                <div className="flex-1">
                  <span className="text-sm font-medium">Group members can chip in</span>
                  <p className="text-xs text-base-content/60">Start a group gift others can join</p>
                </div>
                <Users className="h-5 w-5 text-success shrink-0" />
              </label>
            )}

            {/* Hidden - always available */}
            <label className={`flex items-center gap-3 cursor-pointer p-3 rounded-lg border transition-colors ${
              data.visibility === 'hidden' ? 'border-warning bg-warning/10' : 'border-base-300 hover:border-warning/50'
            }`}>
              <input
                type="radio"
                name="ideaVisibility"
                checked={data.visibility === 'hidden'}
                onChange={() => onChange({ ...data, visibility: 'hidden' })}
                className="radio radio-warning radio-sm"
              />
              <div className="flex-1">
                <span className="text-sm font-medium">Only you can see</span>
                <p className="text-xs text-base-content/60">Private to you - no one else can see this idea</p>
              </div>
              <EyeOff className="h-5 w-5 text-warning shrink-0" />
            </label>
          </div>

          {/* Info when chip-in selected */}
          {data.visibility === 'chip-in' && !isPublicList && (
            <div className="flex items-start gap-2 text-xs text-info bg-info/10 rounded-lg p-3">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Others can join and split the cost. As more people join, each share decreases. Price is optional.</span>
            </div>
          )}
        </div>
      )}

      {/* Ship Directly To Me - only shown in item mode */}
      {mode === 'item' && (
        <div className="space-y-2">
          <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-base-300 bg-base-200/30 px-3 py-2">
            <input
              type="checkbox"
              checked={data.shipDirectlyToOwner}
              onChange={(e) => onChange({ ...data, shipDirectlyToOwner: e.target.checked })}
              className="checkbox checkbox-sm checkbox-primary"
            />
            <div className="flex-1">
              <span className="text-sm font-medium">Ship directly to me</span>
              <p className="text-xs text-base-content/60">Show your shipping address to gift givers for this item</p>
            </div>
          </label>
          {data.shipDirectlyToOwner && !hasShippingAddress && (
            <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <p className="text-amber-700 dark:text-amber-500 font-medium">
                  No shipping address set
                </p>
                <p className="text-base-content/60 mt-0.5">
                  <Link href="/account#shipping-address" className="link link-primary font-medium">
                    Add a shipping address
                  </Link>
                  {' '}so gift givers know where to ship items.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lightbox for viewing full image */}
      {data.thumbnailUrl && (
        <ImageLightbox
          src={data.thumbnailUrl}
          alt={data.name || 'Item image'}
          opened={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
}
