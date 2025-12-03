import { createTRPCReact } from '@trpc/react-query';
import { httpBatchLink } from '@trpc/client';
import type { AppRouter } from '@dibgifts/web/trpc-types';
import superjson from 'superjson';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

// Create the tRPC React hooks
export const trpc = createTRPCReact<AppRouter>();

// Get the API base URL from environment or constants
function getBaseUrl(): string {
  // Check for environment variable first (for development)
  const envUrl = Constants.expoConfig?.extra?.apiUrl;
  if (envUrl) return envUrl;

  // Default to localhost for development
  // In production, this should be your deployed API URL
  if (__DEV__) {
    // Use your computer's IP address for physical device testing
    // For simulator/emulator, localhost works
    return 'http://localhost:3000';
  }

  // Production URL - update this when deploying
  return 'https://dibgifts.com';
}

// Token storage key
const AUTH_TOKEN_KEY = 'dibgifts_auth_token';

// Get stored auth token
export async function getAuthToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

// Store auth token
export async function setAuthToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
}

// Clear auth token
export async function clearAuthToken(): Promise<void> {
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
}

// Create tRPC client with auth headers
export function createTRPCClient() {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: `${getBaseUrl()}/api/trpc`,
        transformer: superjson,
        async headers() {
          const token = await getAuthToken();
          return token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {};
        },
      }),
    ],
  });
}
