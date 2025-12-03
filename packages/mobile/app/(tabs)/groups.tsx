import { StyleSheet, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useCallback } from 'react';
import { router } from 'expo-router';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function GroupsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  // Get user's groups
  const groupsQuery = trpc.group.list.useQuery(undefined, {
    enabled: !!user,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await groupsQuery.refetch();
    setRefreshing(false);
  }, [groupsQuery]);

  if (groupsQuery.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  const groups = groupsQuery.data ?? [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {groups.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.tint + '20' }]}>
            <FontAwesome name="users" size={40} color={colors.tint} />
          </View>
          <Text style={styles.emptyTitle}>No Groups Yet</Text>
          <Text style={styles.emptyText}>
            Join or create a group to start sharing wishlists with friends and family.
          </Text>
          <View style={styles.emptyActions}>
            <TouchableOpacity
              style={[styles.emptyButton, { backgroundColor: colors.tint }]}
              onPress={() => router.push('/join-group')}
            >
              <FontAwesome name="sign-in" size={16} color="#fff" />
              <Text style={styles.emptyButtonText}>Join Group</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.emptyButtonOutline, { borderColor: colors.tint }]}
              onPress={() => router.push('/create-group')}
            >
              <FontAwesome name="plus" size={16} color={colors.tint} />
              <Text style={[styles.emptyButtonOutlineText, { color: colors.tint }]}>Create Group</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.groupList}>
          {groups.map((item) => (
            <TouchableOpacity
              key={item.group.id}
              style={styles.groupCard}
              activeOpacity={0.7}
              onPress={() => router.push(`/group/${item.group.id}`)}
            >
              <View style={styles.groupInfo}>
                <Text style={styles.groupName}>{item.group.name}</Text>
                <Text style={styles.groupMeta}>
                  {item.stats.memberCount} member{item.stats.memberCount !== 1 ? 's' : ''}
                </Text>
              </View>
              <View style={[styles.roleTag, { backgroundColor: colors.tint + '20' }]}>
                <Text style={[styles.roleText, { color: colors.tint }]}>{item.role}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: 12,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyButtonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
  },
  emptyButtonOutlineText: {
    fontSize: 15,
    fontWeight: '600',
  },
  groupList: {
    gap: 12,
  },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  groupInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  groupMeta: {
    fontSize: 13,
    opacity: 0.6,
  },
  roleTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
});
