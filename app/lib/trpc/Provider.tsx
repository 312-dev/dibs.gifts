'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { trpc, getTRPCClient } from './client';
import { TRPCClientError } from '@trpc/client';

// Error codes that should not be retried (resource doesn't exist or user lacks permission)
const NON_RETRYABLE_CODES = ['NOT_FOUND', 'FORBIDDEN', 'UNAUTHORIZED'];

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  // Don't retry more than 3 times
  if (failureCount >= 3) return false;

  // Check if it's a tRPC error with a non-retryable code
  if (error instanceof TRPCClientError) {
    const code = error.data?.code;
    if (code && NON_RETRYABLE_CODES.includes(code)) {
      return false;
    }
  }

  return true;
}

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Increase staleTime to reduce unnecessary refetches
            // Individual queries can override this with their own staleTime
            staleTime: 60 * 1000, // 1 minute default
            gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
            refetchOnWindowFocus: false,
            // Don't retry NOT_FOUND, FORBIDDEN, or UNAUTHORIZED errors
            retry: shouldRetryQuery,
          },
        },
      })
  );
  const [trpcClient] = useState(() => getTRPCClient());

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
