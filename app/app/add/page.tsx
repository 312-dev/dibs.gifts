'use client';

import { useEffect, useState, Suspense, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Loader2,
  ExternalLink,
  Image as ImageIcon,
  List,
  Check,
  AlertCircle,
  ShieldAlert,
  Clock,
  X,
  RefreshCw,
  AlertTriangle,
  Lightbulb,
  Eye,
  EyeOff,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { PageContainer } from '@/shared/components/PageContainer';
import { LogoWithCursor } from '@/shared/components/LogoWithCursor';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';
import { ColorPicker } from '@/shared/ui/color-picker';
import { notifications } from '@/shared/lib/toast';
import Link from 'next/link';

function AddItemContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();

  // Get params from bookmarklet
  const urlParam = searchParams.get('url') || '';
  const titleParam = searchParams.get('title') || '';
  const imageParam = searchParams.get('image') || '';
  const priceParam = searchParams.get('price') || '';
  const tokenParam = searchParams.get('token') || '';

  // Determine auth mode: token-based or session-based
  const isTokenMode = !!tokenParam;

  // Form state
  const [selectedWishlistId, setSelectedWishlistId] = useState('');
  const [name, setName] = useState(titleParam);
  const [url, setUrl] = useState(urlParam);
  const [thumbnailUrl, setThumbnailUrl] = useState(imageParam);
  const [price, setPrice] = useState(priceParam);
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [quantity, setQuantity] = useState('1');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [colorHex, setColorHex] = useState('');
  const [shipDirectlyToOwner, setShipDirectlyToOwner] = useState(false);

  // Gift idea state
  const [giftIdeaVisibility, setGiftIdeaVisibility] = useState<'group' | 'private'>('group');

  // State
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [hasEnrichedMetadata, setHasEnrichedMetadata] = useState(false);
  const [tokenUser, setTokenUser] = useState<{ id: string; displayName: string; hasShippingAddress?: boolean } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
  const [isTokenExpired, setIsTokenExpired] = useState<boolean>(false);
  const [successState, setSuccessState] = useState<{ wishlistName: string; countdown: number } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Suggestion state for metadata that differs from user input
  const [suggestedName, setSuggestedName] = useState<string | null>(null);
  const [suggestedImage, setSuggestedImage] = useState<string | null>(null);
  const [hasAutoFetched, setHasAutoFetched] = useState(false);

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

  // Combine own wishlists and gift idea wishlists from token-based query
  // Own wishlists come first, then other people's wishlists for gift ideas
  const tokenWishlists = tokenWishlistsData
    ? [...tokenWishlistsData.ownWishlists, ...tokenWishlistsData.giftIdeaWishlists]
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

  // Create item mutation (session-based)
  const createItem = trpc.item.create.useMutation({
    onSuccess: () => {
      const wishlistName = getSelectedWishlistName();
      setSuccessState({ wishlistName, countdown: 5 });
    },
    onError: (error) => {
      notifications.error(error.message || 'Failed to add item');
    },
  });

  // Create item mutation (token-based)
  const createItemByToken = trpc.item.createByToken.useMutation({
    onSuccess: (data) => {
      setSuccessState({ wishlistName: data.item.wishlistName, countdown: 5 });
    },
    onError: (error) => {
      notifications.error(error.message || 'Failed to add item');
    },
  });

  // Countdown and auto-close/redirect on success
  useEffect(() => {
    if (!successState) return;

    if (successState.countdown <= 0) {
      if (isTokenMode) {
        window.close();
      } else {
        router.push(`/wishlists/${selectedWishlistId}`);
      }
      return;
    }

    const timer = setTimeout(() => {
      setSuccessState((prev) => (prev ? { ...prev, countdown: prev.countdown - 1 } : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [successState, isTokenMode, router, selectedWishlistId]);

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
        let result;
        if (isTokenMode) {
          result = await utils.item.fetchMetadataByToken.fetch({ token: tokenParam, url: urlParam });
        } else {
          result = await utils.item.fetchMetadata.fetch({ url: urlParam });
        }
        if (result.success && result.data) {
          // Auto-fill empty fields from metadata
          if (!name && result.data.title) setName(result.data.title);
          if (!thumbnailUrl && result.data.image) setThumbnailUrl(result.data.image);
          if (!price && result.data.price !== undefined) setPrice(result.data.price.toString());
        }
        setHasEnrichedMetadata(true);
      } catch {
        setHasEnrichedMetadata(true);
      } finally {
        setIsFetchingMetadata(false);
      }
    };

    enrichMetadata();
  }, [urlParam, hasEnrichedMetadata, sessionStatus, isTokenMode, isTokenValid, tokenParam, name, thumbnailUrl, price, utils.item.fetchMetadata, utils.item.fetchMetadataByToken]);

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

  // Reset auto-fetch state and suggestions when URL changes
  useEffect(() => {
    setHasAutoFetched(false);
    setSuggestedName(null);
    setSuggestedImage(null);
  }, [url]);

  // Determine if the selected wishlist is someone else's (i.e., a gift idea target)
  const isGiftIdeaTarget = (() => {
    if (!selectedWishlistId || !tokenWishlistsData) return false;
    // Check if the selected wishlist is in giftIdeaWishlists (not user's own)
    return tokenWishlistsData.giftIdeaWishlists.some((w) => w.id === selectedWishlistId);
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedWishlistId) {
      notifications.error('Please select a wishlist');
      return;
    }

    if (!name.trim()) {
      notifications.error('Please enter an item name');
      return;
    }

    const itemData = {
      wishlistId: selectedWishlistId,
      name: name.trim(),
      url: url || undefined,
      thumbnailUrl: thumbnailUrl || undefined,
      price: price ? parseFloat(price) : undefined,
      notes: notes || undefined,
      priority,
      quantity: parseInt(quantity) || 1,
      size: size || undefined,
      color: color || undefined,
      colorHex: colorHex || undefined,
      shipDirectlyToOwner: isGiftIdeaTarget ? undefined : shipDirectlyToOwner,
    };

    if (isTokenMode) {
      // For gift ideas on someone else's wishlist, add type and visibility
      const tokenItemData = isGiftIdeaTarget
        ? {
            ...itemData,
            token: tokenParam,
            type: 'GIFT_IDEA' as const,
            visibleToGroup: giftIdeaVisibility === 'group',
          }
        : { ...itemData, token: tokenParam };
      await createItemByToken.mutateAsync(tokenItemData);
    } else {
      await createItem.mutateAsync(itemData);
    }
  };

  // URL validation helper
  const isValidUrl = (urlString: string): boolean => {
    try {
      new URL(urlString);
      return true;
    } catch {
      return false;
    }
  };

  // Process fetched metadata and apply/suggest values
  const processMetadata = (data: { title?: string; image?: string; price?: number }) => {
    const { title, image, price: fetchedPrice } = data;

    // For name: if empty, auto-fill; if different, suggest
    if (title) {
      if (!name.trim()) {
        setName(title);
        setSuggestedName(null);
      } else if (name.trim().toLowerCase() !== title.toLowerCase()) {
        setSuggestedName(title);
      }
    }

    // For image: if empty, auto-fill; if different, suggest
    if (image) {
      if (!thumbnailUrl) {
        setThumbnailUrl(image);
        setSuggestedImage(null);
      } else if (thumbnailUrl !== image) {
        setSuggestedImage(image);
      }
    }

    // For price: auto-fill if empty
    if (fetchedPrice !== undefined && !price) {
      setPrice(fetchedPrice.toString());
    }
  };

  const handleRefreshMetadata = async () => {
    if (!url) {
      notifications.error('Please enter a URL first');
      return;
    }

    setIsFetchingMetadata(true);
    setHasAutoFetched(true);
    setSuggestedName(null);
    setSuggestedImage(null);

    try {
      let result;
      if (isTokenMode) {
        result = await utils.item.fetchMetadataByToken.fetch({ token: tokenParam, url });
      } else {
        result = await utils.item.fetchMetadata.fetch({ url });
      }
      if (result.success && result.data) {
        processMetadata(result.data);
        notifications.success('Fetched item details from URL');
      }
    } catch {
      notifications.error('Failed to fetch URL metadata');
    } finally {
      setIsFetchingMetadata(false);
    }
  };

  // Auto-fetch metadata when URL input loses focus
  const handleUrlBlur = async () => {
    if (!url || !isValidUrl(url) || hasAutoFetched || isFetchingMetadata) return;
    if (isTokenMode && isTokenValid !== true) return;
    if (!isTokenMode && sessionStatus !== 'authenticated') return;

    setIsFetchingMetadata(true);
    setHasAutoFetched(true);
    setSuggestedName(null);
    setSuggestedImage(null);

    try {
      const result = isTokenMode
        ? await utils.item.fetchMetadataByToken.fetch({ token: tokenParam, url })
        : await utils.item.fetchMetadata.fetch({ url });

      if (result.success && result.data) {
        processMetadata(result.data);
      }
    } catch {
      // Silent failure for auto-fetch
    } finally {
      setIsFetchingMetadata(false);
    }
  };

  // Image upload mutations
  const uploadItemImage = trpc.item.uploadItemImage.useMutation();
  const uploadItemImageByToken = trpc.item.uploadItemImageByToken.useMutation();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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

    setIsUploadingImage(true);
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

          setThumbnailUrl(result.url);
          notifications.success('Image uploaded successfully!');
        } catch (error) {
          console.error('Upload failed:', error);
          notifications.error('Failed to upload image');
        } finally {
          setIsUploadingImage(false);
        }
      };
      reader.onerror = () => {
        notifications.error('Failed to read image file');
        setIsUploadingImage(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('File selection error:', error);
      notifications.error('Failed to process image');
      setIsUploadingImage(false);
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
    return (
      <PageContainer size="sm">
        <div className="py-16 space-y-8">
          <div className="text-center space-y-6">
            <div className="flex justify-center mb-4">
              <LogoWithCursor />
            </div>
            <div className="bg-success/10 p-6 rounded-full w-fit mx-auto">
              <Check className="w-16 h-16 text-success" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-base-content">Item Added!</h1>
              <p className="text-lg text-base-content/70">
                Successfully added to <span className="font-semibold text-primary">{successState.wishlistName}</span>
              </p>
            </div>
            <div className="pt-4">
              <p className="text-base-content/60">
                {isTokenMode ? (
                  <>You may now close this window or it will close in <span className="font-mono font-bold text-primary">{successState.countdown}</span> seconds</>
                ) : (
                  <>Redirecting to your wishlist in <span className="font-mono font-bold text-primary">{successState.countdown}</span> seconds...</>
                )}
              </p>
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
                  {/* Gift idea wishlists (other people's) */}
                  {tokenWishlistsData && tokenWishlistsData.giftIdeaWishlists.length > 0 && (
                    <optgroup label="Suggest Gift For...">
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

          {/* Offlist Idea Options - shown when selecting someone else's wishlist */}
          {isGiftIdeaTarget && (
            <div className="card bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
              <div className="card-body py-4">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <span className="font-medium text-amber-800 dark:text-amber-200">
                    Offlist Suggestion
                  </span>
                </div>
                <p className="text-sm text-amber-700 dark:text-amber-300 mb-3">
                  This will be added as an offlist idea for someone else. You&apos;ll automatically dib it when it&apos;s created.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <label className={`flex items-center gap-2 flex-1 cursor-pointer rounded-lg border px-3 py-2 transition-colors ${
                    giftIdeaVisibility === 'group'
                      ? 'border-primary bg-primary/10'
                      : 'border-base-300 bg-base-100 hover:border-base-content/30'
                  }`}>
                    <input
                      type="radio"
                      name="giftIdeaVisibility"
                      value="group"
                      checked={giftIdeaVisibility === 'group'}
                      onChange={() => setGiftIdeaVisibility('group')}
                      className="radio radio-sm radio-primary"
                    />
                    <Eye className="w-4 h-4 text-base-content/70" />
                    <div className="flex-1">
                      <span className="text-sm font-medium">Visible to group</span>
                      <p className="text-xs text-base-content/60">Others in the group can see and chip in</p>
                    </div>
                  </label>
                  <label className={`flex items-center gap-2 flex-1 cursor-pointer rounded-lg border px-3 py-2 transition-colors ${
                    giftIdeaVisibility === 'private'
                      ? 'border-primary bg-primary/10'
                      : 'border-base-300 bg-base-100 hover:border-base-content/30'
                  }`}>
                    <input
                      type="radio"
                      name="giftIdeaVisibility"
                      value="private"
                      checked={giftIdeaVisibility === 'private'}
                      onChange={() => setGiftIdeaVisibility('private')}
                      className="radio radio-sm radio-primary"
                    />
                    <EyeOff className="w-4 h-4 text-base-content/70" />
                    <div className="flex-1">
                      <span className="text-sm font-medium">Private</span>
                      <p className="text-xs text-base-content/60">Only you can see this suggestion</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Item Details */}
          <div className="space-y-3">
            {/* Thumbnail - drag and drop zone */}
            <div
              className={`relative flex h-40 w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                isDragging
                  ? 'border-primary bg-primary/10'
                  : 'border-base-content/25 hover:border-primary/50'
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files[0];
                if (file && file.type.startsWith('image/')) {
                  handleFileSelect({ target: { files: [file] } } as unknown as React.ChangeEvent<HTMLInputElement>);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              {thumbnailUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumbnailUrl}
                    alt="Thumbnail"
                    className="h-full w-full rounded-lg object-cover"
                    onError={() => setThumbnailUrl('')}
                  />
                  <button
                    type="button"
                    className="bg-error text-error-content hover:bg-error/90 absolute top-1 right-1 rounded-full p-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      setThumbnailUrl('');
                    }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2 text-base-content/60">
                  <ImageIcon className="h-6 w-6" />
                  <p className="text-sm">Drop or click to add image</p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelect}
            />
            {suggestedImage && (
              <button
                type="button"
                onClick={() => {
                  setThumbnailUrl(suggestedImage);
                  setSuggestedImage(null);
                }}
                className="text-xs text-primary hover:underline"
              >
                Use image from URL?
              </button>
            )}

            {/* Item Name */}
            <div>
              <Label htmlFor="itemName">Item Name *</Label>
              <Input
                id="itemName"
                size="sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Wireless Headphones"
              />
              {suggestedName && (
                <button
                  type="button"
                  onClick={() => {
                    setName(suggestedName);
                    setSuggestedName(null);
                  }}
                  className="text-xs text-primary hover:underline mt-1"
                >
                  Replace with &ldquo;{suggestedName}&rdquo;?
                </button>
              )}
            </div>

            {/* URL */}
            <div>
              <Label htmlFor="itemUrl">URL</Label>
              <div className="flex gap-2">
                <Input
                  id="itemUrl"
                  size="sm"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onBlur={handleUrlBlur}
                  placeholder="https://..."
                  className="flex-1"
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
                    onClick={handleRefreshMetadata}
                    disabled={!url}
                    title="Fetch details from URL"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Price & Quantity */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="itemPrice">Price</Label>
                <Input
                  id="itemPrice"
                  size="sm"
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="itemQuantity">Quantity</Label>
                <Input
                  id="itemQuantity"
                  size="sm"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="1"
                />
              </div>
            </div>

            {/* Priority (own wishlist only), Size & Color */}
            <div className={`grid gap-2 ${isGiftIdeaTarget ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {!isGiftIdeaTarget && (
                <div>
                  <Label htmlFor="itemPriority">Priority</Label>
                  <Select
                    id="itemPriority"
                    size="sm"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as 'LOW' | 'MEDIUM' | 'HIGH')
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
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  placeholder="e.g., XL"
                />
              </div>
              <div>
                <Label htmlFor="itemColor">Color</Label>
                <ColorPicker
                  id="itemColor"
                  size="sm"
                  value={color}
                  onChange={(value) => setColor(value)}
                  hexValue={colorHex}
                  onHexChange={(hex) => setColorHex(hex)}
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <Label htmlFor="itemNotes">Notes</Label>
              <Textarea
                id="itemNotes"
                size="sm"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional details..."
                rows={2}
              />
            </div>

            {/* Ship Directly To Me - only shown for own wishlists */}
            {!isGiftIdeaTarget && (
              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-base-300 bg-base-200/30 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={shipDirectlyToOwner}
                    onChange={(e) => setShipDirectlyToOwner(e.target.checked)}
                    className="checkbox checkbox-sm checkbox-primary"
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium">Ship directly to me</span>
                    <p className="text-xs text-base-content/60">Show your shipping address to gift givers for this item</p>
                  </div>
                </label>
                {shipDirectlyToOwner && !hasShippingAddress && (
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
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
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
            <Button
              type="submit"
              className="flex-1 btn-primary"
              disabled={!selectedWishlistId || !name.trim() || isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Adding...
                </>
              ) : isGiftIdeaTarget ? (
                <>
                  <Lightbulb className="w-4 h-4" />
                  Add Gift Suggestion
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Add to Wishlist
                </>
              )}
            </Button>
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
