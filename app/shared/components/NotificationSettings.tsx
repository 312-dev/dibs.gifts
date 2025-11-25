'use client';

import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Switch, Button } from '@/shared/ui';
import { Bell, Mail, RotateCcw, Users, Gift, MessageSquare, Calendar, Shield, AlertCircle, UserPlus, UserMinus, ShoppingCart, Clock, RefreshCw, TrendingDown } from 'lucide-react';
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

  if (isLoading || isLoadingConsent || isLoadingGroupDibs) {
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
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 rounded-full bg-primary/10 p-2">
              <Mail className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium">Email Notifications</p>
              <p className="text-xs text-base-content/60">
                Receive email notifications about activity
              </p>
            </div>
          </div>
          <Switch
            checked={hasEmailConsent}
            onCheckedChange={(checked) => updateConsentMutation.mutate({ consent: checked })}
            disabled={updateConsentMutation.isPending}
            className={`shrink-0 ${hasEmailConsent ? 'toggle-primary' : ''}`}
          />
        </div>
        {!hasEmailConsent && (
          <div className="mt-3 alert alert-warning alert-soft text-sm">
            <p>Email notifications are disabled. Enable them to receive emails about group activity, gift claims, and updates.</p>
          </div>
        )}
      </div>

      {/* Header - only show when consent is enabled */}
      {hasEmailConsent && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 rounded-full bg-primary/10 p-2">
              <Bell className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium">Notification Types</p>
              <p className="text-xs text-base-content/60">
                {enabledCount} of {totalCount} notification types enabled
              </p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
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
        // Special handling for Group Dibs category
        if (category === 'Group Dibs') {
          return (
            <div key={category} className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-base-content/70">{category}</h4>
              </div>
              <div className="space-y-2">
                {GROUP_DIB_EMAIL_TYPES.map((emailType) => {
                  const Icon = emailType.icon;
                  const enabled = getGroupDibPrefValue(emailType.key);
                  const isPending = pendingToggles[emailType.key] !== undefined;

                  return (
                    <div
                      key={emailType.key}
                      className="flex items-center justify-between gap-3 rounded-lg border border-base-300 bg-base-100 p-3 sm:p-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="shrink-0 rounded-lg bg-base-200 p-2 text-base-content/70">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{emailType.label}</p>
                          <p className="text-xs text-base-content/60 line-clamp-2">{emailType.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="hidden sm:flex items-center gap-1.5 text-xs text-base-content/60">
                          <Mail className="h-3.5 w-3.5" />
                          <span>Email</span>
                        </div>
                        <Switch
                          checked={enabled}
                          onCheckedChange={(checked) => handleGroupDibToggle(emailType.key, checked)}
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
        }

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
                    className="flex items-center justify-between gap-3 rounded-lg border border-base-300 bg-base-100 p-3 sm:p-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0 rounded-lg bg-base-200 p-2 text-base-content/70">
                        {info.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{info.label}</p>
                        <p className="text-xs text-base-content/60 line-clamp-2">{info.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="hidden sm:flex items-center gap-1.5 text-xs text-base-content/60">
                        <Mail className="h-3.5 w-3.5" />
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
