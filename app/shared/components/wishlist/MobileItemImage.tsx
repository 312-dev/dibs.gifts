'use client';

import { useState } from 'react';
import { Expand } from 'lucide-react';
import { ImageLightbox } from '@/shared/ui';

interface MobileItemImageProps {
  thumbnailUrl: string;
  name: string;
}

export function MobileItemImage({ thumbnailUrl, name }: MobileItemImageProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  return (
    <>
      <button
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setLightboxOpen(true);
        }}
        className="relative block w-full h-40 bg-base-200 overflow-hidden cursor-zoom-in group"
        aria-label="View full image"
      >
        <img
          src={thumbnailUrl}
          alt={name}
          className="w-full h-full object-cover"
        />
        {/* Expand icon - bottom right corner */}
        <div className="absolute bottom-2 right-2 p-1.5 rounded bg-base-100/80 text-base-content/70 group-hover:bg-base-100 group-hover:text-base-content transition-colors">
          <Expand className="h-4 w-4" />
        </div>
      </button>
      <ImageLightbox
        src={thumbnailUrl}
        alt={name}
        opened={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
