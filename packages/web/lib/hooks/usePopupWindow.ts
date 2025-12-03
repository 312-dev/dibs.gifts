'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { supportsBroadcastChannel } from '@/lib/utils/device';

/**
 * Hook to manage a popup window for the dib list.
 * Handles opening, focusing, and lifecycle management of the popup.
 *
 * @returns Object with popup control functions and state
 */
export function usePopupWindow() {
  const popupRef = useRef<Window | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Opens the popup window or focuses it if already open.
   * Shows an alert if popup is blocked by the browser.
   */
  const openPopup = useCallback(() => {
    // If popup already exists and is open, just focus it
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.focus();
      return;
    }

    // Calculate centered position
    const width = 500;
    const height = 800;
    const left = Math.round((window.screen.width - width) / 2);
    const top = Math.round((window.screen.height - height) / 2);

    // Window features for the popup
    const windowFeatures = [
      `width=${width}`,
      `height=${height}`,
      `left=${left}`,
      `top=${top}`,
      'resizable=yes',
      'scrollbars=yes',
      'status=no',
      'toolbar=no',
      'menubar=no',
      'location=no',
    ].join(',');

    // Open the popup
    const popup = window.open('/dibs/popup', 'dibsPopup', windowFeatures);

    if (!popup) {
      // Popup was blocked
      alert(
        'Popup blocked! Please allow popups for this site to use the Pop Out feature.'
      );
      return;
    }

    popupRef.current = popup;
    setIsPopupOpen(true);

    // Start checking if popup is still open
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current);
    }

    checkIntervalRef.current = setInterval(() => {
      if (popupRef.current && popupRef.current.closed) {
        setIsPopupOpen(false);
        popupRef.current = null;
        if (checkIntervalRef.current) {
          clearInterval(checkIntervalRef.current);
          checkIntervalRef.current = null;
        }
      }
    }, 1000);
  }, []);

  /**
   * Closes the popup window if it's open.
   */
  const closePopup = useCallback(() => {
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.close();
    }
    popupRef.current = null;
    setIsPopupOpen(false);
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current);
      checkIntervalRef.current = null;
    }
  }, []);

  // Setup beforeunload listener to close popup when main window closes
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Send message to popup to close
      if (supportsBroadcastChannel()) {
        try {
          const channel = new BroadcastChannel('dibs-sync');
          channel.postMessage({ type: 'MAIN_CLOSING' });
          channel.close();
        } catch (error) {
          console.error('Failed to send MAIN_CLOSING message:', error);
        }
      }

      // Also directly close the popup
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
      }
    };
  }, []);

  return {
    openPopup,
    closePopup,
    isPopupOpen,
  };
}
