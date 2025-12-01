'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { Modal, Button, Input, Label, Progress } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { Mail, Loader2, CheckCircle, Gift, Heart, Lightbulb } from 'lucide-react';
import { WelcomeStep } from '@/app/onboarding/components/WelcomeStep';
import { ProfileSetupStep } from '@/app/onboarding/components/ProfileSetupStep';
import { ShippingAddressStep } from '@/app/onboarding/components/ShippingAddressStep';

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

type ModalStep =
  | 'auth'
  | 'check-email'
  | 'onboarding-welcome'
  | 'onboarding-profile'
  | 'onboarding-shipping'
  | 'completing'
  | 'success';

type AuthModalMode = 'dib' | 'follow' | 'offlist';

interface AuthDibModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Mode determines whether auth is for dibbing an item, following a wishlist, or adding an offlist idea */
  mode?: AuthModalMode;
  // Dib mode props
  itemId?: string;
  itemName?: string;
  itemPrice?: number | null;
  // Common props
  wishlistId: string;
  wishlistOwnerName?: string;
  shareToken?: string;
  onComplete: () => void;
  /** @deprecated Use onComplete instead */
  onDibComplete?: () => void;
}

interface OnboardingData {
  displayName: string;
  birthDate: string;
  giftPreferences?: string;
  allowOfflistIdeas: boolean;
  privacyConsent?: boolean;
  emailConsent?: boolean;
  shippingAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    specialInstructions?: string;
  };
}

function generateUUID(): string {
  return crypto.randomUUID();
}

