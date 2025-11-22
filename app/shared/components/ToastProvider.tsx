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
          top: 80,
          right: 16,
          zIndex: 9999,
        }}
        toastOptions={{
          duration: 4000,
          style: {
            background: 'oklch(var(--n))',
            color: 'oklch(var(--nc))',
            border: 'none',
            borderRadius: 'var(--radius-box, 0.5rem)',
            padding: '12px 16px',
            fontSize: '0.9375rem',
            fontFamily: 'var(--font-nunito)',
            maxWidth: '380px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
          },
          success: {
            style: {
              background: 'oklch(var(--su))',
              color: 'oklch(var(--suc))',
            },
            iconTheme: {
              primary: 'oklch(var(--suc))',
              secondary: 'oklch(var(--su))',
            },
          },
          error: {
            style: {
              background: 'oklch(var(--er))',
              color: 'oklch(var(--erc))',
            },
            iconTheme: {
              primary: 'oklch(var(--erc))',
              secondary: 'oklch(var(--er))',
            },
          },
        }}
      />
    </>
  );
}
