'use client';

import { useEffect, useState, Suspense, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Loader2,
  ExternalLink,
  List,
  Check,
  AlertCircle,
  ShieldAlert,
  Clock,
  Lightbulb,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { PageContainer } from '@/shared/components/PageContainer';
import { LogoWithCursor } from '@/shared/components/LogoWithCursor';
import { ItemForm, type ItemFormData, EMPTY_ITEM_FORM_DATA } from '@/shared/components/wishlist/ItemForm';
import { Button } from '@/shared/ui/button';
import { notifications } from '@/shared/lib/toast';
import Link from 'next/link';

function CountdownRedirect({
  initialCount,
  onComplete,
  isTokenMode,
}: {
  initialCount: number;
  onComplete: () => void;
  isTokenMode: boolean;
}) {
  const [countdown, setCountdown] = useState(initialCount);

  useEffect(() => {
    if (countdown <= 0) {
      onComplete();
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, onComplete]);

  return (
    <p className="text-base-content/60">
      {isTokenMode ? (
        <>
          You may now close this window or it will close in{' '}
          <span className="font-mono font-bold text-primary">{countdown}</span> seconds
        </>
      ) : (
        <>
          Redirecting to your wishlist in{' '}
          <span className="font-mono font-bold text-primary">{countdown}</span> seconds...
        </>
      )}
    </p>
  );
}

function AddItemContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { status: sessionStatus } = useSession();

  // Get params from bookmarklet
  const urlParam = searchParams.get('url') || '';
  const titleParam = searchParams.get('title') || '';
  const imageParam = searchParams.get('image') || '';
  const priceParam = searchParams.get('price') || '';
  const tokenParam = searchParams.get('token') || '';

  // Determine auth mode: token-based or session-based
  const isTokenMode = !!tokenParam;

  // Consolidated form state using ItemFormData
  const [selectedWishlistId, setSelectedWishlistId] = useState('');
  const [itemFormData, setItemFormData] = useState<ItemFormData>({
    ...EMPTY_ITEM_FORM_DATA,
    name: titleParam,
    url: urlParam,
    thumbnailUrl: imageParam,
    price: priceParam,
  });

  // State
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [hasEnrichedMetadata, setHasEnrichedMetadata] = useState(false);
  const [tokenUser, setTokenUser] = useState<{ id: string; displayName: string; hasShippingAddress?: boolean } | null>(null);
  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
  const [isTokenExpired, setIsTokenExpired] = useState<boolean>(false);
  const [successState, setSuccessState] = useState<{ wishlistName: string; isDraft?: boolean } | null>(null);

  // Suggestion state for metadata that differs from user input
  const [suggestedName, setSuggestedName] = useState<string | null>(null);
  const [suggestedImage, setSuggestedImage] = useState<string | null>(null);

  // Abort controller for canceling in-flight metadata fetches
  const fetchAbortControllerRef = useRef<AbortController | null>(null);

  // Cancel any in-flight fetch (called when URL field is focused or URL changes)
  const handleCancelFetch = useCallback(() => {
    if (fetchAbortControllerRef.current) {
      fetchAbortControllerRef.current.abort();
      fetchAbortControllerRef.current = null;
    }
    setIsFetchingMetadata(false);
  }, []);

  // Validate token if in token mode
  const { data: tokenValidation, isLoading: isValidatingToken } = trpc.user.validateBookmarkletToken.useQuery(
    { token: tokenParam },
    { enabled: isTokenMode }
  );

  // Set token validation state
  useEffect(() => {
    if (tokenValidation) {
      setIsTokenValid(tokenValidation.valid);
      setIsTokenExpired(tokenValidation.expired);
      if (tokenValidation.valid && tokenValidation.user) {
        setTokenUser(tokenValidation.user);
      }
    }
  }, [tokenValidation]);

  // Fetch wishlists - either via token or session
  const { data: sessionWishlists, isLoading: isLoadingSessionWishlists } = trpc.wishlist.listByUser.useQuery(
    {},
    { enabled: !isTokenMode && sessionStatus === 'authenticated' }
  );

  const { data: tokenWishlistsData, isLoading: isLoadingTokenWishlists } = trpc.item.listWishlistsByToken.useQuery(
    { token: tokenParam },
    { enabled: isTokenMode && isTokenValid === true }
  );

  // Combine own wishlists, gift idea wishlists, and followed wishlists from token-based query
  // Own wishlists come first, then other people's wishlists for gift ideas, then followed wishlists
  const tokenWishlists = tokenWishlistsData
    ? [...tokenWishlistsData.ownWishlists, ...tokenWishlistsData.giftIdeaWishlists, ...(tokenWishlistsData.followedWishlists || [])]
    : undefined;

  const wishlists = isTokenMode ? tokenWishlists : sessionWishlists;
  const isLoadingWishlists = isTokenMode ? isLoadingTokenWishlists : isLoadingSessionWishlists;

  // Fetch shipping address for session mode
  const { data: shippingAddress } = trpc.user.getShippingAddress.useQuery(
    undefined,
    { enabled: !isTokenMode && sessionStatus === 'authenticated' }
  );

  // Compute hasShippingAddress from token validation or session query
  const hasShippingAddress = isTokenMode
    ? tokenUser?.hasShippingAddress ?? false
    : !!shippingAddress?.street;

  // tRPC utils for fetching metadata
  const utils = trpc.useUtils();

  // Get wishlist name for success state (matches display logic)
  const getSelectedWishlistName = () => {
    if (!wishlists || !selectedWishlistId) return 'your wishlist';
    const wishlist = wishlists.find((w) => w.id === selectedWishlistId);
    if (!wishlist) return 'your wishlist';

    // Match display logic from wishlist selector
    if ('event' in wishlist && wishlist.event) {
      return wishlist.event.name;
    } else if ('eventName' in wishlist && wishlist.eventName) {
      return wishlist.eventName;
    } else if (wishlist.type === 'BIRTHDAY') {
      return 'My Birthday';
    }
    return wishlist.name;
  };

  // Track if the last submission was a draft (for success message)
  const [lastSubmissionWasDraft, setLastSubmissionWasDraft] = useState(false);

  // Create item mutation (session-based)
  const createItem = trpc.item.create.useMutation({
    onSuccess: () => {
      const wishlistName = getSelectedWishlistName();
      setSuccessState({ wishlistName, isDraft: lastSubmissionWasDraft });
    },
    onError: (error) => {
      notifications.error(error.message || 'Failed to add item');
    },
  });

  // Create item mutation (token-based)
  const createItemByToken = trpc.item.createByToken.useMutation({
    onSuccess: (data) => {
      setSuccessState({ wishlistName: data.item.wishlistName, isDraft: lastSubmissionWasDraft });
    },
    onError: (error) => {
      notifications.error(error.message || 'Failed to add item');
    },
  });

  // Auto-enrich metadata when URL is provided
  useEffect(() => {
    const enrichMetadata = async () => {
      if (!urlParam || hasEnrichedMetadata) return;

      // For token mode, wait until token is validated
      if (isTokenMode && isTokenValid !== true) return;
      // For session mode, wait until authenticated
      if (!isTokenMode && sessionStatus !== 'authenticated') return;

      setIsFetchingMetadata(true);
      try {
        // Step 1: Expand shortened URL if needed
        let urlToFetch = urlParam;
        try {
          let expandResult;
          if (isTokenMode) {
            expandResult = await utils.item.expandUrlByToken.fetch({ token: tokenParam, url: urlParam });
          } else {
            expandResult = await utils.item.expandUrl.fetch({ url: urlParam });
          }
          if (expandResult.expanded) {
            // Update the URL field with the expanded URL
            urlToFetch = expandResult.url;
            setItemFormData((prev) => ({ ...prev, url: expandResult.url }));
          }
        } catch {
          // If expansion fails, continue with the original URL
          console.warn('[AddItemPage] URL expansion failed, continuing with original URL');
        }

        // Step 2: Fetch OpenGraph metadata using the (potentially expanded) URL
        let result;
        if (isTokenMode) {
          result = await utils.item.fetchMetadataByToken.fetch({ token: tokenParam, url: urlToFetch });
        } else {
          result = await utils.item.fetchMetadata.fetch({ url: urlToFetch });
        }
        if (result.success && result.data) {
          // Auto-fill empty fields from metadata
          setItemFormData((prev) => ({
            ...prev,
            name: prev.name || result.data?.title || prev.name,
            thumbnailUrl: prev.thumbnailUrl || result.data?.image || prev.thumbnailUrl,
            price: prev.price || (result.data?.price !== undefined ? result.data.price.toString() : prev.price),
          }));
        }
        setHasEnrichedMetadata(true);
      } catch {
        setHasEnrichedMetadata(true);
      } finally {
        setIsFetchingMetadata(false);
      }
    };

    enrichMetadata();
  }, [urlParam, hasEnrichedMetadata, sessionStatus, isTokenMode, isTokenValid, tokenParam, utils.item.fetchMetadata, utils.item.fetchMetadataByToken, utils.item.expandUrl, utils.item.expandUrlByToken]);

  // Auto-select first wishlist
  useEffect(() => {
    if (wishlists && wishlists.length > 0 && !selectedWishlistId) {
      const birthdayWishlist = wishlists.find((w) => w.type === 'BIRTHDAY');
      setSelectedWishlistId(birthdayWishlist?.id || wishlists[0].id);
    }
  }, [wishlists, selectedWishlistId]);

  // Redirect to login if not authenticated (session mode only)
  useEffect(() => {
    if (!isTokenMode && sessionStatus === 'unauthenticated') {
      const returnUrl = encodeURIComponent(window.location.href);
      router.push(`/signin?callbackUrl=${returnUrl}`);
    }
  }, [sessionStatus, router, isTokenMode]);

  // Determine if the selected wishlist is someone else's (i.e., a gift idea target)
  const isGiftIdeaTarget = (() => {
    if (!selectedWishlistId || !tokenWishlistsData) return false;
    // Check if the selected wishlist is in giftIdeaWishlists or followedWishlists (not user's own)
    return (
      tokenWishlistsData.giftIdeaWishlists.some((w) => w.id === selectedWishlistId) ||
      (tokenWishlistsData.followedWishlists || []).some((w) => w.id === selectedWishlistId)
    );
  })();

  const handleSubmit = async (e?: React.FormEvent, isDraft = false) => {
    e?.preventDefault();

    if (!selectedWishlistId) {
      notifications.error('Please select a wishlist');
      return;
    }

    if (!itemFormData.name.trim()) {
      notifications.error('Please enter an item name');
      return;
    }

    // Track if this submission is a draft for success message
    setLastSubmissionWasDraft(isDraft);

    // Map visibility to visibleToGroup for gift ideas
    const visibleToGroup = itemFormData.visibility === 'visible' || itemFormData.visibility === 'chip-in';

    const itemData = {
      wishlistId: selectedWishlistId,
      name: itemFormData.name.trim(),
      url: itemFormData.url || undefined,
      thumbnailUrl: itemFormData.thumbnailUrl || undefined,
      price: itemFormData.price ? parseFloat(itemFormData.price) : undefined,
      notes: itemFormData.notes || undefined,
      priority: itemFormData.priority,
      quantity: parseInt(itemFormData.quantity) || 1,
      size: itemFormData.size || undefined,
      color: itemFormData.color || undefined,
      colorHex: itemFormData.colorHex || undefined,
      shipDirectlyToOwner: isGiftIdeaTarget ? undefined : itemFormData.shipDirectlyToOwner,
    };

    if (isTokenMode) {
      // For gift ideas on someone else's wishlist, add type and visibility
      // Gift ideas cannot be drafts (they're always published)
      const tokenItemData = isGiftIdeaTarget
        ? {
            ...itemData,
            token: tokenParam,
            type: 'GIFT_IDEA' as const,
            visibleToGroup,
            // Enable group dibs if chip-in visibility is selected
            ...(itemFormData.visibility === 'chip-in' && {
              allowGroupDibs: true,
            }),
          }
        : { ...itemData, token: tokenParam, isDraft };
      await createItemByToken.mutateAsync(tokenItemData);
    } else {
      await createItem.mutateAsync({ ...itemData, isDraft });
    }
  };

  // Process fetched metadata and apply/suggest values
  const processMetadata = useCallback((data: { title?: string; image?: string; price?: number }) => {
    const { title, image, price: fetchedPrice } = data;

    // For name: if empty, auto-fill; if different, suggest
    if (title) {
      setItemFormData((prev) => {
        if (!prev.name.trim()) {
          setSuggestedName(null);
          return { ...prev, name: title };
        } else if (prev.name.trim().toLowerCase() !== title.toLowerCase()) {
          setSuggestedName(title);
        }
        return prev;
      });
    }

    // For image: if empty, auto-fill; if different, suggest
    if (image) {
      setItemFormData((prev) => {
        if (!prev.thumbnailUrl) {
          setSuggestedImage(null);
          return { ...prev, thumbnailUrl: image };
        } else if (prev.thumbnailUrl !== image) {
          setSuggestedImage(image);
        }
        return prev;
      });
    }

    // For price: auto-fill if empty
    if (fetchedPrice !== undefined) {
      setItemFormData((prev) => {
        if (!prev.price) {
          return { ...prev, price: fetchedPrice.toString() };
        }
        return prev;
      });
    }
  }, []);

  const handleRefreshMetadata = useCallback(async () => {
    if (!itemFormData.url) {
      notifications.error('Please enter a URL first');
      return;
    }

    // Cancel any existing fetch
    handleCancelFetch();

    // Create new abort controller for this fetch
    const abortController = new AbortController();
    fetchAbortControllerRef.current = abortController;

    setIsFetchingMetadata(true);
    setSuggestedName(null);
    setSuggestedImage(null);

    const maxRetries = 3;
    const timeoutMs = 6000;
    let lastError: Error | null = null;

    // Step 1: Expand shortened URL if needed
    let urlToFetch = itemFormData.url;
    try {
      let expandResult;
      if (isTokenMode) {
        expandResult = await utils.item.expandUrlByToken.fetch({ token: tokenParam, url: itemFormData.url });
      } else {
        expandResult = await utils.item.expandUrl.fetch({ url: itemFormData.url });
      }
      if (expandResult.expanded) {
        // Update the URL field with the expanded URL so user can see what's being fetched
        urlToFetch = expandResult.url;
        setItemFormData((prev) => ({ ...prev, url: expandResult.url }));
      }
    } catch {
      // If expansion fails, continue with the original URL
      console.warn('[AddItemPage] URL expansion failed, continuing with original URL');
    }

    // Check if aborted after expansion
    if (abortController.signal.aborted) {
      return;
    }

    // Step 2: Fetch metadata with retries
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      // Check if aborted before starting attempt
      if (abortController.signal.aborted) {
        return;
      }

      try {
        // Create a timeout promise
        const timeoutPromise = new Promise<never>((_, reject) => {
          const timeoutId = setTimeout(() => reject(new Error('Timeout')), timeoutMs);
          // Clear timeout if aborted
          abortController.signal.addEventListener('abort', () => {
            clearTimeout(timeoutId);
            reject(new Error('Aborted'));
          });
        });

        // Race between fetch and timeout - use the expanded URL
        const fetchPromise = isTokenMode
          ? utils.item.fetchMetadataByToken.fetch({ token: tokenParam, url: urlToFetch })
          : utils.item.fetchMetadata.fetch({ url: urlToFetch });

        const result = await Promise.race([fetchPromise, timeoutPromise]);

        // Check if aborted after fetch completed
        if (abortController.signal.aborted) {
          return;
        }

        if (result.success && result.data) {
          processMetadata(result.data);
          notifications.success('Fetched item details from URL');
        }
        setIsFetchingMetadata(false);
        fetchAbortControllerRef.current = null;
        return; // Success, exit the retry loop
      } catch (error) {
        // Check if aborted
        if (abortController.signal.aborted || (error instanceof Error && error.message === 'Aborted')) {
          return;
        }

        lastError = error instanceof Error ? error : new Error('Unknown error');
        // Silent retry - don't show error until all retries exhausted
        if (attempt < maxRetries - 1) {
          // Small delay before retry
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }
    }

    // All retries exhausted
    if (!abortController.signal.aborted) {
      setIsFetchingMetadata(false);
      fetchAbortControllerRef.current = null;
      notifications.error('Failed to fetch URL metadata');
      console.error('Metadata fetch failed after retries:', lastError);
    }
  }, [itemFormData.url, isTokenMode, tokenParam, utils.item.fetchMetadata, utils.item.fetchMetadataByToken, utils.item.expandUrl, utils.item.expandUrlByToken, handleCancelFetch, processMetadata]);

  // Image upload mutations
  const uploadItemImage = trpc.item.uploadItemImage.useMutation();
  const uploadItemImageByToken = trpc.item.uploadItemImageByToken.useMutation();

  const handleImageUpload = async (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      notifications.error('Please select an image file');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      notifications.error('File size must be less than 5MB');
      return;
    }

    try {
      // Read file as data URL
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const imageData = reader.result as string;
          let result;

          if (isTokenMode) {
            result = await uploadItemImageByToken.mutateAsync({
              token: tokenParam,
              imageData,
              filename: file.name,
            });
          } else {
            result = await uploadItemImage.mutateAsync({
              imageData,
              filename: file.name,
            });
          }

          setItemFormData((prev) => ({ ...prev, thumbnailUrl: result.url }));
          notifications.success('Image uploaded successfully!');
        } catch (error) {
          console.error('Upload failed:', error);
          notifications.error('Failed to upload image');
        }
      };
      reader.onerror = () => {
        notifications.error('Failed to read image file');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('File selection error:', error);
      notifications.error('Failed to process image');
    }
  };

  const isPending = isTokenMode ? createItemByToken.isPending : createItem.isPending;

  // Loading states for session mode
  if (!isTokenMode && sessionStatus === 'loading') {
    return (
      <PageContainer size="sm">
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-base-content/70">Checking authentication...</p>
        </div>
      </PageContainer>
    );
  }

  if (!isTokenMode && sessionStatus === 'unauthenticated') {
    return (
      <PageContainer size="sm">
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-base-content/70">Redirecting to sign in...</p>
        </div>
      </PageContainer>
    );
  }

  // Loading state for token validation
  if (isTokenMode && isValidatingToken) {
    return (
      <PageContainer size="sm">
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-base-content/70">Validating your bookmarklet...</p>
        </div>
      </PageContainer>
    );
  }

  // Expired token state
  if (isTokenMode && isTokenValid === false && isTokenExpired) {
    return (
      <PageContainer size="sm">
        <div className="py-8 space-y-6">
          <div className="text-center space-y-4">
            <div className="flex justify-center mb-4">
              <LogoWithCursor />
            </div>
            <div className="bg-warning/10 p-4 rounded-full w-fit mx-auto">
              <Clock className="w-12 h-12 text-warning" />
            </div>
            <h1 className="text-2xl font-bold text-base-content">Bookmarklet Link Expired</h1>
            <p className="text-base-content/70 max-w-md mx-auto">
              Your bookmarklet link has expired after 90 days. For security, bookmarklet links expire periodically and need to be regenerated.
            </p>
            <div className="pt-4 space-y-3">
              <Link href="/bookmarklet" className="btn btn-primary">
                Get a New Bookmarklet
              </Link>
              <p className="text-sm text-base-content/50">
                Sign in to regenerate your bookmarklet with a fresh link.
              </p>
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  // Invalid token state (not expired, just invalid)
  if (isTokenMode && isTokenValid === false) {
    return (
      <PageContainer size="sm">
        <div className="py-8 space-y-6">
          <div className="text-center space-y-4">
            <div className="flex justify-center mb-4">
              <LogoWithCursor />
            </div>
            <div className="bg-error/10 p-4 rounded-full w-fit mx-auto">
              <ShieldAlert className="w-12 h-12 text-error" />
            </div>
            <h1 className="text-2xl font-bold text-base-content">Invalid Bookmarklet Link</h1>
            <p className="text-base-content/70 max-w-md mx-auto">
              This bookmarklet link is no longer valid. This can happen if you regenerated your bookmarklet token.
            </p>
            <div className="pt-4 space-y-3">
              <Link href="/bookmarklet" className="btn btn-primary">
                Get a New Bookmarklet
              </Link>
              <p className="text-sm text-base-content/50">
                Already have an account?{' '}
                <Link href="/signin" className="link link-primary">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  // Success state - show success message with countdown
  if (successState) {
    const isDraftSuccess = successState.isDraft;
    return (
      <PageContainer size="sm">
        <div className="py-16 space-y-8">
          <div className="text-center space-y-6">
            <div className="flex justify-center mb-4">
              <LogoWithCursor />
            </div>
            <div className={`${isDraftSuccess ? 'bg-warning/10' : 'bg-success/10'} p-6 rounded-full w-fit mx-auto`}>
              <Check className={`w-16 h-16 ${isDraftSuccess ? 'text-warning' : 'text-success'}`} />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-base-content">
                {isDraftSuccess ? 'Draft Saved!' : 'Item Added!'}
              </h1>
              <p className="text-lg text-base-content/70">
                {isDraftSuccess ? (
                  <>Draft saved to <span className="font-semibold text-warning">{successState.wishlistName}</span></>
                ) : (
                  <>Successfully added to <span className="font-semibold text-primary">{successState.wishlistName}</span></>
                )}
              </p>
              {isDraftSuccess && (
                <p className="text-sm text-base-content/60">
                  This item won&apos;t be visible to others until you publish it.
                </p>
              )}
            </div>
            <div className="pt-4">
              <CountdownRedirect
                initialCount={5}
                isTokenMode={isTokenMode}
                onComplete={() => {
                  if (isTokenMode) {
                    window.close();
                  } else {
                    router.push(`/wishlists/${selectedWishlistId}`);
                  }
                }}
              />
            </div>
            <div className="flex justify-center gap-3 pt-4">
              {isTokenMode ? (
                <Button onClick={() => window.close()} className="btn-primary">
                  Close Window
                </Button>
              ) : (
                <Button onClick={() => router.push(`/wishlists/${selectedWishlistId}`)} className="btn-primary">
                  Go to Wishlist Now
                </Button>
              )}
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer size="sm">
      <div className="py-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <LogoWithCursor />
          </div>
          <h1 className="text-2xl font-bold text-base-content">Add to Wishlist</h1>
          {tokenUser && (
            <p className="text-sm text-base-content/70">
              Adding as <span className="font-medium text-primary">{tokenUser.displayName}</span>
            </p>
          )}
          {urlParam && (
            <p className="text-sm text-base-content/70">
              Adding item from:{' '}
              <a
                href={urlParam}
                target="_blank"
                rel="noopener noreferrer"
                className="link link-primary inline-flex items-center gap-1"
              >
                {new URL(urlParam).hostname}
                <ExternalLink className="w-3 h-3" />
              </a>
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Wishlist Selector */}
          <div className="card bg-base-200">
            <div className="card-body">
              <label className="label">
                <span className="label-text font-medium flex items-center gap-2">
                  <List className="w-4 h-4" />
                  Select Wishlist
                </span>
              </label>

              {isLoadingWishlists ? (
                <div className="skeleton h-12 w-full" />
              ) : wishlists && wishlists.length > 0 ? (
                <select
                  className="select select-bordered w-full"
                  value={selectedWishlistId}
                  onChange={(e) => setSelectedWishlistId(e.target.value)}
                >
                  {/* Own wishlists first */}
                  {tokenWishlistsData && tokenWishlistsData.ownWishlists.length > 0 && (
                    <optgroup label="My Wishlists">
                      {tokenWishlistsData.ownWishlists.map((wishlist) => {
                        let displayName: string;
                        if (wishlist.eventName) {
                          displayName = wishlist.eventName;
                        } else if (wishlist.type === 'BIRTHDAY') {
                          displayName = 'My Birthday';
                        } else {
                          displayName = wishlist.name;
                        }
                        const typeBadge = wishlist.type === 'BIRTHDAY' ? ' 🎂' : wishlist.type === 'EVENT' ? ' 🎉' : '';
                        return (
                          <option key={wishlist.id} value={wishlist.id}>
                            {displayName}{typeBadge}
                          </option>
                        );
                      })}
                    </optgroup>
                  )}
                  {/* Gift idea wishlists (other people's in shared groups) */}
                  {tokenWishlistsData && tokenWishlistsData.giftIdeaWishlists.length > 0 && (
                    <optgroup label="Offlist Idea for...">
                      {tokenWishlistsData.giftIdeaWishlists.map((wishlist) => {
                        let displayName: string;
                        if (wishlist.eventName) {
                          displayName = wishlist.eventName;
                        } else if (wishlist.type === 'BIRTHDAY') {
                          displayName = `${wishlist.ownerName}'s Birthday`;
                        } else {
                          displayName = wishlist.name;
                        }
                        const ownerSuffix = wishlist.ownerName && !displayName.includes(wishlist.ownerName)
                          ? ` (${wishlist.ownerName})`
                          : '';
                        return (
                          <option key={wishlist.id} value={wishlist.id}>
                            💡 {displayName}{ownerSuffix}
                          </option>
                        );
                      })}
                    </optgroup>
                  )}
                  {/* Followed wishlists that allow offlist ideas */}
                  {tokenWishlistsData && tokenWishlistsData.followedWishlists && tokenWishlistsData.followedWishlists.length > 0 && (
                    <optgroup label="Followed Lists">
                      {tokenWishlistsData.followedWishlists.map((wishlist) => {
                        let displayName: string;
                        if (wishlist.eventName) {
                          displayName = wishlist.eventName;
                        } else if (wishlist.type === 'BIRTHDAY') {
                          displayName = `${wishlist.ownerName}'s Birthday`;
                        } else {
                          displayName = wishlist.name;
                        }
                        const ownerSuffix = wishlist.ownerName && !displayName.includes(wishlist.ownerName)
                          ? ` (${wishlist.ownerName})`
                          : '';
                        return (
                          <option key={wishlist.id} value={wishlist.id}>
                            💡 {displayName}{ownerSuffix}
                          </option>
                        );
                      })}
                    </optgroup>
                  )}
                  {/* Fallback for session mode (no token) */}
                  {!tokenWishlistsData && wishlists.map((wishlist) => {
                    let displayName: string;
                    if ('event' in wishlist && wishlist.event) {
                      displayName = wishlist.event.name;
                    } else if ('eventName' in wishlist && wishlist.eventName) {
                      displayName = wishlist.eventName;
                    } else if (wishlist.type === 'BIRTHDAY') {
                      displayName = 'My Birthday';
                    } else {
                      displayName = wishlist.name;
                    }
                    const typeBadge = wishlist.type === 'BIRTHDAY' ? ' 🎂' : wishlist.type === 'EVENT' ? ' 🎉' : '';
                    return (
                      <option key={wishlist.id} value={wishlist.id}>
                        {displayName}{typeBadge}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <div className="alert alert-warning">
                  <AlertCircle className="w-5 h-5" />
                  <span>You don&apos;t have any wishlists yet. Create one first!</span>
                  <Button variant="ghost" size="sm" onClick={() => router.push('/wishlists')}>
                    Create Wishlist
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Offlist Idea Info Banner - shown when selecting someone else's wishlist */}
          {isGiftIdeaTarget && (
            <div className={`card border ${
              itemFormData.visibility === 'chip-in'
                ? 'bg-success/10 border-success/30'
                : itemFormData.visibility === 'hidden'
                ? 'bg-warning/10 border-warning/30'
                : 'bg-info/10 border-info/30'
            }`}>
              <div className="card-body py-4">
                <div className="flex items-center gap-2 mb-1">
                  <Lightbulb className={`w-5 h-5 ${
                    itemFormData.visibility === 'chip-in'
                      ? 'text-success'
                      : itemFormData.visibility === 'hidden'
                      ? 'text-warning'
                      : 'text-info'
                  }`} />
                  <span className={`font-medium ${
                    itemFormData.visibility === 'chip-in'
                      ? 'text-success'
                      : itemFormData.visibility === 'hidden'
                      ? 'text-warning'
                      : 'text-info'
                  }`}>
                    {itemFormData.visibility === 'chip-in'
                      ? 'Group Gift'
                      : itemFormData.visibility === 'hidden'
                      ? 'Hidden Idea'
                      : 'Offlist Idea'}
                  </span>
                </div>
                <p className={`text-sm ${
                  itemFormData.visibility === 'chip-in'
                    ? 'text-success/80'
                    : itemFormData.visibility === 'hidden'
                    ? 'text-warning/80'
                    : 'text-info/80'
                }`}>
                  {itemFormData.visibility === 'chip-in'
                    ? "This will start a group gift that others can join. Cost splits dynamically as people chip in."
                    : itemFormData.visibility === 'hidden'
                    ? "This will be hidden from other group members. Only you can see it."
                    : "This will be added as an offlist idea. You'll automatically dib it when created."}
                </p>
              </div>
            </div>
          )}

          {/* Item Details Form */}
          <ItemForm
            data={itemFormData}
            onChange={setItemFormData}
            onSubmit={() => handleSubmit()}
            onFetchMetadata={handleRefreshMetadata}
            onImageUpload={handleImageUpload}
            isFetchingMetadata={isFetchingMetadata}
            hasShippingAddress={hasShippingAddress}
            imageInputId="bookmarklet-image-input"
            onCancelFetch={handleCancelFetch}
            mode={isGiftIdeaTarget ? 'idea' : 'item'}
            suggestedName={suggestedName}
            onAcceptSuggestedName={() => {
              setItemFormData((prev) => ({ ...prev, name: suggestedName || '' }));
              setSuggestedName(null);
            }}
            suggestedImage={suggestedImage}
            onAcceptSuggestedImage={() => {
              setItemFormData((prev) => ({ ...prev, thumbnailUrl: suggestedImage || '' }));
              setSuggestedImage(null);
            }}
          />

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (isTokenMode) {
                  window.close();
                } else {
                  router.back();
                }
              }}
            >
              Cancel
            </Button>
            {isGiftIdeaTarget ? (
              /* Gift ideas don't support drafts - just show single add button */
              <Button
                type="submit"
                className="flex-1 btn-primary"
                disabled={!selectedWishlistId || !itemFormData.name.trim() || isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Lightbulb className="w-4 h-4" />
                    Add Offlist Idea
                  </>
                )}
              </Button>
            ) : (
              /* Own items: show Save Draft and Publish buttons */
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={(e) => handleSubmit(e, true)}
                  disabled={!selectedWishlistId || !itemFormData.name.trim() || isPending}
                  title="Save as draft without publishing to your list"
                >
                  Save Draft
                </Button>
                <Button
                  type="submit"
                  className="flex-1 btn-primary"
                  disabled={!selectedWishlistId || !itemFormData.name.trim() || isPending}
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Publish
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </form>
      </div>
    </PageContainer>
  );
}

export default function AddItemPage() {
  return (
    <Suspense
      fallback={
        <PageContainer size="sm">
          <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-base-content/70">Loading...</p>
          </div>
        </PageContainer>
      }
    >
      <AddItemContent />
    </Suspense>
  );
}
