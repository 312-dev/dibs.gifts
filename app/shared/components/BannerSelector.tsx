"use client";

import React, { useState, useCallback, useRef } from 'react';
import { Modal, Tabs, Button, Stack, Image, FileButton, Text, Loader, Input, ActionIcon } from '@/shared/ui';
import { Grid, Center } from '@mantine/core';
import { Search, Upload, Image as ImageIcon } from 'lucide-react';
import { createApi } from 'unsplash-js';
import { Basic } from 'unsplash-js/dist/methods/photos/types';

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
  const [activeTab, setActiveTab] = useState<string | null>('unsplash');
  const [searchQuery, setSearchQuery] = useState('');
  const [photos, setPhotos] = useState<Basic[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Basic | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const fileInputRef = useRef<() => void>(null);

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

  const handleFileSelect = useCallback((file: File | null) => {
    if (file) {
      onUploadCustom(file);
      onClose();
    }
  }, [onUploadCustom, onClose]);

  return (
    <Modal
      opened={open}
      onClose={onClose}
      title="Select Banner"
      size="xl"
      centered
    >
      <Tabs value={activeTab} onChange={setActiveTab}>
        <Tabs.List>
          <Tabs.Tab value="unsplash" leftSection={<ImageIcon className="h-4 w-4" />}>
            Unsplash
          </Tabs.Tab>
          <Tabs.Tab value="upload" leftSection={<Upload className="h-4 w-4" />}>
            Upload
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="unsplash" pt="md">
          <Stack gap="md">
            <Input
              placeholder="Search for banners (e.g., mountains, ocean, abstract)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              rightSection={
                isSearching ? (
                  <Loader size="xs" />
                ) : (
                  <ActionIcon
                    unstyled
                    onClick={handleSearch}
                    className="text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                  >
                    <Search className="h-4 w-4" />
                  </ActionIcon>
                )
              }
            />

            {isSearching ? (
              <Center py="xl">
                <Loader size="md" />
              </Center>
            ) : photos.length > 0 ? (
              <Grid gutter="md">
                {photos.map((photo) => (
                  <Grid.Col key={photo.id} span={{ base: 12, sm: 6, md: 4 }}>
                    <div
                      className="relative cursor-pointer overflow-hidden rounded-lg border-2 border-transparent transition-colors hover:border-primary"
                      onClick={() => handleSelectPhoto(photo)}
                      style={{
                        opacity: isSelecting && selectedPhoto?.id === photo.id ? 0.5 : 1,
                      }}
                    >
                      <Image
                        src={photo.urls.small}
                        alt={photo.alt_description || 'Unsplash photo'}
                        className="aspect-[3/1] object-cover"
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-black/40 p-2">
                        <Text
                          size="xs"
                          fw={600}
                          c="white"
                          style={{
                            textShadow: '0 1px 3px rgba(0,0,0,0.8)'
                          }}
                        >
                          Photo by {photo.user.name}
                        </Text>
                      </div>
                      {isSelecting && selectedPhoto?.id === photo.id && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Loader size="sm" color="white" />
                        </div>
                      )}
                    </div>
                  </Grid.Col>
                ))}
              </Grid>
            ) : (
              <Center py="xl">
                <Stack align="center" gap="xs">
                  <Search className="h-12 w-12 text-muted-foreground" />
                  <Text size="sm" className="text-muted-foreground">
                    Search for beautiful banner images
                  </Text>
                </Stack>
              </Center>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="upload" pt="md">
          <Stack gap="md" align="center" py="xl">
            <Upload className="h-16 w-16 text-muted-foreground" />
            <Text size="sm" className="text-muted-foreground">
              Upload your own banner image
            </Text>
            <FileButton
              onChange={handleFileSelect}
              accept="image/png,image/jpeg,image/jpg,image/webp"
            >
              {(props) => (
                <Button {...props} leftSection={<Upload className="h-4 w-4" />}>
                  Choose File
                </Button>
              )}
            </FileButton>
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Modal>
  );
}
