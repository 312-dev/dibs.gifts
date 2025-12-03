/**
 * Notification Settings Screen - Email and push notification preferences
 */

import { Stack } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  View as RNView,
} from 'react-native';
import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Switch, PageLoading } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

// Match web's notification type categories exactly
const NOTIFICATION_TYPE_INFO: Record<
  string,
  { label: string; description: string; icon: string; category: string }
> = {
  GROUP_INVITE: {
    label: 'Group Invitations',
    description: 'When someone invites you to join a group',
    icon: 'users',
    category: 'Groups',
  },
  NEW_MEMBER_JOINED: {
    label: 'New Members',
    description: 'When someone joins a group you admin',
    icon: 'users',
    category: 'Groups',
  },
  GROUP_DISBANDED: {
    label: 'Group Disbanded',
    description: 'When a group you belong to is deleted',
    icon: 'exclamation-circle',
    category: 'Groups',
  },
  SUPER_ADMIN_ASSIGNED: {
    label: 'Admin Role Changes',
    description: 'When you are promoted to admin',
    icon: 'shield',
    category: 'Groups',
  },
  OFFLIST_IDEA_ADDED: {
    label: 'Gift Suggestions',
    description: 'When someone suggests a gift for your wishlist',
    icon: 'gift',
    category: 'Wishlists',
  },
  ITEM_CLAIMED: {
    label: 'Items Dibbed',
    description: 'When someone dibs on an item',
    icon: 'hand-rock-o',
    category: 'Wishlists',
  },
  ITEM_COMMENT: {
    label: 'Item Comments',
    description: 'When someone comments on an item',
    icon: 'comment',
    category: 'Wishlists',
  },
  GROUP_DIB_FILLED: {
    label: 'Group Dibs Filled',
    description: 'When a group gift reaches its goal',
    icon: 'gift',
    category: 'Wishlists',
  },
  EVENT_STARTING: {
    label: 'Event Reminders',
    description: 'Reminders about upcoming events',
    icon: 'calendar',
    category: 'Events',
  },
};

const CATEGORIES = ['Groups', 'Wishlists', 'Events'];

export default function NotificationSettingsScreen() {
  const colors = useThemeColors();
  const utils = trpc.useUtils();
  const [refreshing, setRefreshing] = useState(false);
  const [pendingToggles, setPendingToggles] = useState<Record<string, boolean>>({});

  // Queries
  const prefsQuery = trpc.user.getNotificationPreferences.useQuery();
  const emailConsentQuery = trpc.user.getEmailConsent.useQuery();

  // Mutations
  const toggleEmailMutation = trpc.user.toggleEmailNotification.useMutation({
    onSuccess: () => {
      utils.user.getNotificationPreferences.invalidate();
    },
  });

  const updateConsentMutation = trpc.user.updateEmailConsent.useMutation({
    onSuccess: () => {
      utils.user.getEmailConsent.invalidate();
    },
  });

  const resetMutation = trpc.user.resetNotificationPreferences.useMutation({
    onSuccess: () => {
      utils.user.getNotificationPreferences.invalidate();
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([prefsQuery.refetch(), emailConsentQuery.refetch()]);
    setRefreshing(false);
  }, [prefsQuery, emailConsentQuery]);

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

  const isEmailEnabled = (type: string) => {
    if (pendingToggles[`email:${type}`] !== undefined) {
      return pendingToggles[`email:${type}`];
    }
    return prefsQuery.data?.preferences?.email?.includes(type) ?? false;
  };

  const hasEmailConsent = emailConsentQuery.data?.hasConsent ?? false;
  const availableTypes = prefsQuery.data?.availableTypes ?? [];

  if (prefsQuery.isLoading || emailConsentQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Notification Settings' }} />
        <PageLoading text="Loading settings..." />
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Notification Settings',
          headerRight: () => (
            <Pressable
              onPress={() => resetMutation.mutate()}
              disabled={resetMutation.isPending}
              style={styles.headerButton}
            >
              {resetMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Icon name="refresh" size="md" customColor={colors.primary} />
              )}
            </Pressable>
          ),
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Email Consent Section */}
        <RNView style={[styles.consentSection, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <RNView style={styles.consentHeader}>
            <RNView style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
              <Icon name="envelope" size="md" customColor={colors.primary} />
            </RNView>
            <RNView style={styles.consentText}>
              <Text variant="body" weight="semibold">Email Notifications</Text>
              <Text variant="caption" color="muted" style={styles.consentDescription}>
                Receive emails about group invitations, gift activity, and event reminders.
              </Text>
            </RNView>
            <Switch
              value={hasEmailConsent}
              onValueChange={(value) => updateConsentMutation.mutate({ consent: value })}
              disabled={updateConsentMutation.isPending}
            />
          </RNView>
        </RNView>

        {/* Notification Types by Category */}
        {CATEGORIES.map((category) => {
          const typesInCategory = availableTypes.filter(
            (type) => NOTIFICATION_TYPE_INFO[type]?.category === category
          );

          if (typesInCategory.length === 0) return null;

          return (
            <RNView key={category} style={styles.categorySection}>
              <Text variant="caption" color="muted" weight="semibold" style={styles.categoryTitle}>
                {category.toUpperCase()}
              </Text>
              <RNView style={[styles.categoryCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                {typesInCategory.map((type, index) => {
                  const info = NOTIFICATION_TYPE_INFO[type];
                  if (!info) return null;

                  const isEnabled = isEmailEnabled(type);
                  const isPending = pendingToggles[`email:${type}`] !== undefined;

                  return (
                    <RNView
                      key={type}
                      style={[
                        styles.notificationRow,
                        index > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                      ]}
                    >
                      <RNView style={[styles.typeIcon, { backgroundColor: colors.primary + '10' }]}>
                        <Icon name={info.icon as any} size="sm" customColor={colors.primary} />
                      </RNView>
                      <RNView style={styles.typeText}>
                        <Text variant="body" weight="medium">{info.label}</Text>
                        <Text variant="caption" color="muted">
                          {info.description}
                        </Text>
                      </RNView>
                      {isPending ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <Switch
                          value={isEnabled}
                          onValueChange={(value) => handleEmailToggle(type, value)}
                          disabled={!hasEmailConsent || toggleEmailMutation.isPending}
                          style={!hasEmailConsent ? styles.disabledSwitch : undefined}
                        />
                      )}
                    </RNView>
                  );
                })}
              </RNView>
            </RNView>
          );
        })}

        {/* Info Note */}
        <RNView style={[styles.infoNote, { backgroundColor: colors.surface }]}>
          <Icon name="info-circle" size="sm" color="muted" />
          <Text variant="caption" color="muted" style={styles.infoNoteText}>
            In-app notifications are always enabled and appear in your notification center.
          </Text>
        </RNView>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  headerButton: {
    paddingHorizontal: spacing[3],
  },
  consentSection: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[6],
  },
  consentHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
  },
  consentText: {
    flex: 1,
    marginRight: spacing[3],
  },
  consentDescription: {
    marginTop: spacing[1],
    lineHeight: 18,
  },
  categorySection: {
    marginBottom: spacing[5],
  },
  categoryTitle: {
    marginBottom: spacing[2],
    marginLeft: spacing[1],
  },
  categoryCard: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
  },
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
  },
  typeText: {
    flex: 1,
    marginRight: spacing[3],
  },
  disabledSwitch: {
    opacity: 0.5,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing[3.5],
    borderRadius: borderRadius.md,
    gap: spacing[2.5],
    marginTop: spacing[2],
  },
  infoNoteText: {
    flex: 1,
    lineHeight: 18,
  },
});
