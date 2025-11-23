'use client';

import { Toaster } from 'react-hot-toast';

/**
 * ToastProvider - Wrapper for react-hot-toast
 *
 * Provides toast notification functionality across the application.
 * Uses a card-style appearance with colored left border accent.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        gutter={12}
        containerStyle={{
          bottom: 20,
          right: 20,
          zIndex: 9999,
        }}
        toastOptions={{
          duration: 5000,
          style: {
            borderRadius: '0.75rem',
            padding: '16px 20px',
            fontSize: '0.9375rem',
            fontFamily: 'var(--font-nunito)',
            maxWidth: '380px',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15), 0 4px 12px rgba(0, 0, 0, 0.1)',
            background: 'var(--color-base-100)',
            color: 'var(--color-base-content)',
            border: '1px solid var(--color-base-300)',
          },
          success: {
            duration: 5000,
            style: {
              background: 'var(--color-success)',
              color: 'var(--color-success-content)',
              border: 'none',
            },
            iconTheme: {
              primary: 'var(--color-success-content)',
              secondary: 'var(--color-success)',
            },
          },
          error: {
            duration: 6000,
            style: {
              background: 'var(--color-error)',
              color: 'var(--color-error-content)',
              border: 'none',
            },
            iconTheme: {
              primary: 'var(--color-error-content)',
              secondary: 'var(--color-error)',
            },
          },
        }}
      />
    </>
  );
}
