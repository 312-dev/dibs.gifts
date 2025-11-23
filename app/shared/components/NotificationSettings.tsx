'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Switch, Button } from '@/shared/ui';
import { Bell, Mail, RotateCcw, Users, Gift, MessageSquare, Calendar, Shield, AlertCircle } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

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
    label: 'Dibs Claimed',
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

// Group notification types by category
const CATEGORIES = ['Groups', 'Wishlists', 'Events'];

export function NotificationSettings() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.user.getNotificationPreferences.useQuery();
  const { data: emailConsent, isLoading: isLoadingConsent } = trpc.user.getEmailConsent.useQuery();
  const toggleMutation = trpc.user.toggleEmailNotification.useMutation({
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

  const [pendingToggles, setPendingToggles] = useState<Record<string, boolean>>({});

  if (isLoading || isLoadingConsent) {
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

  const isEmailEnabled = (type: string) => {
    if (pendingToggles[type] !== undefined) {
      return pendingToggles[type];
    }
    return currentPrefs.email.includes(type);
  };

  const handleToggle = async (type: string, enabled: boolean) => {
    setPendingToggles((prev) => ({ ...prev, [type]: enabled }));
    try {
      await toggleMutation.mutateAsync({ type: type as never, enabled });
    } finally {
      setPendingToggles((prev) => {
        const { [type]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const enabledCount = currentPrefs.email.length;
  const totalCount = availableTypes.length;

  return (
    <div className="space-y-6">
      {/* Email Consent Toggle */}
      <div className="rounded-lg border border-base-300 bg-base-100 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Email Notifications</h3>
              <p className="text-sm text-base-content/60">
                Receive email notifications about activity
              </p>
            </div>
          </div>
          <Switch
            checked={hasEmailConsent}
            onCheckedChange={(checked) => updateConsentMutation.mutate({ consent: checked })}
            disabled={updateConsentMutation.isPending}
            className={hasEmailConsent ? 'toggle-primary' : ''}
          />
        </div>
        {!hasEmailConsent && (
          <div className="mt-3 rounded-lg bg-warning/10 p-3 text-sm text-warning-content">
            <p>Email notifications are disabled. Enable them to receive emails about group activity, gift claims, and updates.</p>
          </div>
        )}
      </div>

      {/* Header - only show when consent is enabled */}
      {hasEmailConsent && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Bell className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Notification Types</h3>
              <p className="text-sm text-base-content/60">
                {enabledCount} of {totalCount} notification types enabled
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => disableAllMutation.mutate()}
              disabled={disableAllMutation.isPending || enabledCount === 0}
            >
              Disable All
            </Button>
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
      )}

      {/* Categories - only show when consent is enabled */}
      {hasEmailConsent && CATEGORIES.map((category) => {
        const typesInCategory = availableTypes.filter(
          (type) => NOTIFICATION_TYPE_INFO[type]?.category === category
        );

        if (typesInCategory.length === 0) return null;

        // Check if category has any non-default settings
        const categoryDefaults = typesInCategory.filter((type) =>
          data?.defaults.email.includes(type)
        );
        const categoryEnabled = typesInCategory.filter((type) =>
          isEmailEnabled(type)
        );
        const isCategoryAtDefault =
          categoryDefaults.length === categoryEnabled.length &&
          categoryDefaults.every((type) => categoryEnabled.includes(type));

        return (
          <div key={category} className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-base-content/70">{category}</h4>
              {!isCategoryAtDefault && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => resetCategoryMutation.mutate({ category })}
                  disabled={resetCategoryMutation.isPending}
                  className="text-xs h-7 px-2"
                >
                  <RotateCcw className="mr-1 h-3 w-3" />
                  Reset to default
                </Button>
              )}
            </div>
            <div className="space-y-2">
              {typesInCategory.map((type) => {
                const info = NOTIFICATION_TYPE_INFO[type];
                if (!info) return null;

                const enabled = isEmailEnabled(type);
                const isPending = pendingToggles[type] !== undefined;

                return (
                  <div
                    key={type}
                    className="flex items-center justify-between rounded-lg border border-base-300 bg-base-100 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-base-200 p-2 text-base-content/70">
                        {info.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{info.label}</span>
                        </div>
                        <p className="text-sm text-base-content/60">{info.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 text-sm text-base-content/60">
                        <Mail className="h-4 w-4" />
                        <span>Email</span>
                      </div>
                      <Switch
                        checked={enabled}
                        onCheckedChange={(checked) => handleToggle(type, checked)}
                        disabled={isPending}
                        className={enabled ? 'toggle-primary' : ''}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Info note */}
      <div className="rounded-lg bg-base-200 p-4 text-sm text-base-content/70">
        <p>
          <strong>Note:</strong> In-app notifications are always enabled and cannot be turned off.
          Email notifications are optional and require your consent (GDPR).
        </p>
      </div>
    </div>
  );
}
