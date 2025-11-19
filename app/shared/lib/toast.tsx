/**
 * Toast notification wrapper for react-hot-toast
 * Keeps support for the legacy notification API used across the app
 */

'use client';

import toast from 'react-hot-toast';

export interface NotificationOptions {
  title?: string;
  message?: string;
  color?: 'success' | 'error' | 'info' | 'warning';
  autoClose?: number | false;
}

export function showNotification(options: NotificationOptions) {
  const { title, message, color = 'info', autoClose = 4000 } = options;

  const content = title ? (
    <div>
      <div style={{ fontWeight: 600, marginBottom: '4px' }}>{title}</div>
      {message && <div style={{ fontSize: '0.875rem' }}>{message}</div>}
    </div>
  ) : (
    message || ''
  );

  const toastOptions = {
    duration: autoClose === false ? Infinity : autoClose,
  };

  switch (color) {
    case 'success':
      return toast.success(content, toastOptions);
    case 'error':
      return toast.error(content, toastOptions);
    case 'warning':
      return toast(content, { ...toastOptions, icon: '⚠️' });
    case 'info':
    default:
      return toast(content, toastOptions);
  }
}

export const notifications = {
  show: showNotification,
};
