'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { trpc } from '@/lib/trpc/client';

type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export function usePushNotifications() {
  const [permission, setPermission] = useState<PermissionState>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);
  // Track if user has actually attempted to enable notifications
  // This helps distinguish between "denied on page load" (may be a false positive on Android)
  // vs "denied after user tried to enable" (actually blocked)
  const [hasAttemptedEnable, setHasAttemptedEnable] = useState(false);
  const permissionStatusRef = useRef<PermissionStatus | null>(null);

  const { data: vapidKey } = trpc.push.getVapidPublicKey.useQuery();
  const subscribeMutation = trpc.push.subscribe.useMutation();
  const unsubscribeMutation = trpc.push.unsubscribe.useMutation();
  const testPushMutation = trpc.push.testPush.useMutation();

  // Check initial state using both Notification API and Permissions API
  useEffect(() => {
    const checkState = async () => {
      if (typeof window === 'undefined') {
        setIsLoading(false);
        return;
      }

      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setPermission('unsupported');
        setIsLoading(false);
        return;
      }

      // Use Permissions API for more reliable permission state on Android Chrome PWA
      // The Notification.permission can incorrectly show 'denied' on Android when
      // the user hasn't actually been prompted yet
      let effectivePermission: PermissionState = Notification.permission as PermissionState;

      try {
        if ('permissions' in navigator) {
          const status = await navigator.permissions.query({ name: 'notifications' });
          permissionStatusRef.current = status;

          // Map Permissions API state to our state
          // 'prompt' means user can be asked (equivalent to 'default')
          // 'granted' and 'denied' map directly
          if (status.state === 'prompt') {
            effectivePermission = 'default';
          } else {
            effectivePermission = status.state as PermissionState;
          }

          // Listen for permission changes
          status.onchange = () => {
            if (status.state === 'prompt') {
              setPermission('default');
            } else {
              setPermission(status.state as PermissionState);
            }
          };
        }
      } catch {
        // Permissions API not supported or failed, fall back to Notification.permission
        // This is fine - we'll just use the less reliable method
      }

      setPermission(effectivePermission);

      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        setIsSubscribed(!!subscription);
        setCurrentEndpoint(subscription?.endpoint || null);
      } catch (error) {
        console.error('Error checking push subscription:', error);
      }

      setIsLoading(false);
    };

    checkState();

    // Cleanup permission listener on unmount
    return () => {
      if (permissionStatusRef.current) {
        permissionStatusRef.current.onchange = null;
      }
    };
  }, []);

  // Register service worker on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Service Worker registration failed:', error);
    });
  }, []);

  // Subscribe to push notifications
  const subscribe = useCallback(async () => {
    if (!vapidKey?.publicKey) {
      throw new Error('VAPID public key not available');
    }

    // Mark that user has attempted to enable - this is important for
    // distinguishing false "denied" states on Android Chrome PWA
    setHasAttemptedEnable(true);

    const permissionResult = await Notification.requestPermission();
    setPermission(permissionResult as PermissionState);

    if (permissionResult !== 'granted') {
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey.publicKey) as BufferSource,
      });

      const json = subscription.toJSON();

      await subscribeMutation.mutateAsync({
        endpoint: subscription.endpoint,
        p256dh: json.keys!.p256dh,
        auth: json.keys!.auth,
        userAgent: navigator.userAgent,
        deviceName: getDeviceName(),
      });

      setIsSubscribed(true);
      setCurrentEndpoint(subscription.endpoint);
      return true;
    } catch (error) {
      console.error('Error subscribing to push:', error);
      throw error;
    }
  }, [vapidKey, subscribeMutation]);

  // Unsubscribe from push notifications
  const unsubscribe = useCallback(async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await unsubscribeMutation.mutateAsync({
          endpoint: subscription.endpoint,
        });
        await subscription.unsubscribe();
      }

      setIsSubscribed(false);
      setCurrentEndpoint(null);
      return true;
    } catch (error) {
      console.error('Error unsubscribing from push:', error);
      throw error;
    }
  }, [unsubscribeMutation]);

  // Test push notification
  const testPush = useCallback(async () => {
    return testPushMutation.mutateAsync();
  }, [testPushMutation]);

  // On Android Chrome PWA, permission can show as 'denied' even when user hasn't
  // been prompted. We should allow attempting to enable unless:
  // 1. User has already tried and was denied, OR
  // 2. Permission is truly 'denied' and we've confirmed it via Permissions API
  const isConfirmedDenied = permission === 'denied' && hasAttemptedEnable;

  return {
    permission,
    isSubscribed,
    isLoading,
    isSupported: permission !== 'unsupported',
    canSubscribe: permission === 'default' || permission === 'granted',
    // Only consider truly denied if user has actually attempted to enable
    // This prevents showing "blocked" message on Android Chrome PWA when
    // the user hasn't actually been prompted yet
    isDenied: isConfirmedDenied,
    // Allow attempting to enable even if permission looks 'denied',
    // as long as user hasn't already tried (for Android Chrome PWA)
    canAttemptEnable: permission !== 'unsupported' && !isConfirmedDenied,
    hasAttemptedEnable,
    currentEndpoint,
    subscribe,
    unsubscribe,
    testPush,
    isSubscribing: subscribeMutation.isPending,
    isUnsubscribing: unsubscribeMutation.isPending,
    isTesting: testPushMutation.isPending,
  };
}

// Helper to convert VAPID key to Uint8Array
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Helper to generate friendly device name
function getDeviceName(): string {
  const ua = navigator.userAgent;

  // Browser detection
  let browser = 'Browser';
  if (ua.includes('Chrome') && !ua.includes('Edg')) {
    browser = 'Chrome';
  } else if (ua.includes('Firefox')) {
    browser = 'Firefox';
  } else if (ua.includes('Safari') && !ua.includes('Chrome')) {
    browser = 'Safari';
  } else if (ua.includes('Edg')) {
    browser = 'Edge';
  }

  // OS detection
  let os = '';
  if (ua.includes('Windows')) {
    os = 'Windows';
  } else if (ua.includes('Mac OS')) {
    os = 'Mac';
  } else if (ua.includes('iPhone') || ua.includes('iPad')) {
    os = 'iOS';
  } else if (ua.includes('Android')) {
    os = 'Android';
  } else if (ua.includes('Linux')) {
    os = 'Linux';
  }

  return os ? `${browser} on ${os}` : browser;
}
