/**
 * Groups Screen - User's groups list
 */

import { useState, useCallback } from 'react';
import {
  ScrollView,
  RefreshControl,
  View as RNView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Icon,
  Button,
  Badge,
  EmptyGroups,
  PageLoading,
} from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function GroupsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colors = useThemeColors();

  const groupsQuery = trpc.group.list.useQuery(undefined, {
    enabled: !!user,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await groupsQuery.refetch();
    setRefreshing(false);
  }, [groupsQuery]);

  if (groupsQuery.isLoading) {
    return <PageLoading text="Loading groups..." />;
  }

  const groups = groupsQuery.data ?? [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {groups.length === 0 ? (
        <EmptyGroups
          onCreateGroup={() => router.push('/create-group')}
        />
      ) : (
        <RNView style={styles.groupList}>
          {groups.map((item) => (
            <Pressable
              key={item.group.id}
              style={[styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push(`/group/${item.group.id}`)}
            >
              <RNView style={[styles.groupIcon, { backgroundColor: colors.secondary + '15' }]}>
                <Icon name="users" customColor={colors.secondary} size="md" />
              </RNView>
              <RNView style={styles.groupInfo}>
                <Text variant="body" weight="semibold" numberOfLines={1}>
                  {item.group.name}
                </Text>
                <Text variant="caption" color="muted">
                  {item.stats.memberCount} member{item.stats.memberCount !== 1 ? 's' : ''}
                </Text>
              </RNView>
              <Badge
                variant={item.role === 'owner' ? 'primary' : item.role === 'admin' ? 'secondary' : 'ghost'}
                size="sm"
              >
                {item.role}
              </Badge>
            </Pressable>
          ))}
        </RNView>
      )}

      {/* Quick Actions (always visible at bottom) */}
      {groups.length > 0 && (
        <RNView style={styles.quickActions}>
          <Button
            variant="outline"
            leftIcon={<Icon name="sign-in" color="primary" size="sm" />}
            onPress={() => router.push('/join-group')}
            fullWidth
          >
            Join Group
          </Button>
          <Button
            variant="ghost"
            leftIcon={<Icon name="plus" color="primary" size="sm" />}
            onPress={() => router.push('/create-group')}
            fullWidth
          >
            Create Group
          </Button>
        </RNView>
      )}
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
  groupList: {
    gap: spacing[3],
  },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing[3],
  },
  groupIcon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  groupInfo: {
    flex: 1,
    gap: spacing[0.5],
  },
  quickActions: {
    marginTop: spacing[6],
    gap: spacing[2],
  },
});
