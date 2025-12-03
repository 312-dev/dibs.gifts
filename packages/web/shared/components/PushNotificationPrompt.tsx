'use client';

import { usePushNotifications } from '@/shared/hooks/usePushNotifications';
import { notifications } from '@/shared/lib/toast';

interface PushNotificationPromptProps {
  onSubscribed?: () => void;
  className?: string;
}

export function PushNotificationPrompt({ onSubscribed, className = '' }: PushNotificationPromptProps) {
  const {
    isSupported,
    isSubscribed,
    isLoading,
    isDenied,
    canAttemptEnable,
    subscribe,
    unsubscribe,
    testPush,
    isSubscribing,
    isUnsubscribing,
    isTesting,
  } = usePushNotifications();

  if (isLoading) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <span className="loading loading-spinner loading-sm"></span>
        <span className="text-base-content/70">Checking notification status...</span>
      </div>
    );
  }

  if (!isSupported) {
    return (
      <div className={`alert alert-warning ${className}`}>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <span>Push notifications are not supported in this browser.</span>
      </div>
    );
  }

  // Only show blocked message if user has actually attempted to enable and was denied
  // This prevents showing "blocked" on Android Chrome PWA where permission may look
  // 'denied' but user hasn't actually been prompted yet
  if (isDenied && !canAttemptEnable) {
    return (
      <div className={`alert alert-error ${className}`}>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
        <div>
          <p className="font-medium">Push notifications are blocked</p>
          <p className="text-sm opacity-80">Enable them in your browser settings to receive notifications.</p>
        </div>
      </div>
    );
  }

  const handleSubscribe = async () => {
    try {
      const success = await subscribe();
      if (success) {
        notifications.success('Push notifications enabled!');
        onSubscribed?.();
      }
    } catch (error) {
      notifications.error('Failed to enable push notifications');
      console.error(error);
    }
  };

  const handleUnsubscribe = async () => {
    try {
      await unsubscribe();
      notifications.success('Push notifications disabled');
    } catch (error) {
      notifications.error('Failed to disable push notifications');
      console.error(error);
    }
  };

  const handleTest = async () => {
    try {
      const result = await testPush();
      if (result.sent > 0) {
        notifications.success('Test notification sent!');
      } else {
        notifications.warning('No active subscriptions to send to');
      }
    } catch (error) {
      notifications.error('Failed to send test notification');
      console.error(error);
    }
  };

  if (isSubscribed) {
    return (
      <div className={`flex flex-col gap-3 ${className}`}>
        <div className="flex items-center gap-2 text-success">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span className="font-medium">Push notifications are enabled</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleTest}
            disabled={isTesting}
            className="btn btn-sm btn-outline"
          >
            {isTesting ? <span className="loading loading-spinner loading-xs"></span> : 'Send Test'}
          </button>
          <button
            onClick={handleUnsubscribe}
            disabled={isUnsubscribing}
            className="btn btn-sm btn-ghost text-error"
          >
            {isUnsubscribing ? <span className="loading loading-spinner loading-xs"></span> : 'Disable'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <p className="text-base-content/70">
        Get notified when someone dibs your items, comments, or invites you to a group.
      </p>
      <button
        onClick={handleSubscribe}
        disabled={isSubscribing}
        className="btn btn-primary btn-sm w-fit"
      >
        {isSubscribing ? (
          <>
            <span className="loading loading-spinner loading-xs"></span>
            Enabling...
          </>
        ) : (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
            </svg>
            Enable Push Notifications
          </>
        )}
      </button>
    </div>
  );
}
