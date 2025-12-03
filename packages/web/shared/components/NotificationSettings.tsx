'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Checkbox, Button } from '@/shared/ui';
import { Bell, Mail, RotateCcw, Users, Gift, MessageSquare, Calendar, Shield, AlertCircle, UserPlus, UserMinus, ShoppingCart, Clock, RefreshCw, TrendingDown, Smartphone } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';
import { usePushNotifications } from '@/shared/hooks/usePushNotifications';

// Notification type display info
const NOTIFICATION_TYPE_INFO: Record<
  string,
  { label: string; description: string; icon: React.ReactNode; category: string }
> = {
  GROUP_INVITE: {
    label: 'Group Invitations',
    description: 'When someone invites you to join a group',
    icon: <Users className="h-4 w-4" />,
    category: 'Groups',
  },
  NEW_MEMBER_JOINED: {
    label: 'New Members',
    description: 'When someone joins a group you admin',
    icon: <Users className="h-4 w-4" />,
    category: 'Groups',
  },
  GROUP_DISBANDED: {
    label: 'Group Disbanded',
    description: 'When a group you belong to is deleted',
    icon: <AlertCircle className="h-4 w-4" />,
    category: 'Groups',
  },
  SUPER_ADMIN_ASSIGNED: {
    label: 'Admin Role Changes',
    description: 'When you are promoted to admin',
    icon: <Shield className="h-4 w-4" />,
    category: 'Groups',
  },
  OFFLIST_IDEA_ADDED: {
    label: 'Gift Suggestions',
    description: 'When someone suggests a gift for your wishlist',
    icon: <Gift className="h-4 w-4" />,
    category: 'Wishlists',
  },
  ITEM_CLAIMED: {
    label: 'Items Dibbed',
    description: 'When someone dibs on an item',
    icon: <Gift className="h-4 w-4" />,
    category: 'Wishlists',
  },
  ITEM_COMMENT: {
    label: 'Item Comments',
    description: 'When someone comments on an item',
    icon: <MessageSquare className="h-4 w-4" />,
    category: 'Wishlists',
  },
  GROUP_DIB_FILLED: {
    label: 'Group Dibs Filled',
    description: 'When a group gift reaches its goal',
    icon: <Gift className="h-4 w-4" />,
    category: 'Wishlists',
  },
  EVENT_STARTING: {
    label: 'Event Reminders',
    description: 'Reminders about upcoming events',
    icon: <Calendar className="h-4 w-4" />,
    category: 'Events',
  },
};

// Group Dibs email notification types
const GROUP_DIB_EMAIL_TYPES = [
  {
    key: 'groupDibJoined',
    label: 'Participant Joined',
    description: 'When someone joins a group dib you organize',
    icon: UserPlus,
  },
  {
    key: 'groupDibLeft',
    label: 'Participant Left',
    description: 'When someone leaves a group dib you organize',
    icon: UserMinus,
  },
  {
    key: 'groupDibPurchased',
    label: 'Gift Purchased',
    description: 'When a group dib you participate in is marked as purchased',
    icon: ShoppingCart,
  },
  {
    key: 'groupDibDeadline',
    label: 'Deadline Reminders',
    description: 'Reminders before group dib contribution deadlines',
    icon: Clock,
  },
  {
    key: 'contributionChanged',
    label: 'Contribution Changed',
    description: 'When a participant changes their contribution amount',
    icon: RefreshCw,
  },
  {
    key: 'priceChanged',
    label: 'Price Impact',
    description: 'When item price changes affect your contribution',
    icon: TrendingDown,
  },
] as const;

type GroupDibEmailKey = typeof GROUP_DIB_EMAIL_TYPES[number]['key'];

// Group notification types by category
const CATEGORIES = ['Groups', 'Wishlists', 'Events', 'Group Dibs'];

// Channel types for notification delivery
type NotificationChannel = 'email' | 'push' | 'app';

