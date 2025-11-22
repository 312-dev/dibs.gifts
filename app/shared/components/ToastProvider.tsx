'use client';

import { Toaster } from 'react-hot-toast';

/**
 * ToastProvider - Wrapper for react-hot-toast
 *
 * Provides toast notification functionality across the application.
 * Uses daisyUI semantic colors for consistent theming.
 *
 * Color mapping:
 * - success: green (--su/--suc)
 * - error: red (--er/--erc)
 * - warning: yellow/amber (--wa/--wac)
 * - info: blue (--in/--inc)
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        gutter={12}
        containerStyle={{
          top: 16,
          right: 16,
        }}
        toastOptions={{
          duration: 4000,
          style: {
            background: 'oklch(var(--b1))',
            color: 'oklch(var(--bc))',
            border: '1px solid oklch(var(--b3))',
            borderRadius: 'var(--radius-box, 0.5rem)',
            padding: '12px 16px',
            fontSize: '0.9375rem',
            fontFamily: 'var(--font-nunito)',
            maxWidth: '380px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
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
