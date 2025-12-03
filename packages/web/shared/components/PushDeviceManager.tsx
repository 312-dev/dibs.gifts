'use client';

import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { usePushNotifications } from '@/shared/hooks/usePushNotifications';

export function PushDeviceManager() {
  const { currentEndpoint } = usePushNotifications();
  const utils = trpc.useUtils();

  const { data: subscriptions, isLoading } = trpc.push.listSubscriptions.useQuery();
  const removeMutation = trpc.push.removeSubscription.useMutation({
    onSuccess: () => {
      utils.push.listSubscriptions.invalidate();
      notifications.success('Device removed');
    },
    onError: () => {
      notifications.error('Failed to remove device');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <span className="loading loading-spinner loading-sm"></span>
        <span className="text-base-content/70">Loading devices...</span>
      </div>
    );
  }

  if (!subscriptions || subscriptions.length === 0) {
    return (
      <p className="text-base-content/60 text-sm">
        No devices are subscribed to push notifications.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-base-content/70 mb-3">
        {subscriptions.length} device{subscriptions.length !== 1 ? 's' : ''} receiving push notifications:
      </p>
      <ul className="space-y-2">
        {subscriptions.map((sub) => {
          const isCurrentDevice = currentEndpoint && sub.userAgent &&
            currentEndpoint.includes(sub.userAgent.slice(0, 20));

          return (
            <li
              key={sub.id}
              className="flex items-center justify-between p-3 bg-base-200 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className="text-base-content/60">
                  <DeviceIcon userAgent={sub.userAgent} />
                </div>
                <div>
                  <p className="font-medium text-sm">
                    {sub.deviceName}
                    {isCurrentDevice && (
                      <span className="badge badge-primary badge-xs ml-2">This device</span>
                    )}
                  </p>
                  <p className="text-xs text-base-content/60">
                    Last used: {formatDate(sub.lastUsedAt)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => removeMutation.mutate({ id: sub.id })}
                disabled={removeMutation.isPending}
                className="btn btn-ghost btn-sm text-error"
                title="Remove device"
              >
                {removeMutation.isPending ? (
                  <span className="loading loading-spinner loading-xs"></span>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DeviceIcon({ userAgent }: { userAgent?: string | null }) {
  if (!userAgent) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2h-2.22l.123.489.804.804A1 1 0 0113 18H7a1 1 0 01-.707-1.707l.804-.804L7.22 15H5a2 2 0 01-2-2V5zm5.771 7H5V5h10v7H8.771z" clipRule="evenodd" />
      </svg>
    );
  }

  // Mobile device
  if (userAgent.includes('iPhone') || userAgent.includes('iPad') || userAgent.includes('Android')) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M7 2a2 2 0 00-2 2v12a2 2 0 002 2h6a2 2 0 002-2V4a2 2 0 00-2-2H7zm3 14a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
      </svg>
    );
  }

  // Desktop
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2h-2.22l.123.489.804.804A1 1 0 0113 18H7a1 1 0 01-.707-1.707l.804-.804L7.22 15H5a2 2 0 01-2-2V5zm5.771 7H5V5h10v7H8.771z" clipRule="evenodd" />
    </svg>
  );
}

function formatDate(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;

  return d.toLocaleDateString();
}
