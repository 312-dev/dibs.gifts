/**
 * Toast notification wrapper for react-hot-toast
 * Provides consistent notification styling across the application
 */

'use client';

import toast from 'react-hot-toast';
import { AlertTriangle, Info, Check } from 'lucide-react';

export interface NotificationOptions {
  title?: string;
  message?: string;
  color?: 'success' | 'error' | 'info' | 'warning';
  autoClose?: number | false;
}

/**
 * Renders notification content with optional title and message
 */
function renderContent(title?: string, message?: string) {
  if (title) {
    return (
      <div>
        <div style={{ fontWeight: 600, marginBottom: message ? '4px' : 0 }}>{title}</div>
        {message && <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>{message}</div>}
      </div>
    );
  }
  return message || '';
}

/**
 * Attempts to parse and format Zod validation errors from tRPC
 * tRPC sends Zod errors as JSON array in the message field
 */
function formatZodError(message: string): string | null {
  try {
    // Check if the message looks like a JSON array (Zod error format)
    if (!message.startsWith('[')) return null;

    const parsed = JSON.parse(message);
    if (!Array.isArray(parsed)) return null;

    // Extract human-readable messages from Zod issues
    const messages = parsed
      .map((issue: { message?: string; path?: string[] }) => {
        if (issue.message) {
          return issue.message;
        }
        return null;
      })
      .filter(Boolean);

    if (messages.length === 0) return null;

    // Return first message for single errors, or join for multiple
    return messages.length === 1
      ? messages[0]
      : messages.join('. ');
  } catch {
    return null;
  }
}

/**
 * Extracts error message from various error types
 */
function getErrorMessage(error: unknown, fallback = 'An error occurred'): string {
  if (error instanceof Error) {
    // Try to parse as Zod validation error first
    const zodMessage = formatZodError(error.message);
    if (zodMessage) return zodMessage;
    return error.message;
  }
  if (typeof error === 'string') {
    // Try to parse as Zod validation error first
    const zodMessage = formatZodError(error);
    if (zodMessage) return zodMessage;
    return error;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String((error as { message: unknown }).message);
    // Try to parse as Zod validation error first
    const zodMessage = formatZodError(message);
    if (zodMessage) return zodMessage;
    return message;
  }
  return fallback;
}

/**
 * Core notification function - supports all options
 */
export function showNotification(options: NotificationOptions) {
  const { title, message, color = 'info', autoClose = 5000 } = options;

  const content = renderContent(title, message);
  const toastOptions = {
    duration: autoClose === false ? Infinity : autoClose,
  };

  switch (color) {
    case 'success':
      return toast.success(content, toastOptions);
    case 'error':
      return toast.error(content, { ...toastOptions, duration: autoClose === false ? Infinity : (autoClose || 6000) });
    case 'warning':
      return toast(content, {
        ...toastOptions,
        icon: <AlertTriangle size={20} />,
        style: {
          background: 'var(--color-warning)',
          color: 'var(--color-warning-content)',
          border: 'none',
        },
      });
    case 'info':
    default:
      return toast(content, {
        ...toastOptions,
        icon: <Info size={20} />,
        style: {
          background: 'var(--color-info)',
          color: 'var(--color-info-content)',
          border: 'none',
        },
      });
  }
}

/**
 * Unified notifications API
 *
 * Usage examples:
 * - notifications.success('Item saved')
 * - notifications.success('Saved', 'Your changes have been saved')
 * - notifications.error(error)
 * - notifications.error('Failed to save', error)
 * - notifications.promise(asyncFn(), { loading: 'Saving...', success: 'Saved!', error: 'Failed' })
 */
export const notifications = {
  /**
   * Show a notification with full options
   */
  show: showNotification,

  /**
   * Show a success notification
   * @param titleOrMessage - Title (if message provided) or standalone message
   * @param message - Optional message (makes first param the title)
   */
  success: (titleOrMessage: string, message?: string) => {
    if (message) {
      return showNotification({ title: titleOrMessage, message, color: 'success' });
    }
    return showNotification({ message: titleOrMessage, color: 'success' });
  },

  /**
   * Show an error notification
   * @param titleOrError - Title string, Error object, or unknown error
   * @param errorOrMessage - Error object or message string
   */
  error: (titleOrError: string | unknown, errorOrMessage?: unknown) => {
    // Case 1: notifications.error(error) - just an error object
    if (typeof titleOrError !== 'string') {
      return showNotification({
        title: 'Error',
        message: getErrorMessage(titleOrError),
        color: 'error',
      });
    }

    // Case 2: notifications.error('Title', error) - title with error object
    if (errorOrMessage !== undefined && typeof errorOrMessage !== 'string') {
      return showNotification({
        title: titleOrError,
        message: getErrorMessage(errorOrMessage),
        color: 'error',
      });
    }

    // Case 3: notifications.error('Title', 'message') - title with message string
    if (typeof errorOrMessage === 'string') {
      return showNotification({
        title: titleOrError,
        message: errorOrMessage,
        color: 'error',
      });
    }

    // Case 4: notifications.error('message') - just a message string
    return showNotification({ message: titleOrError, color: 'error' });
  },

  /**
   * Show a warning notification
   * @param titleOrMessage - Title (if message provided) or standalone message
   * @param message - Optional message (makes first param the title)
   */
  warning: (titleOrMessage: string, message?: string) => {
    if (message) {
      return showNotification({ title: titleOrMessage, message, color: 'warning' });
    }
    return showNotification({ message: titleOrMessage, color: 'warning' });
  },

  /**
   * Show an info notification
   * @param titleOrMessage - Title (if message provided) or standalone message
   * @param message - Optional message (makes first param the title)
   */
  info: (titleOrMessage: string, message?: string) => {
    if (message) {
      return showNotification({ title: titleOrMessage, message, color: 'info' });
    }
    return showNotification({ message: titleOrMessage, color: 'info' });
  },

  /**
   * Show a promise-based notification with loading, success, and error states
   * Useful for async operations
   */
  promise: <T,>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((err: unknown) => string);
    }
  ) => {
    return toast.promise(promise, {
      loading: messages.loading,
      success: (data) =>
        typeof messages.success === 'function' ? messages.success(data) : messages.success,
      error: (err) =>
        typeof messages.error === 'function' ? messages.error(err) : messages.error,
    });
  },

  /**
   * Dismiss a specific toast or all toasts
   */
  dismiss: (toastId?: string) => toast.dismiss(toastId),

  /**
   * Show a success notification with an undo action button
   * @param message - The success message to display
   * @param onUndo - Callback function when undo is clicked
   * @param autoClose - Time in ms before auto-dismissing (default 6000)
   */
  successWithUndo: (message: string, onUndo: () => void, autoClose = 6000) => {
    return toast(
      (t) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span>{message}</span>
          <button
            onClick={() => {
              onUndo();
              toast.dismiss(t.id);
            }}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '6px',
              padding: '4px 12px',
              fontSize: '12px',
              cursor: 'pointer',
              fontWeight: 600,
              color: 'inherit',
            }}
          >
            Undo
          </button>
        </div>
      ),
      {
        duration: autoClose,
        icon: <Check size={20} />,
        style: {
          background: 'oklch(85% 0.12 145)',
          color: 'oklch(30% 0.12 145)',
          border: 'none',
        },
      }
    );
  },
};
