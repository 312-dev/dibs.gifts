/**
 * Profile Screen - User profile and settings menu
 */

import { Alert, StyleSheet, View as RNView, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Avatar,
  Button,
  Icon,
  ListItem,
  ListSection,
  NotificationBadge,
  Divider,
} from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

export default function ProfileScreen() {
  const { user, signOut, isLoading } = useAuth();
  const colors = useThemeColors();

  const unreadQuery = trpc.notification.getUnreadCount.useQuery();
  const unreadCount = unreadQuery.data?.count ?? 0;

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Profile Header */}
      <RNView style={styles.header}>
        <Avatar
          source={user?.image || undefined}
          name={user?.name || 'User'}
          size="xl"
        />
        <Text variant="h3" style={styles.name}>{user?.name || 'User'}</Text>
        <Text variant="body" color="muted">{user?.email}</Text>
      </RNView>

      {/* Menu Items */}
      <ListSection>
        <ListItem
          left={<Icon name="pencil" size="md" color="default" />}
          title="Edit Profile"
          subtitle="Update your name and avatar"
          onPress={() => router.push('/edit-profile')}
          chevron
        />
        <ListItem
          left={<Icon name="cog" size="md" color="default" />}
          title="Settings"
          subtitle="Preferences and account settings"
          onPress={() => router.push('/settings')}
          chevron
        />
        <ListItem
          left={<Icon name="bell" size="md" color="default" />}
          title="Notifications"
          right={
            unreadCount > 0 ? (
              <RNView style={styles.badgeContainer}>
                <NotificationBadge count={unreadCount} />
              </RNView>
            ) : undefined
          }
          onPress={() => router.push('/notifications')}
          chevron
        />
        <ListItem
          left={<Icon name="question-circle" size="md" color="default" />}
          title="Help & Support"
          subtitle="FAQ and contact support"
          onPress={() => router.push('/help')}
          chevron
        />
      </ListSection>

      <Divider style={styles.divider} />

      {/* Quick Links */}
      <ListSection title="Quick Links">
        <ListItem
          left={<Icon name="gift" size="md" customColor={colors.primary} />}
          title="My Wishlists"
          onPress={() => router.push('/(tabs)/wishlists')}
          chevron
        />
        <ListItem
          left={<Icon name="users" size="md" customColor={colors.secondary} />}
          title="My Groups"
          onPress={() => router.push('/(tabs)/groups')}
          chevron
        />
        <ListItem
          left={<Icon name="hand-paper-o" size="md" customColor="#22c55e" />}
          title="My Dibs"
          onPress={() => router.push('/(tabs)/dibs')}
          chevron
        />
      </ListSection>

      {/* Sign Out and Version */}
      <RNView style={styles.footer}>
        <Button
          variant="outline"
          leftIcon={<Icon name="sign-out" customColor={colors.error} size="sm" />}
          onPress={handleSignOut}
          disabled={isLoading}
          fullWidth
          style={[styles.signOutButton, { borderColor: colors.error }]}
          textStyle={{ color: colors.error }}
        >
          Sign Out
        </Button>
        <Text variant="caption" color="muted" style={styles.version}>
          Dibgifts v1.0.0
        </Text>
      </RNView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  header: {
    alignItems: 'center',
    paddingVertical: spacing[8],
    gap: spacing[2],
  },
  name: {
    marginTop: spacing[3],
  },
  badgeContainer: {
    marginRight: spacing[2],
  },
  divider: {
    marginVertical: spacing[5],
  },
  footer: {
    marginTop: spacing[8],
    alignItems: 'center',
    gap: spacing[4],
  },
  signOutButton: {
    borderWidth: 1,
  },
  version: {
    marginTop: spacing[2],
  },
});
