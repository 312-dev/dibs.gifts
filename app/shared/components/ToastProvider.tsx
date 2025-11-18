'use client';

import { Toaster } from 'react-hot-toast';

/**
 * ToastProvider - Wrapper for react-hot-toast
 *
 * Provides toast notification functionality across the application.
 * Replaces @mantine/notifications with react-hot-toast.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'oklch(var(--b1))',
            color: 'oklch(var(--bc))',
            border: '1px solid oklch(var(--b3))',
            borderRadius: 'var(--radius-md)',
            fontSize: '1rem',
            fontFamily: 'var(--font-nunito)',
          },
          success: {
            iconTheme: {
              primary: 'oklch(var(--su))',
              secondary: 'oklch(var(--suc))',
            },
          },
          error: {
            iconTheme: {
              primary: 'oklch(var(--er))',
              secondary: 'oklch(var(--erc))',
            },
          },
        }}
      />
    </>
  );
}
