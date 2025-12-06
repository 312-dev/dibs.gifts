import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useShareIntent } from 'expo-share-intent';
import { useEffect, useState, useRef } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { TRPCProvider, trpc } from '@/lib/trpc';
import { AuthProvider, useAuth } from '@/lib/auth';
import { config } from '@/lib/config';
import { BiometricProvider } from '@/lib/BiometricContext';
import { LockScreen } from '@/components/LockScreen';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(auth)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    // Primary body font
    'Nunito-Regular': require('../assets/fonts/Nunito-Regular.ttf'),
    // Heading font
    'Poppins-Bold': require('../assets/fonts/Poppins-Bold.ttf'),
    // Legacy/fallback
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Check onboarding status when authenticated
  const onboardingQuery = trpc.onboarding.checkOnboardingStatus.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const isInviteRoute = segments[0] === 'invite';
    const isShareRoute = segments[0] === 'share';
    const isOnboardingRoute = segments[0] === 'onboarding';
    const isPasswordRecoveryRoute = segments[0] === 'password-recovery';

    // Allow invite, share, and password recovery routes to handle their own auth
    if (isInviteRoute || isShareRoute || isPasswordRecoveryRoute) return;

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to login if not authenticated
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Check if onboarding is complete before redirecting to main app
      if (onboardingQuery.data && !onboardingQuery.data.hasCompletedOnboarding) {
        router.replace('/onboarding');
      } else if (onboardingQuery.data?.hasCompletedOnboarding) {
        router.replace('/(tabs)/home');
      }
    } else if (isAuthenticated && !isOnboardingRoute && !onboardingQuery.isLoading) {
      // If authenticated and onboarding not complete, redirect to onboarding
      if (onboardingQuery.data && !onboardingQuery.data.hasCompletedOnboarding) {
        router.replace('/onboarding');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, isLoading, segments, onboardingQuery.data, onboardingQuery.isLoading]);

  return <>{children}</>;
}

/**
 * Extracts URL from shared text content
 * Handles cases where the shared text contains a URL along with other text
 */
function extractUrlFromText(text: string): string | null {
  if (!text) return null;

  // Try to find a URL in the text
  const urlRegex = /https?:\/\/[^\s]+/gi;
  const matches = text.match(urlRegex);

  if (matches && matches.length > 0) {
    // Return the first URL found
    return matches[0];
  }

  // If the whole text looks like a URL (no spaces), return it
  if (!text.includes(' ') && (text.includes('.') || text.startsWith('http'))) {
    return text.startsWith('http') ? text : `https://${text}`;
  }

  return null;
}

/**
 * Component to handle incoming share intents from other apps
 * Uses expo-share-intent for native iOS/Android share extension support
 */
function ShareIntentHandler() {
  const router = useRouter();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent();

  useEffect(() => {
    if (hasShareIntent && shareIntent) {
      // Extract URL from shared content
      let sharedUrl: string | null = null;

      // Check for web URL first
      if (shareIntent.webUrl) {
        sharedUrl = shareIntent.webUrl;
      }
      // Then check text content for URLs
      else if (shareIntent.text) {
        sharedUrl = extractUrlFromText(shareIntent.text);
      }

      if (sharedUrl) {
        // Navigate to share screen with the URL
        router.push({
          pathname: '/share',
          params: { url: sharedUrl },
        });

        // Reset the share intent after handling
        resetShareIntent();
      }
    }
  }, [hasShareIntent, shareIntent, router, resetShareIntent]);

  return null;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  // iOS Liquid Glass header options
  const glassHeaderOptions = Platform.OS === 'ios' ? {
    headerTransparent: true,
    headerBlurEffect: isDarkMode ? 'systemMaterialDark' : 'systemMaterial',
    headerStyle: { backgroundColor: 'transparent' },
  } as const : {};

  return (
    <TRPCProvider>
      <AuthProvider apiBaseUrl={config.apiBaseUrl}>
        <BiometricProvider>
          <ThemeProvider value={isDarkMode ? DarkTheme : DefaultTheme}>
            <ShareIntentHandler />
            <AuthGate>
              <Stack
                screenOptions={{
                  ...glassHeaderOptions,
                  headerTitleStyle: {
                    fontWeight: '600',
                    fontSize: 17,
                  },
                }}
              >
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
              <Stack.Screen name="group/[id]" options={{ title: 'Group' }} />
              <Stack.Screen name="group/[id]/edit" options={{ title: 'Edit Group', presentation: 'modal' }} />
              <Stack.Screen name="group/[id]/invite" options={{ title: 'Invite Members', presentation: 'modal' }} />
              <Stack.Screen name="group/[id]/members" options={{ title: 'Members' }} />
              <Stack.Screen name="group/[id]/create-event" options={{ title: 'New Event', presentation: 'modal' }} />
              <Stack.Screen name="group/[id]/event/[eventId]" options={{ title: 'Event' }} />
              <Stack.Screen name="group/[id]/event/[eventId]/edit" options={{ title: 'Edit Event', presentation: 'modal' }} />
              <Stack.Screen name="wishlist/[id]" options={{ title: 'Wishlist' }} />
              <Stack.Screen name="wishlist/[id]/add-item" options={{ title: 'Add Item', presentation: 'modal' }} />
              <Stack.Screen name="wishlist/[id]/edit" options={{ title: 'Edit Wishlist', presentation: 'modal' }} />
              <Stack.Screen name="wishlist/[id]/suggest-gift" options={{ title: 'Suggest Gift', presentation: 'modal' }} />
              <Stack.Screen name="item/[id]" options={{ title: 'Item' }} />
              <Stack.Screen name="item/[id]/edit" options={{ title: 'Edit Item', presentation: 'modal' }} />
              <Stack.Screen name="create-wishlist" options={{ title: 'Create Wishlist', presentation: 'modal' }} />
              <Stack.Screen name="create-group" options={{ title: 'Create Group', presentation: 'modal' }} />
              <Stack.Screen name="join-group" options={{ title: 'Join Group', presentation: 'modal' }} />
              <Stack.Screen name="edit-profile" options={{ title: 'Edit Profile', presentation: 'modal' }} />
              <Stack.Screen name="settings" options={{ title: 'Settings' }} />
              <Stack.Screen name="account" options={{ title: 'Account Settings' }} />
              <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
              <Stack.Screen name="notification-settings" options={{ title: 'Notification Settings' }} />
              <Stack.Screen name="help" options={{ title: 'Help & Support' }} />
              <Stack.Screen name="password-recovery" options={{ title: 'Reset Password' }} />
              <Stack.Screen name="shared-wishlists" options={{ title: 'Shared Wishlists' }} />
              <Stack.Screen name="followed-wishlists" options={{ title: 'Followed Wishlists' }} />
              <Stack.Screen name="spending" options={{ title: 'Spending Analytics' }} />
              <Stack.Screen name="search" options={{ title: 'Search' }} />
              <Stack.Screen name="drafts" options={{ title: 'Drafts' }} />
              <Stack.Screen name="invite" options={{ headerShown: false }} />
              <Stack.Screen name="onboarding" options={{ headerShown: false }} />
              <Stack.Screen name="share" options={{ title: 'Add to Wishlist', presentation: 'modal' }} />
              <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
              <Stack.Screen name="group-dib/[itemId]" options={{ title: 'Group Dib', presentation: 'modal' }} />
              </Stack>
              <LockScreen />
            </AuthGate>
          </ThemeProvider>
        </BiometricProvider>
      </AuthProvider>
    </TRPCProvider>
  );
}
