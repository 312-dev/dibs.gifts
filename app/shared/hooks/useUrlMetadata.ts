'use client';

import { useState, useCallback, useRef } from 'react';
import { trpc } from '@/lib/trpc/client';

export interface UrlMetadata {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  price?: number;
}

export interface UseUrlMetadataOptions {
  /** Bookmarklet token for unauthenticated access. If provided, uses token-based endpoints. */
  token?: string;
  /** Callback when URL is expanded (e.g., a.co -> amazon.com). Use to update form field. */
  onUrlExpanded?: (expandedUrl: string) => void;
  /** Callback when metadata is successfully fetched */
  onMetadataFetched?: (metadata: UrlMetadata) => void;
  /** Callback on error. If not provided, errors are silently logged. */
  onError?: (error: Error) => void;
}

export interface UseUrlMetadataReturn {
  /** Fetch metadata for a URL. Expands shortened URLs first, then fetches OpenGraph metadata. */
  fetchMetadata: (url: string, options?: { silent?: boolean }) => Promise<UrlMetadata | null>;
  /** Cancel any in-flight fetch */
  cancelFetch: () => void;
  /** Whether a fetch is in progress */
  isFetching: boolean;
  /** True if metadata was fetched successfully but no price was found. Resets on next fetch. */
  priceNotFound: boolean;
  /** Reset the priceNotFound state (e.g., when user manually enters a price) */
  clearPriceNotFound: () => void;
}

/**
 * Hook for fetching URL metadata with automatic URL expansion.
 *
 * Handles the two-step process:
 * 1. Expand shortened URLs (a.co, bit.ly, etc.) - updates the URL field via onUrlExpanded
 * 2. Fetch OpenGraph metadata from the expanded URL
 *
 * Supports both authenticated (session) and unauthenticated (token) modes.
 *
 * @example
 * ```tsx
 * const { fetchMetadata, cancelFetch, isFetching } = useUrlMetadata({
 *   onUrlExpanded: (url) => setFormData(prev => ({ ...prev, url })),
 *   onMetadataFetched: (data) => {
 *     if (!formData.name && data.title) {
 *       setFormData(prev => ({ ...prev, name: data.title }));
 *     }
 *   },
 * });
 *
 * // On URL blur
 * const handleBlur = () => {
 *   if (urlChanged) fetchMetadata(formData.url);
 * };
 * ```
 */
export function useUrlMetadata(options: UseUrlMetadataOptions = {}): UseUrlMetadataReturn {
  const { token, onUrlExpanded, onMetadataFetched, onError } = options;

  const [isFetching, setIsFetching] = useState(false);
  const [priceNotFound, setPriceNotFound] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const utils = trpc.useUtils();

  const clearPriceNotFound = useCallback(() => {
    setPriceNotFound(false);
  }, []);

  const cancelFetch = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsFetching(false);
  }, []);

  const fetchMetadata = useCallback(
    async (url: string, fetchOptions?: { silent?: boolean }): Promise<UrlMetadata | null> => {
      const silent = fetchOptions?.silent ?? false;

      if (!url || !url.trim()) {
        return null;
      }

      // Cancel any existing fetch
      cancelFetch();

      // Create new abort controller
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      setIsFetching(true);
      setPriceNotFound(false); // Reset on new fetch

      try {
        // Step 1: Expand shortened URL if needed
        let urlToFetch = url;
        try {
          const expandResult = token
            ? await utils.item.expandUrlByToken.fetch({ token, url })
            : await utils.item.expandUrl.fetch({ url });

          // Check if aborted
          if (abortController.signal.aborted) {
            return null;
          }

          if (expandResult.expanded) {
            urlToFetch = expandResult.url;
            onUrlExpanded?.(expandResult.url);
          }
        } catch (error) {
          // If expansion fails, continue with the original URL
          console.warn('[useUrlMetadata] URL expansion failed, continuing with original URL:', error);
        }

        // Check if aborted after expansion
        if (abortController.signal.aborted) {
          return null;
        }

        // Step 2: Fetch OpenGraph metadata using the (potentially expanded) URL
        const result = token
          ? await utils.item.fetchMetadataByToken.fetch({ token, url: urlToFetch })
          : await utils.item.fetchMetadata.fetch({ url: urlToFetch });

        // Check if aborted after fetch
        if (abortController.signal.aborted) {
          return null;
        }

        if (result.success && result.data) {
          const metadata: UrlMetadata = {
            title: result.data.title,
            description: result.data.description,
            image: result.data.image,
            siteName: result.data.siteName,
            price: result.data.price,
          };

          // Track if we got metadata but no price (common with Amazon variant products)
          // Set priceNotFound if we got any metadata (title, image, etc.) but no price
          const hasAnyMetadata = metadata.title || metadata.image || metadata.description || metadata.siteName;
          if (hasAnyMetadata && metadata.price === undefined) {
            setPriceNotFound(true);
          }

          onMetadataFetched?.(metadata);
          return metadata;
        }

        return null;
      } catch (error) {
        // Check if aborted
        if (abortController.signal.aborted) {
          return null;
        }

        const err = error instanceof Error ? error : new Error('Failed to fetch metadata');
        if (!silent) {
          console.error('[useUrlMetadata] Error fetching metadata:', err);
          onError?.(err);
        }
        return null;
      } finally {
        // Only update state if not aborted
        if (!abortController.signal.aborted) {
          setIsFetching(false);
          abortControllerRef.current = null;
        }
      }
    },
    [token, utils, cancelFetch, onUrlExpanded, onMetadataFetched, onError]
  );

  return {
    fetchMetadata,
    cancelFetch,
    isFetching,
    priceNotFound,
    clearPriceNotFound,
  };
}