export function AuthDibModal({
  isOpen,
  onClose,
  mode = 'dib',
  itemId,
  itemName,
  itemPrice,
  wishlistId,
  wishlistOwnerName,
  shareToken,
  onComplete,
  onDibComplete,
}: AuthDibModalProps) {
  // Support legacy onDibComplete prop
  const handleComplete = onComplete || onDibComplete || (() => {});
  const isFollowMode = mode === 'follow';
  const isOfflistMode = mode === 'offlist';
  const { data: session, status: sessionStatus, update: updateSession } = useSession();
  const isAuthenticated = sessionStatus === 'authenticated';

  // Step state
  const [step, setStep] = useState<ModalStep>('auth');
  const [error, setError] = useState<string | null>(null);

  // Auth state
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authSessionId, setAuthSessionId] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [pollExpired, setPollExpired] = useState(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Onboarding state
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({
    displayName: '',
    birthDate: '',
    allowOfflistIdeas: true,
  });

  // Check onboarding status
  const { data: onboardingStatus, refetch: refetchOnboardingStatus } =
    trpc.onboarding.checkOnboardingStatus.useQuery(undefined, {
      enabled: isAuthenticated,
    });

  // Complete onboarding mutation
  const completeOnboardingMutation = trpc.onboarding.completeOnboarding.useMutation({
    onSuccess: () => {
      setStep('completing');
      executeDib();
    },
    onError: (err) => {
      setError('Failed to complete account setup. Please try again.');
      console.error('Onboarding error:', err);
    },
  });

  // Call dibs mutation
  const callDibsMutation = trpc.dib.callDibs.useMutation({
    onSuccess: () => {
      setStep('success');
      // Auto-close after showing success
      setTimeout(() => {
        handleComplete();
        onClose();
      }, 2000);
    },
    onError: (err) => {
      setError('Failed to dib the item. Please try again.');
      console.error('Dib error:', err);
    },
  });

  // Follow wishlist mutation
  const followMutation = trpc.wishlistFollower.follow.useMutation({
    onSuccess: () => {
      setStep('success');
      // Auto-close after showing success
      setTimeout(() => {
        handleComplete();
        onClose();
      }, 2000);
    },
    onError: (err) => {
      setError('Failed to follow the wishlist. Please try again.');
      console.error('Follow error:', err);
    },
  });

  // Execute the action (dib, follow, or offlist)
  const executeAction = useCallback(() => {
    if (isOfflistMode) {
      // For offlist mode, we just complete auth - parent handles opening the add dialog
      setStep('success');
      setTimeout(() => {
        handleComplete();
        onClose();
      }, 1500);
    } else if (isFollowMode) {
      followMutation.mutate({ wishlistId });
    } else if (itemId) {
      callDibsMutation.mutate({ itemId });
    }
  }, [isOfflistMode, isFollowMode, followMutation, wishlistId, callDibsMutation, itemId, handleComplete, onClose]);

  // Legacy alias for executeDib
  const executeDib = executeAction;

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
    };
  }, []);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setStep('auth');
      setError(null);
      setEmail('');
      setIsLoading(false);
      setAuthSessionId(null);
      setIsPolling(false);
      setPollExpired(false);
      setOnboardingData({
        displayName: '',
        birthDate: '',
        allowOfflistIdeas: true,
      });
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
    }
  }, [isOpen]);

  // Track if we've already handled the auth completion to prevent double-processing
  const hasHandledAuthRef = useRef(false);

  // When session becomes authenticated (either from polling or initial load), check if onboarding is needed
  useEffect(() => {
    // Reset the flag when modal closes
    if (!isOpen) {
      hasHandledAuthRef.current = false;
      return;
    }

    // Only handle auth/check-email steps - don't interfere with onboarding or other steps
    if (step !== 'auth' && step !== 'check-email') {
      return;
    }

    if (isAuthenticated && !hasHandledAuthRef.current) {
      hasHandledAuthRef.current = true;
      refetchOnboardingStatus().then((result) => {
        if (result.data?.hasCompletedOnboarding) {
          // User has completed onboarding, go straight to action
          setStep('completing');
          executeAction();
        } else {
          // User needs onboarding
          setOnboardingData((prev) => ({
            ...prev,
            displayName: session?.user?.name || session?.user?.email?.split('@')[0] || '',
          }));
          setStep('onboarding-welcome');
        }
      });
    }
  }, [
    isOpen,
    isAuthenticated,
    step,
    refetchOnboardingStatus,
    executeAction,
    session?.user?.name,
    session?.user?.email,
  ]);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const checkAuthStatus = useCallback(
    async (sessionId: string) => {
      try {
        const res = await fetch(`/api/auth/magic-link-status?id=${sessionId}`);
        if (!res.ok) return;

        const data = await res.json();

        if (data.status === 'completed') {
          stopPolling();
          // Refresh session to pick up new auth state
          // The updateSession will trigger the useEffect that checks onboarding status
          await updateSession();
        } else if (data.status === 'expired') {
          stopPolling();
          setPollExpired(true);
        }
      } catch (err) {
        console.error('Error checking auth status:', err);
      }
    },
    [stopPolling, updateSession]
  );

  const startPolling = useCallback(
    (sessionId: string) => {
      setIsPolling(true);
      setPollExpired(false);

      pollIntervalRef.current = setInterval(() => {
        checkAuthStatus(sessionId);
      }, POLL_INTERVAL_MS);

      pollTimeoutRef.current = setTimeout(() => {
        stopPolling();
        setPollExpired(true);
      }, POLL_TIMEOUT_MS);
    },
    [checkAuthStatus, stopPolling]
  );

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setPollExpired(false);

    try {
      const newAuthSessionId = generateUUID();

      // Register the session with the server
      const registerRes = await fetch('/api/auth/magic-link-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, authSessionId: newAuthSessionId }),
      });

      if (!registerRes.ok) {
        const data = await registerRes.json();
        throw new Error(data.error || 'Failed to register session');
      }

      // Build callback URL that returns to the wishlist with modal context
      const currentUrl = `${window.location.origin}/wishlists/${wishlistId}${shareToken ? `?token=${shareToken}` : ''}`;
      const callbackUrl = `${currentUrl}${currentUrl.includes('?') ? '&' : '?'}authComplete=true&pendingItemId=${itemId}&authSessionId=${newAuthSessionId}`;

      setAuthSessionId(newAuthSessionId);

      const result = await signIn('resend', {
        email,
        redirect: false,
        callbackUrl,
      });

      if (result?.ok) {
        setStep('check-email');
        startPolling(newAuthSessionId);
      } else {
        setError('Failed to send magic link. Please try again.');
      }
    } catch (err) {
      console.error('Sign in error:', err);
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendMagicLink = async (e: React.MouseEvent) => {
    e.preventDefault();
    stopPolling();
    setPollExpired(false);
    setAuthSessionId(null);
    await handleSendMagicLink(e as unknown as React.FormEvent);
  };

  // Onboarding step handlers using shared components
  const handleWelcomeComplete = (consentData: { privacyConsent: boolean; emailConsent: boolean }) => {
    setOnboardingData((prev) => ({ ...prev, ...consentData }));
    setStep('onboarding-profile');
  };

  const handleProfileComplete = (profileData: Partial<OnboardingData>) => {
    setOnboardingData((prev) => ({ ...prev, ...profileData }));
    setStep('onboarding-shipping');
  };

  const handleShippingComplete = (shippingData: { shippingAddress?: OnboardingData['shippingAddress'] }) => {
    const finalData = { ...onboardingData, ...shippingData };
    completeOnboardingMutation.mutate(finalData);
  };

  const handleSkipShipping = () => {
    completeOnboardingMutation.mutate(onboardingData);
  };

  // Calculate progress
  const getProgress = () => {
    switch (step) {
      case 'auth':
      case 'check-email':
        return 20;
      case 'onboarding-welcome':
        return 40;
      case 'onboarding-profile':
        return 60;
      case 'onboarding-shipping':
        return 80;
      case 'completing':
      case 'success':
        return 100;
      default:
        return 0;
    }
  };

  const renderContent = () => {
    switch (step) {
      case 'auth':
        return (
          <div className="space-y-6">
            {/* Context card - shows item for dib mode, wishlist info for follow/offlist mode */}
            {isOfflistMode ? (
              <div className="bg-base-200 rounded-lg p-4 flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-warning/10">
                  <Lightbulb className="h-5 w-5 text-warning" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">Offlist Gift Idea</p>
                  <p className="text-sm text-base-content/60">For {wishlistOwnerName || 'this wishlist'}</p>
                </div>
              </div>
            ) : isFollowMode ? (
              <div className="bg-base-200 rounded-lg p-4 flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10">
                  <Heart className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{wishlistOwnerName ? `${wishlistOwnerName}'s Wishlist` : 'This Wishlist'}</p>
                  <p className="text-sm text-base-content/60">Follow to get updates</p>
                </div>
              </div>
            ) : (
              <div className="bg-base-200 rounded-lg p-4 flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10">
                  <Gift className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{itemName}</p>
                  {itemPrice !== null && itemPrice !== undefined && (
                    <p className="text-sm text-base-content/60">${itemPrice.toFixed(2)}</p>
                  )}
                </div>
              </div>
            )}

            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold">
                {isOfflistMode
                  ? 'Sign in to add your gift idea'
                  : isFollowMode
                    ? 'Sign in to follow this wishlist'
                    : 'Sign in to dib this gift'}
              </h3>
              <p className="text-base-content/60 text-sm">
                We&apos;ll send you a magic link - no password needed
              </p>
            </div>

            {error && (
              <div className="alert alert-error">
                <span className="text-sm">{error}</span>
              </div>
            )}

            <form onSubmit={handleSendMagicLink} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="auth-email">Email address</Label>
                <Input
                  id="auth-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  autoComplete="email"
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading || !email}>
                {isLoading ? 'Sending...' : 'Send Magic Link'}
              </Button>
            </form>
          </div>
        );

      case 'check-email':
        return (
          <div className="space-y-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <Mail className="h-8 w-8 text-success" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold">Check your email</h3>
              <p className="text-base-content/60">
                We sent a magic link to <strong className="text-base-content">{email}</strong>
              </p>
            </div>

            {/* Context reminder */}
            <div className="bg-base-200 rounded-lg p-3 text-sm">
              <p className="text-base-content/70">
                {isOfflistMode
                  ? <>Click the link to add your <strong>offlist gift idea</strong></>
                  : isFollowMode
                    ? <>Click the link to follow <strong>{wishlistOwnerName ? `${wishlistOwnerName}'s wishlist` : 'this wishlist'}</strong></>
                    : <>Click the link to continue dibbing <strong>{itemName}</strong></>
                }
              </p>
            </div>

            {isPolling && (
              <div className="flex items-center justify-center gap-2 text-base-content/70 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Waiting for you to sign in...</span>
              </div>
            )}

            {pollExpired && (
              <div className="alert alert-warning text-sm">
                <span>The session has expired. Please request a new link.</span>
              </div>
            )}

            <p className="text-base-content/70 text-sm">
              The link will expire in 24 hours.
            </p>

            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  stopPolling();
                  setStep('auth');
                  setError(null);
                  setAuthSessionId(null);
                  setPollExpired(false);
                }}
              >
                Try again with a different email
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                onClick={handleResendMagicLink}
                disabled={isLoading}
              >
                {isLoading ? 'Sending...' : 'Resend magic link'}
              </Button>
            </div>
          </div>
        );

      case 'onboarding-welcome':
        return (
          <WelcomeStep
            onContinue={handleWelcomeComplete}
            compact
          />
        );

      case 'onboarding-profile':
        return (
          <ProfileSetupStep
            initialData={onboardingData}
            onComplete={handleProfileComplete}
            onBack={() => setStep('onboarding-welcome')}
            compact
          />
        );

      case 'onboarding-shipping':
        return (
          <ShippingAddressStep
            initialData={onboardingData.shippingAddress}
            onComplete={handleShippingComplete}
            onSkip={handleSkipShipping}
            onBack={() => setStep('onboarding-profile')}
            isSubmitting={completeOnboardingMutation.isPending}
            compact
            submitText={
              isOfflistMode
                ? 'Complete & Add Idea'
                : isFollowMode
                  ? 'Complete & Follow'
                  : 'Complete & Dib'
            }
            submittingText="Completing..."
          />
        );

      case 'completing':
        return (
          <div className="space-y-6 py-8 text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
            <div className="space-y-2">
              <h3 className="text-xl font-bold">
                {isOfflistMode
                  ? 'Setting up...'
                  : isFollowMode
                    ? 'Following wishlist...'
                    : 'Completing your dib...'}
              </h3>
              <p className="text-base-content/60">Just a moment</p>
            </div>
          </div>
        );

      case 'success':
        return (
          <div className="space-y-6 py-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              {isOfflistMode ? (
                <Lightbulb className="h-8 w-8 text-success" />
              ) : isFollowMode ? (
                <Heart className="h-8 w-8 text-success fill-success" />
              ) : (
                <CheckCircle className="h-8 w-8 text-success" />
              )}
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold">
                {isOfflistMode
                  ? 'Ready to add your idea!'
                  : isFollowMode
                    ? 'Now following!'
                    : 'You dibbed it!'}
              </h3>
              <p className="text-base-content/60">
                {isOfflistMode
                  ? 'Opening the add idea form...'
                  : isFollowMode
                    ? `You're now following ${wishlistOwnerName ? `${wishlistOwnerName}'s wishlist` : 'this wishlist'}`
                    : `${itemName} is now yours to get`
                }
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const showProgress = ['onboarding-welcome', 'onboarding-profile', 'onboarding-shipping'].includes(
    step
  );

  const modalTitle = step === 'success' || step === 'completing'
    ? undefined
    : isOfflistMode
      ? 'Add Offlist Idea'
      : isFollowMode
        ? 'Follow this Wishlist'
        : 'Dib this Gift';

  return (
    <Modal
      opened={isOpen}
      onClose={onClose}
      title={modalTitle}
      size="md"
    >
      {showProgress && (
        <div className="mb-6">
          <Progress value={getProgress()} className="h-1" />
        </div>
      )}
      {error && step !== 'auth' && (
        <div className="alert alert-error mb-4">
          <span className="text-sm">{error}</span>
        </div>
      )}
      {renderContent()}
    </Modal>
  );
}
