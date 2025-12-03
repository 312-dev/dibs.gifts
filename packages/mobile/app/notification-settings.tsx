import { Stack } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Switch,
  RefreshControl,
} from 'react-native';
import { useState, useCallback, useEffect } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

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
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Notification Settings',
          headerRight: () => (
            <TouchableOpacity
              onPress={() => resetMutation.mutate()}
              disabled={resetMutation.isPending}
              style={styles.headerButton}
            >
              {resetMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.tint} />
              ) : (
                <FontAwesome name="refresh" size={18} color={colors.tint} />
              )}
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Email Consent Section */}
        <View style={[styles.consentSection, { borderColor: colors.text + '15' }]}>
          <View style={styles.consentHeader}>
            <View style={[styles.iconContainer, { backgroundColor: colors.tint + '15' }]}>
              <FontAwesome name="envelope" size={18} color={colors.tint} />
            </View>
            <View style={styles.consentText}>
              <Text style={styles.consentTitle}>Email Notifications</Text>
              <Text style={[styles.consentDescription, { color: colors.text + '60' }]}>
                Receive emails about group invitations, gift activity, and event reminders.
              </Text>
            </View>
            <Switch
              value={hasEmailConsent}
              onValueChange={(value) => updateConsentMutation.mutate({ consent: value })}
              disabled={updateConsentMutation.isPending}
              trackColor={{ false: colors.text + '20', true: colors.tint + '60' }}
              thumbColor={hasEmailConsent ? colors.tint : '#f4f3f4'}
            />
          </View>
        </View>

        {/* Notification Types by Category */}
        {CATEGORIES.map((category) => {
          const typesInCategory = availableTypes.filter(
            (type) => NOTIFICATION_TYPE_INFO[type]?.category === category
          );

          if (typesInCategory.length === 0) return null;

          return (
            <View key={category} style={styles.categorySection}>
              <Text style={[styles.categoryTitle, { color: colors.text + '60' }]}>
                {category}
              </Text>
              <View style={[styles.categoryCard, { borderColor: colors.text + '15' }]}>
                {typesInCategory.map((type, index) => {
                  const info = NOTIFICATION_TYPE_INFO[type];
                  if (!info) return null;

                  const isEnabled = isEmailEnabled(type);
                  const isPending = pendingToggles[`email:${type}`] !== undefined;

                  return (
                    <View
                      key={type}
                      style={[
                        styles.notificationRow,
                        index > 0 && { borderTopWidth: 1, borderTopColor: colors.text + '10' },
                      ]}
                    >
                      <View style={[styles.typeIcon, { backgroundColor: colors.tint + '10' }]}>
                        <FontAwesome name={info.icon as any} size={14} color={colors.tint} />
                      </View>
                      <View style={styles.typeText}>
                        <Text style={styles.typeLabel}>{info.label}</Text>
                        <Text style={[styles.typeDescription, { color: colors.text + '50' }]}>
                          {info.description}
                        </Text>
                      </View>
                      {isPending ? (
                        <ActivityIndicator size="small" color={colors.tint} />
                      ) : (
                        <Switch
                          value={isEnabled}
                          onValueChange={(value) => handleEmailToggle(type, value)}
                          disabled={!hasEmailConsent || toggleEmailMutation.isPending}
                          trackColor={{ false: colors.text + '20', true: colors.tint + '60' }}
                          thumbColor={isEnabled ? colors.tint : '#f4f3f4'}
                          style={!hasEmailConsent && styles.disabledSwitch}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}

        {/* Info Note */}
        <View style={[styles.infoNote, { backgroundColor: colors.text + '05' }]}>
          <FontAwesome name="info-circle" size={14} color={colors.text + '40'} />
          <Text style={[styles.infoNoteText, { color: colors.text + '60' }]}>
            In-app notifications are always enabled and appear in your notification center.
          </Text>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: 12,
  },
  consentSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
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
    marginRight: 12,
  },
  consentText: {
    flex: 1,
    marginRight: 12,
  },
  consentTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  consentDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  categorySection: {
    marginBottom: 20,
  },
  categoryTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 4,
  },
  categoryCard: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  typeText: {
    flex: 1,
    marginRight: 12,
  },
  typeLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  typeDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  disabledSwitch: {
    opacity: 0.5,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 10,
    gap: 10,
    marginTop: 8,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
