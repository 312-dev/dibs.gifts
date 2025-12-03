"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Modal, Tabs, Button, Stack, Image, FileButton, Text, Loader, Input, ActionIcon } from '@/shared/ui';
import { Search, Upload, Image as ImageIcon } from 'lucide-react';
import { createApi } from 'unsplash-js';
import { Basic } from 'unsplash-js/dist/methods/photos/types';
import { notifications } from '@/shared/lib/toast';

interface BannerSelectorProps {
  open: boolean;
  onClose: () => void;
  onSelectUnsplash: (photoUrl: string, photoId: string, photographer: string) => Promise<void>;
  onUploadCustom: (file: File) => void;
}

const unsplash = createApi({
  accessKey: process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY || '',
});

export function BannerSelector({
  open,
  onClose,
  onSelectUnsplash,
  onUploadCustom,
}: BannerSelectorProps) {
  const [activeTab, setActiveTab] = useState<string>('unsplash');
  const [searchQuery, setSearchQuery] = useState('');
  const [photos, setPhotos] = useState<Basic[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Basic | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const validateAndProcessFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      notifications.error('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notifications.error('File size must be less than 5MB');
      return;
    }
    onUploadCustom(file);
    onClose();
  }, [onUploadCustom, onClose]);

  // Handle paste events for clipboard images
  useEffect(() => {
    if (!open || activeTab !== 'upload') return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) {
            validateAndProcessFile(file);
          }
          break;
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [open, activeTab, validateAndProcessFile]);

  // Drag and drop handlers
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set dragging to false if we're leaving the drop zone entirely
    if (dropZoneRef.current && !dropZoneRef.current.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      validateAndProcessFile(files[0]);
    }
  }, [validateAndProcessFile]);

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const result = await unsplash.search.getPhotos({
        query: searchQuery,
        page: 1,
        perPage: 12,
        orientation: 'landscape',
      });

      if (result.type === 'success') {
        setPhotos(result.response.results);
      }
    } catch (error) {
      console.error('Error searching Unsplash:', error);
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery]);

  const handleSelectPhoto = useCallback(async (photo: Basic) => {
    setSelectedPhoto(photo);
    setIsSelecting(true);
    try {
      // Download the large version for best quality
      const photoUrl = photo.urls.raw + '&w=1600&q=90';

      // Track download as per Unsplash API guidelines (ignore errors)
      if (photo.links.download_location) {
        try {
          await fetch(photo.links.download_location);
        } catch (err) {
          console.warn('Failed to track Unsplash download:', err);
        }
      }

      await onSelectUnsplash(
        photoUrl,
        photo.id,
        photo.user.name
      );

      onClose();
    } catch (error) {
      console.error('Error selecting photo:', error);
    } finally {
      setIsSelecting(false);
      setSelectedPhoto(null);
    }
  }, [onSelectUnsplash, onClose]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndProcessFile(file);
    }
  }, [validateAndProcessFile]);

  return (
    <Modal
      opened={open}
      onClose={onClose}
      title="Select Banner"
      size="xl"
      centered
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <Tabs.List>
          <Tabs.Tab value="unsplash" leftIcon={<ImageIcon className="h-4 w-4" />}>
            Unsplash
          </Tabs.Tab>
          <Tabs.Tab value="upload" leftIcon={<Upload className="h-4 w-4" />}>
            Upload
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="unsplash" className="pt-4">
          <Stack gap="md">
            <Input
              placeholder="Search for banners (e.g., mountains, ocean, abstract)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              rightIcon={
                isSearching ? (
                  <Loader size="xs" />
                ) : (
                  <ActionIcon
                    variant="ghost"
                    onClick={handleSearch}
                    className="text-base-content/60 hover:text-base-content"
                  >
                    <Search className="h-4 w-4" />
                  </ActionIcon>
                )
              }
            />

            {isSearching ? (
              <div className="flex items-center justify-center py-12">
                <Loader size="md" />
              </div>
            ) : photos.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative cursor-pointer overflow-hidden rounded-lg border-2 border-transparent transition-colors hover:border-primary"
                    onClick={() => handleSelectPhoto(photo)}
                    style={{
                      opacity: isSelecting && selectedPhoto?.id === photo.id ? 0.5 : 1,
                    }}
                  >
                    <Image
                      src={photo.urls.small}
                      alt={photo.alt_description || 'Unsplash photo'}
                      className="aspect-2/1 object-cover"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/40 p-2">
                      <Text
                        size="sm"
                        weight="semibold"
                        className="text-white"
                        style={{
                          textShadow: '0 1px 3px rgba(0,0,0,0.8)'
                        }}
                      >
                        Photo by {photo.user.name}
                      </Text>
                    </div>
                    {isSelecting && selectedPhoto?.id === photo.id && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Loader size="sm" className="text-white" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center py-12">
                <Stack align="center" gap="xs">
                  <Search className="h-12 w-12 text-base-content/60" />
                  <Text size="sm" className="text-base-content/60">
                    Search for beautiful banner images
                  </Text>
                </Stack>
              </div>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="upload" className="pt-4">
          <div
            ref={dropZoneRef}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-12 transition-colors ${
              isDragging
                ? 'border-primary bg-primary/10'
                : 'border-base-content/25 bg-base-200/20 hover:border-base-content/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Upload className={`h-16 w-16 ${isDragging ? 'text-primary' : 'text-base-content/60'}`} />
            <Stack gap="sm" align="center" className="mt-4">
              <Text size="lg" weight="medium" className={isDragging ? 'text-primary' : ''}>
                {isDragging ? 'Drop image here' : 'Drag & drop an image'}
              </Text>
              <Text size="sm" className="text-base-content/60">
                or
              </Text>
              <Button
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<Upload className="h-4 w-4" />}
              >
                Choose File
              </Button>
              <Text size="xs" className="text-base-content/50 mt-2 text-center">
                PNG, JPG, or WebP (max 5MB) • Paste from clipboard with Ctrl+V
              </Text>
            </Stack>
          </div>
        </Tabs.Panel>
      </Tabs>
    </Modal>
  );
}