export function NotificationSettings() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.user.getNotificationPreferences.useQuery();
  const { data: emailConsent, isLoading: isLoadingConsent } = trpc.user.getEmailConsent.useQuery();
  const { data: pushSubscriptions, isLoading: isLoadingPush } = trpc.push.listSubscriptions.useQuery();

  // Push notifications hook
  const {
    isSupported: isPushSupported,
    isSubscribed: isPushSubscribed,
    isLoading: isPushHookLoading,
    isDenied: isPushDenied,
    canAttemptEnable: canAttemptPushEnable,
    subscribe: subscribePush,
    unsubscribe: unsubscribePush,
    testPush,
    isSubscribing,
    isUnsubscribing,
    isTesting,
  } = usePushNotifications();

  const toggleEmailMutation = trpc.user.toggleEmailNotification.useMutation({
    onSuccess: () => {
      utils.user.getNotificationPreferences.invalidate();
    },
  });
  const togglePushMutation = trpc.user.togglePushNotification.useMutation({
    onSuccess: () => {
      utils.user.getNotificationPreferences.invalidate();
    },
  });
  const resetMutation = trpc.user.resetNotificationPreferences.useMutation({
    onSuccess: () => {
      utils.user.getNotificationPreferences.invalidate();
      notifications.success('Notification preferences reset to defaults');
    },
  });
  const resetCategoryMutation = trpc.user.resetCategoryNotificationPreferences.useMutation({
    onSuccess: (_, variables) => {
      utils.user.getNotificationPreferences.invalidate();
      notifications.success(`${variables.category} notifications reset to defaults`);
    },
  });
  const disableAllMutation = trpc.user.disableAllEmailNotifications.useMutation({
    onSuccess: () => {
      utils.user.getNotificationPreferences.invalidate();
      notifications.success('All email notifications disabled');
    },
  });
  const updateConsentMutation = trpc.user.updateEmailConsent.useMutation({
    onSuccess: (_, variables) => {
      utils.user.getEmailConsent.invalidate();
      if (variables.consent) {
        notifications.success('Email notifications enabled');
      } else {
        notifications.success('Email notifications disabled');
      }
    },
  });

  // Group Dibs email preferences
  const { data: groupDibPrefs, isLoading: isLoadingGroupDibs } = trpc.user.getGroupDibPreferences.useQuery();
  const updateGroupDibPrefs = trpc.user.updateGroupDibPreferences.useMutation({
    onSuccess: () => {
      utils.user.getGroupDibPreferences.invalidate();
    },
  });

  const [pendingToggles, setPendingToggles] = useState<Record<string, boolean>>({});
  const [groupDibEmailPrefs, setGroupDibEmailPrefs] = useState<Record<GroupDibEmailKey, boolean>>({
    groupDibJoined: true,
    groupDibLeft: true,
    groupDibPurchased: true,
    groupDibDeadline: true,
    contributionChanged: true,
    priceChanged: true,
  });

  // Load group dib preferences
  useEffect(() => {
    if (groupDibPrefs) {
      setGroupDibEmailPrefs({
        groupDibJoined: groupDibPrefs.emailPreferences?.groupDibJoined ?? true,
        groupDibLeft: groupDibPrefs.emailPreferences?.groupDibLeft ?? true,
        groupDibPurchased: groupDibPrefs.emailPreferences?.groupDibPurchased ?? true,
        groupDibDeadline: groupDibPrefs.emailPreferences?.groupDibDeadline ?? true,
        contributionChanged: groupDibPrefs.emailPreferences?.contributionChanged ?? true,
        priceChanged: groupDibPrefs.emailPreferences?.priceChanged ?? true,
      });
    }
  }, [groupDibPrefs]);

  // Handle group dib email toggle
  const handleGroupDibToggle = useCallback(async (key: GroupDibEmailKey, checked: boolean) => {
    setPendingToggles((prev) => ({ ...prev, [key]: checked }));
    const newEmailPrefs = { ...groupDibEmailPrefs, [key]: checked };
    setGroupDibEmailPrefs(newEmailPrefs);

    try {
      await updateGroupDibPrefs.mutateAsync({
        paymentMethods: {
          venmo: groupDibPrefs?.paymentMethods?.venmo || undefined,
          paypal: groupDibPrefs?.paymentMethods?.paypal || undefined,
          zelle: groupDibPrefs?.paymentMethods?.zelle || undefined,
          cashapp: groupDibPrefs?.paymentMethods?.cashapp || undefined,
        },
        emailPreferences: newEmailPrefs,
      });
    } finally {
      setPendingToggles((prev) => {
        const { [key]: _, ...rest } = prev;
        return rest;
      });
    }
  }, [groupDibEmailPrefs, groupDibPrefs, updateGroupDibPrefs]);

  // Get effective group dib email pref value (optimistic)
  const getGroupDibPrefValue = (key: GroupDibEmailKey) => {
    if (pendingToggles[key] !== undefined) {
      return pendingToggles[key];
    }
    return groupDibEmailPrefs[key];
  };

  if (isLoading || isLoadingConsent || isLoadingGroupDibs || isLoadingPush) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-24 w-full" />
        <div className="skeleton h-24 w-full" />
      </div>
    );
  }

  const currentPrefs = data?.preferences ?? { email: [], push: [] };
  const availableTypes = data?.availableTypes ?? [];
  const hasEmailConsent = emailConsent?.hasConsent ?? false;
  const hasPushEnabled = isPushSubscribed;

  const isEmailEnabled = (type: string) => {
    if (pendingToggles[`email:${type}`] !== undefined) {
      return pendingToggles[`email:${type}`];
    }
    return currentPrefs.email.includes(type);
  };

  const isPushEnabled = (type: string) => {
    if (pendingToggles[`push:${type}`] !== undefined) {
      return pendingToggles[`push:${type}`];
    }
    return currentPrefs.push?.includes(type) ?? false;
  };

  const handleEmailToggle = async (type: string, enabled: boolean) => {
    setPendingToggles((prev) => ({ ...prev, [`email:${type}`]: enabled }));
    try {
      await toggleEmailMutation.mutateAsync({ type: type as never, enabled });
    } finally {
      setPendingToggles((prev) => {
        const { [`email:${type}`]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const handlePushToggle = async (type: string, enabled: boolean) => {
    setPendingToggles((prev) => ({ ...prev, [`push:${type}`]: enabled }));
    try {
      await togglePushMutation.mutateAsync({ type: type as never, enabled });
    } finally {
      setPendingToggles((prev) => {
        const { [`push:${type}`]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const enabledCount = currentPrefs.email.length;
  const totalCount = availableTypes.length;

  // Render a notification row with checkboxes for each channel
  const renderNotificationRow = (
    key: string,
    label: string,
    description: string,
    icon: React.ReactNode,
    emailEnabled: boolean,
    pushEnabled: boolean,
    onEmailToggle: (checked: boolean) => void,
    onPushToggle: (checked: boolean) => void,
    isEmailPending: boolean,
    isPushPending: boolean
  ) => (
    <tr key={key} className="hover">
      <td className="py-3">
        <div className="flex items-center gap-3">
          <div className="shrink-0 rounded-lg bg-base-200 p-2 text-base-content/70">
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium">{label}</p>
            <p className="text-xs text-base-content/60 hidden sm:block">{description}</p>
          </div>
        </div>
      </td>
      <td className="text-center py-3">
        <Checkbox
          checked={emailEnabled}
          onCheckedChange={onEmailToggle}
          disabled={isEmailPending || !hasEmailConsent}
          size="sm"
          className={!hasEmailConsent ? 'opacity-50' : ''}
        />
      </td>
      <td className="text-center py-3">
        <Checkbox
          checked={pushEnabled}
          onCheckedChange={onPushToggle}
          disabled={isPushPending || !hasPushEnabled}
          size="sm"
          className={!hasPushEnabled ? 'opacity-50' : ''}
        />
      </td>
      <td className="text-center py-3">
        <Checkbox
          checked={true}
          disabled
          size="sm"
        />
      </td>
    </tr>
  );

  // Push notification handlers
  const handleSubscribePush = async () => {
    try {
      const success = await subscribePush();
      if (success) {
        notifications.success('Push notifications enabled!');
        utils.push.listSubscriptions.invalidate();
      }
    } catch (error) {
      notifications.error('Failed to enable push notifications');
    }
  };

  const handleUnsubscribePush = async () => {
    try {
      await unsubscribePush();
      notifications.success('Push notifications disabled');
      utils.push.listSubscriptions.invalidate();
    } catch (error) {
      notifications.error('Failed to disable push notifications');
    }
  };

  const handleTestPush = async () => {
    try {
      const result = await testPush();
      if (result.sent > 0) {
        notifications.success('Test notification sent!');
      } else {
        notifications.warning('No active subscriptions to send to');
      }
    } catch (error) {
      notifications.error('Failed to send test notification');
    }
  };

  return (
    <div className="space-y-6">
      {/* GDPR Consent Section */}
      <div className="rounded-lg border border-base-300 bg-base-100 overflow-hidden">
        <div className="bg-base-200 px-4 py-2.5 border-b border-base-300">
          <p className="text-sm font-medium flex items-center gap-2">
            <Shield className="h-3.5 w-3.5 text-base-content/70" />
            Communication Preferences
          </p>
          <p className="text-xs text-base-content/60 mt-0.5">
            Control how we contact you. You can change these settings at any time.
          </p>
        </div>

        <div className="divide-y divide-base-300">
          {/* Email Consent */}
          <div className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="shrink-0 rounded-full bg-primary/10 p-2 mt-0.5">
                  <Mail className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium">Email Notifications</p>
                  <p className="text-xs text-base-content/60 mt-1">
                    Receive emails about group invitations, gift activity, and event reminders.
                    We'll only send emails for the notification types you select below.
                  </p>
                  <p className="text-xs text-base-content/50 mt-2">
                    Your email address is stored securely and never shared with third parties.
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <input
                  type="checkbox"
                  className="toggle toggle-primary"
                  checked={hasEmailConsent}
                  onChange={(e) => updateConsentMutation.mutate({ consent: e.target.checked })}
                  disabled={updateConsentMutation.isPending}
                />
              </div>
            </div>
          </div>

          {/* Push Notifications Consent */}
          <div className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="shrink-0 rounded-full bg-primary/10 p-2 mt-0.5">
                  <Smartphone className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium">Push Notifications</p>
                  <p className="text-xs text-base-content/60 mt-1">
                    Get instant notifications on this device when there's activity on your wishlists or groups.
                  </p>
                  {/* Only show blocked message if user has actually tried to enable and was denied */}
                  {isPushDenied && (
                    <p className="text-xs text-error mt-2">
                      Push notifications are blocked in your browser settings.
                      Please update your browser permissions to enable them.
                    </p>
                  )}
                  {!isPushSupported && (
                    <p className="text-xs text-base-content/50 mt-2">
                      Push notifications are not supported in this browser.
                    </p>
                  )}
                  {isPushSubscribed && (
                    <button
                      onClick={handleTestPush}
                      disabled={isTesting}
                      className="text-xs link link-primary mt-2 block"
                    >
                      {isTesting ? 'Sending...' : 'Send a test notification'}
                    </button>
                  )}
                </div>
              </div>
              <div className="shrink-0">
                {isPushHookLoading ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : canAttemptPushEnable ? (
                  // Show toggle if we can attempt to enable (includes Android Chrome PWA
                  // where permission may look 'denied' but user hasn't actually been prompted)
                  <input
                    type="checkbox"
                    className="toggle toggle-primary"
                    checked={isPushSubscribed}
                    onChange={(e) => e.target.checked ? handleSubscribePush() : handleUnsubscribePush()}
                    disabled={isSubscribing || isUnsubscribing}
                  />
                ) : (
                  // Truly disabled - either unsupported or confirmed denied
                  <input
                    type="checkbox"
                    className="toggle"
                    checked={false}
                    disabled
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Header with actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 rounded-full bg-primary/10 p-2">
            <Bell className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium">Notification Preferences</p>
            <p className="text-xs text-base-content/60">
              Choose how you want to be notified for each activity type
            </p>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          {hasEmailConsent && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => disableAllMutation.mutate()}
              disabled={disableAllMutation.isPending || enabledCount === 0}
            >
              Disable All Emails
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => resetMutation.mutate()}
            disabled={resetMutation.isPending}
          >
            <RotateCcw className="mr-1 h-4 w-4" />
            Reset
          </Button>
        </div>
      </div>

      {/* Notification Table */}
      <div className="overflow-x-auto rounded-lg border border-base-300">
        <table className="table table-sm">
          <thead className="bg-base-200">
            <tr>
              <th className="font-medium">Notification</th>
              <th className="text-center font-medium w-20">
                <div className="flex flex-col items-center gap-1">
                  <Mail className="h-4 w-4" />
                  <span className="text-xs">Email</span>
                </div>
              </th>
              <th className="text-center font-medium w-20">
                <div className="flex flex-col items-center gap-1">
                  <Smartphone className="h-4 w-4" />
                  <span className="text-xs">Push</span>
                </div>
              </th>
              <th className="text-center font-medium w-20">
                <div className="flex flex-col items-center gap-1">
                  <Bell className="h-4 w-4" />
                  <span className="text-xs">App</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((category) => {
              // Special handling for Group Dibs category
              if (category === 'Group Dibs') {
                return (
                  <React.Fragment key={category}>
                    <tr className="bg-base-200/50">
                      <td colSpan={4} className="py-2">
                        <h4 className="text-sm font-medium text-base-content/70">{category}</h4>
                      </td>
                    </tr>
                    {GROUP_DIB_EMAIL_TYPES.map((emailType) => {
                      const Icon = emailType.icon;
                      const emailEnabled = getGroupDibPrefValue(emailType.key);
                      const isEmailPending = pendingToggles[emailType.key] !== undefined;
                      // Group Dibs don't have push notifications for now
                      return renderNotificationRow(
                        emailType.key,
                        emailType.label,
                        emailType.description,
                        <Icon className="h-4 w-4" />,
                        emailEnabled,
                        false, // No push for group dibs yet
                        (checked) => handleGroupDibToggle(emailType.key, checked),
                        () => {}, // No-op for push
                        isEmailPending,
                        false
                      );
                    })}
                  </React.Fragment>
                );
              }

              const typesInCategory = availableTypes.filter(
                (type) => NOTIFICATION_TYPE_INFO[type]?.category === category
              );

              if (typesInCategory.length === 0) return null;

              return (
                <React.Fragment key={category}>
                  <tr className="bg-base-200/50">
                    <td colSpan={4} className="py-2">
                      <h4 className="text-sm font-medium text-base-content/70">{category}</h4>
                    </td>
                  </tr>
                  {typesInCategory.map((type) => {
                    const info = NOTIFICATION_TYPE_INFO[type];
                    if (!info) return null;

                    const emailEnabled = isEmailEnabled(type);
                    const pushEnabled = isPushEnabled(type);
                    const isEmailPending = pendingToggles[`email:${type}`] !== undefined;
                    const isPushPending = pendingToggles[`push:${type}`] !== undefined;

                    return renderNotificationRow(
                      type,
                      info.label,
                      info.description,
                      info.icon,
                      emailEnabled,
                      pushEnabled,
                      (checked) => handleEmailToggle(type, checked),
                      (checked) => handlePushToggle(type, checked),
                      isEmailPending,
                      isPushPending
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Info note */}
      <div className="rounded-lg bg-base-200 p-4 text-sm text-base-content/70 space-y-3">
        <p>
          <strong>In-app notifications</strong> are always enabled and appear in your notification center.
          These don't require any personal data sharing.
        </p>
        <div className="divider my-2"></div>
        <div className="space-y-1">
          <p className="font-medium text-base-content/80">Your Privacy Rights</p>
          <ul className="text-xs space-y-1 list-disc list-inside text-base-content/60">
            <li>You can withdraw consent for email or push notifications at any time using the toggles above</li>
            <li>Disabling notifications won't affect your account or access to features</li>
            <li>You can request a copy of your data or deletion from your account settings</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
