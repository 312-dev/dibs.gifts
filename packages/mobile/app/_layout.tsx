import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { TRPCProvider } from '@/lib/trpc';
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

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const isInviteRoute = segments[0] === 'invite';

    // Allow invite route to handle its own auth - it redirects unauthenticated users itself
    if (isInviteRoute) return;

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to login if not authenticated
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect to home if authenticated and on auth screen
      router.replace('/(tabs)');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, isLoading, segments]);

  return <>{children}</>;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <TRPCProvider>
      <AuthProvider apiBaseUrl={config.apiBaseUrl}>
        <BiometricProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <AuthGate>
              <Stack>
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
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
              <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
              </Stack>
              <LockScreen />
            </AuthGate>
          </ThemeProvider>
        </BiometricProvider>
      </AuthProvider>
    </TRPCProvider>
  );
}
