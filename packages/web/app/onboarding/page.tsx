'use client';

import { Suspense, useState } from 'react';
import { useSession } from 'next-auth/react';
import { redirect, useRouter, useSearchParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Progress } from '@/shared/ui';
import { WelcomeStep } from './components/WelcomeStep';
import { ProfileSetupStep } from './components/ProfileSetupStep';
import { ShippingAddressStep } from './components/ShippingAddressStep';
import { CompletionStep } from './components/CompletionStep';
import { notifications } from '@/shared/lib/toast';
import { Loader2 } from 'lucide-react';

type OnboardingStep = 'welcome' | 'profile' | 'shipping' | 'completion';

interface OnboardingData {
  displayName: string;
  birthDate: string;
  customAvatarUrl?: string;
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
  };
}

function OnboardingPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next'); // Optional redirect after onboarding (e.g., from invite flow)

  const { data: session, status } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  // Check if user has already completed onboarding (only when authenticated)
  const { data: onboardingStatus } =
    trpc.onboarding.checkOnboardingStatus.useQuery(undefined, {
      enabled: status === 'authenticated',
    });

  const [currentStep, setCurrentStep] = useState<OnboardingStep>('welcome');
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({
    displayName: session?.user?.name || session?.user?.email?.split('@')[0] || '',
    birthDate: '',
    allowOfflistIdeas: true,
  });

  // Check for pending invites when onboarding completes
  const { refetch: fetchPendingInvites } = trpc.group.listPendingInvitesForUser.useQuery(undefined, {
    enabled: false, // Don't fetch automatically, we'll trigger it manually
  });

  const completeOnboardingMutation = trpc.onboarding.completeOnboarding.useMutation({
    onSuccess: async () => {
      setCurrentStep('completion');

      // If we have a specific next URL (e.g., from invite flow), use that
      if (nextUrl) {
        setTimeout(() => {
          router.push(nextUrl);
        }, 2000);
        return;
      }

      // Check for pending invites
      try {
        const result = await fetchPendingInvites();
        const hasPendingInvites = result.data && result.data.length > 0;

        setTimeout(() => {
          if (hasPendingInvites) {
            // Redirect to groups page so they can see and accept their invites
            notifications.success('You have pending group invites!', 'Check them out on the Groups page');
            router.push('/groups');
          } else {
            router.push('/dashboard');
          }
        }, 2000);
      } catch {
        // On error, just go to dashboard
        setTimeout(() => {
          router.push('/dashboard');
        }, 2000);
      }
    },
    onError: (error) => {
      console.error('Onboarding error:', error);
      notifications.error('Failed to complete onboarding', 'Please try again');
    },
  });

  const handleStepComplete = (stepData: Partial<OnboardingData>) => {
    const updatedData = { ...onboardingData, ...stepData };
    setOnboardingData(updatedData);

    // Progress to next step
    if (currentStep === 'welcome') {
      setCurrentStep('profile');
    } else if (currentStep === 'profile') {
      setCurrentStep('shipping');
    } else if (currentStep === 'shipping') {
      // Final step - submit all data
      completeOnboardingMutation.mutate(updatedData);
    }
  };

  const handleSkipAddress = () => {
    // Complete onboarding without shipping address
    completeOnboardingMutation.mutate(onboardingData);
  };

  const handleBack = () => {
    if (currentStep === 'profile') {
      setCurrentStep('welcome');
    } else if (currentStep === 'shipping') {
      setCurrentStep('profile');
    }
  };

  // Loading states
  if (status === 'loading' || !session) return null;

  // Redirect if already completed onboarding
  if (onboardingStatus?.hasCompletedOnboarding) {
    router.push(nextUrl || '/dashboard');
    return null;
  }

  // Calculate progress value
  const progressValue =
    currentStep === 'welcome'
      ? 25
      : currentStep === 'profile'
        ? 50
        : currentStep === 'shipping'
          ? 75
          : 100;

  return (
    <div className="from-base-100 to-base-200/20 flex min-h-screen items-center justify-center bg-linear-to-br p-4">
      <div className="w-full max-w-2xl">
        {/* Progress indicator */}
        <div className="mb-8">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-base-content/60 text-sm">
              Step{' '}
              {currentStep === 'welcome'
                ? 1
                : currentStep === 'profile'
                  ? 2
                  : currentStep === 'shipping'
                    ? 3
                    : 4}{' '}
              of 4
            </span>
            <span className="text-base-content/60 text-sm">
              {currentStep === 'welcome' && 'Welcome'}
              {currentStep === 'profile' && 'Profile Setup'}
              {currentStep === 'shipping' && 'Shipping Address'}
              {currentStep === 'completion' && 'All Done!'}
            </span>
          </div>
          <Progress value={progressValue} className="h-2" />
        </div>

        {/* Step content */}
        <div className="bg-base-200 rounded-lg border p-8 shadow-lg">
          {currentStep === 'welcome' && (
            <WelcomeStep
              onContinue={(consentData) => handleStepComplete(consentData)}
            />
          )}

          {currentStep === 'profile' && (
            <ProfileSetupStep
              initialData={onboardingData}
              onComplete={handleStepComplete}
              onBack={handleBack}
            />
          )}

          {currentStep === 'shipping' && (
            <ShippingAddressStep
              initialData={onboardingData.shippingAddress}
              onComplete={handleStepComplete}
              onSkip={handleSkipAddress}
              onBack={handleBack}
              isSubmitting={completeOnboardingMutation.isPending}
            />
          )}

          {currentStep === 'completion' && <CompletionStep />}
        </div>
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-base-100">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
        <p className="mt-4 text-base-content/60">Loading...</p>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <OnboardingPageContent />
    </Suspense>
  );
}
