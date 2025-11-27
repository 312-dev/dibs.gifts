'use client';

import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';

type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export function usePushNotifications() {
  const [permission, setPermission] = useState<PermissionState>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);

  const { data: vapidKey } = trpc.push.getVapidPublicKey.useQuery();
  const subscribeMutation = trpc.push.subscribe.useMutation();
  const unsubscribeMutation = trpc.push.unsubscribe.useMutation();
  const testPushMutation = trpc.push.testPush.useMutation();

  // Check initial state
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

      setPermission(Notification.permission as PermissionState);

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

  return {
    permission,
    isSubscribed,
    isLoading,
    isSupported: permission !== 'unsupported',
    canSubscribe: permission === 'default' || permission === 'granted',
    isDenied: permission === 'denied',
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
