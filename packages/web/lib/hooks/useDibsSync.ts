'use client';

import { useEffect, useRef, useCallback } from 'react';
import { supportsBroadcastChannel } from '@/lib/utils/device';

/**
 * Message types for cross-window dib synchronization
 */
export type SyncMessageType =
  | 'PURCHASE_UPDATE'
  | 'DATA_REFRESH'
  | 'MAIN_CLOSING'
  | 'POPUP_READY';

export interface SyncMessage {
  type: SyncMessageType;
  dibId?: string;
}

/**
 * Hook to synchronize dib list data across multiple windows using BroadcastChannel.
 * Broadcasts changes when mutations occur and listens for changes from other windows.
 *
 * @param mode - Whether this is the main window or popup window
 * @param utils - tRPC utils object for query invalidation
 * @returns Object with broadcastChange function
 */
export function useDibsSync(
  mode: 'main' | 'popup',
  utils: {
    dib: {
      getMyDibs: { invalidate: () => void };
      getActiveDibsCount: { invalidate: () => void };
    };
  }
) {
  const channelRef = useRef<BroadcastChannel | null>(null);

  /**
   * Broadcasts a change message to other windows
   */
  const broadcastChange = useCallback(
    (type: SyncMessageType, dibId?: string) => {
      if (!supportsBroadcastChannel()) return;

      try {
        if (channelRef.current) {
          const message: SyncMessage = { type, dibId };
          channelRef.current.postMessage(message);
        }
      } catch (error) {
        console.error('Failed to broadcast change:', error);
      }
    },
    []
  );

  // Setup BroadcastChannel
  useEffect(() => {
    if (!supportsBroadcastChannel()) return;

    try {
      const channel = new BroadcastChannel('dibs-sync');
      channelRef.current = channel;

      // Listen for messages from other windows
      const handleMessage = (event: MessageEvent<SyncMessage>) => {
        const { type } = event.data;

        switch (type) {
          case 'PURCHASE_UPDATE':
          case 'DATA_REFRESH':
            // Invalidate queries to refetch data
            utils.dib.getMyDibs.invalidate();
            utils.dib.getActiveDibsCount.invalidate();
            break;

          case 'MAIN_CLOSING':
            // Popup should close when main window closes
            if (mode === 'popup') {
              window.close();
            }
            break;

          case 'POPUP_READY':
            // Main window could respond if needed
            // Currently no action required
            break;

          default:
            break;
        }
      };

      channel.addEventListener('message', handleMessage);

      // Send POPUP_READY message if this is popup mode
      if (mode === 'popup') {
        channel.postMessage({ type: 'POPUP_READY' } as SyncMessage);
      }

      return () => {
        channel.removeEventListener('message', handleMessage);
        channel.close();
        channelRef.current = null;
      };
    } catch (error) {
      console.error('Failed to setup BroadcastChannel:', error);
    }
  }, [mode, utils]);

  return {
    broadcastChange,
  };
}
