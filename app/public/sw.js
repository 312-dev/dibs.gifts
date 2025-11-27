// Service Worker for dib.gifts PWA
// Handles push notifications and PWA installability

const CACHE_NAME = 'dib-gifts-v1';

// Install event - minimal caching for PWA requirements
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      // Take control of all clients
      clients.claim(),
      // Clean up old caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        );
      }),
    ])
  );
});

// Push notification received
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch (e) {
    data = { title: 'dib.gifts', message: event.data.text() };
  }

  const options = {
    body: data.message,
    icon: '/icons/icon-192.svg',
    badge: '/icons/badge-72.svg',
    tag: data.tag || `notification-${Date.now()}`,
    renotify: true,
    data: {
      url: data.actionUrl || '/',
      notificationId: data.notificationId,
    },
    requireInteraction: data.priority === 'HIGH',
    vibrate: [200, 100, 200],
    actions: data.actionUrl
      ? [
          {
            action: 'open',
            title: 'View',
          },
        ]
      : undefined,
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'dib.gifts', options)
  );
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/';
  const fullUrl = new URL(urlToOpen, self.location.origin).href;

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        // Check if app is already open at the exact URL
        for (const client of windowClients) {
          if (client.url === fullUrl && 'focus' in client) {
            return client.focus();
          }
        }
        // Check if any app window is open
        for (const client of windowClients) {
          if ('focus' in client && 'navigate' in client) {
            return client.focus().then(() => client.navigate(fullUrl));
          }
        }
        // Open new window
        return clients.openWindow(fullUrl);
      })
  );
});

// Handle notification close (optional analytics)
self.addEventListener('notificationclose', (event) => {
  // Could track notification dismissals here if needed
});

// Handle push subscription change
self.addEventListener('pushsubscriptionchange', (event) => {
  // Re-subscribe and update server
  event.waitUntil(
    self.registration.pushManager
      .subscribe({
        userVisibleOnly: true,
        applicationServerKey: self.applicationServerKey,
      })
      .then((subscription) => {
        // Post to server to update subscription
        return fetch('/api/push/resubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            oldEndpoint: event.oldSubscription?.endpoint,
            newSubscription: subscription.toJSON(),
          }),
        });
      })
      .catch((err) => {
        console.error('Failed to resubscribe:', err);
      })
  );
});
