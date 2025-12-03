import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { user } = useAuth();
  const utils = trpc.useUtils();

  const groupQuery = trpc.group.getById.useQuery({ id: id! }, { enabled: !!id });
  const membersQuery = trpc.group.listMembers.useQuery({ groupId: id! }, { enabled: !!id });
  const wishlistsQuery = trpc.wishlist.listByGroup.useQuery({ groupId: id! }, { enabled: !!id });
  const eventsQuery = trpc.event.listByGroup.useQuery({ groupId: id!, includeStats: true }, { enabled: !!id });

  // Pin functionality
  const pinPath = `/group/${id}`;
  const isPinnedQuery = trpc.pin.isPinned.useQuery({ path: pinPath }, { enabled: !!id });
  const isPinned = isPinnedQuery.data ?? false;

  const pinMutation = trpc.pin.pin.useMutation({
    onSuccess: () => {
      isPinnedQuery.refetch();
      utils.pin.list.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const unpinMutation = trpc.pin.unpin.useMutation({
    onSuccess: () => {
      isPinnedQuery.refetch();
      utils.pin.list.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const handleTogglePin = () => {
    if (!groupQuery.data) return;
    if (isPinned) {
      unpinMutation.mutate({ path: pinPath });
    } else {
      pinMutation.mutate({ path: pinPath, title: groupQuery.data.name });
    }
  };

  const leaveMutation = trpc.group.leaveGroup.useMutation({
    onSuccess: () => {
      utils.group.list.invalidate();
      Alert.alert('Left Group', 'You have left the group.', [
        { text: 'OK', onPress: () => router.replace('/(tabs)/groups') },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleLeaveGroup = () => {
    if (!id) return;
    Alert.alert(
      'Leave Group',
      'Are you sure you want to leave this group? You will no longer see wishlists from this group.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => leaveMutation.mutate({ groupId: id }),
        },
      ]
    );
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([groupQuery.refetch(), membersQuery.refetch(), wishlistsQuery.refetch(), eventsQuery.refetch()]);
    setRefreshing(false);
  }, [groupQuery, membersQuery, wishlistsQuery, eventsQuery]);

  if (groupQuery.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  const group = groupQuery.data;
  const members = membersQuery.data ?? [];
  const wishlists = wishlistsQuery.data ?? [];
  const events = eventsQuery.data ?? [];

  if (!group) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Group not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: group.name,
          headerRight: () => (
            <View style={styles.headerButtons}>
              <TouchableOpacity
                onPress={handleTogglePin}
                disabled={pinMutation.isPending || unpinMutation.isPending}
                style={styles.headerButton}
              >
                {pinMutation.isPending || unpinMutation.isPending ? (
                  <ActivityIndicator size="small" color={colors.tint} />
                ) : (
                  <FontAwesome
                    name="thumb-tack"
                    size={18}
                    color={isPinned ? colors.tint : colors.text + '50'}
                    style={isPinned ? undefined : { transform: [{ rotate: '45deg' }] }}
                  />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push(`/group/${id}/edit`)}
                style={styles.headerButton}
              >
                <FontAwesome name="pencil" size={18} color={colors.tint} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push(`/group/${id}/invite`)}
                style={styles.headerButton}
              >
                <FontAwesome name="user-plus" size={18} color={colors.tint} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Group Header */}
        <View style={styles.header}>
          <View style={[styles.groupIcon, { backgroundColor: colors.tint + '20' }]}>
            <FontAwesome name="users" size={32} color={colors.tint} />
          </View>
          <Text style={styles.groupName}>{group.name}</Text>
          {group.description && <Text style={styles.description}>{group.description}</Text>}
        </View>

        {/* Members Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Members ({members.length})</Text>
            <TouchableOpacity
              style={[styles.manageMembersButton, { borderColor: colors.tint }]}
              onPress={() => router.push(`/group/${id}/members`)}
            >
              <FontAwesome name="cog" size={12} color={colors.tint} />
              <Text style={[styles.manageMembersText, { color: colors.tint }]}>Manage</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.membersList}>
            {members.slice(0, 6).map((member) => (
              <TouchableOpacity
                key={member.id}
                style={styles.memberItem}
                onPress={() => router.push(`/group/${id}/members`)}
                activeOpacity={0.7}
              >
                {member.user.effectiveAvatarUrl ? (
                  <Image source={{ uri: member.user.effectiveAvatarUrl }} style={styles.memberAvatar} />
                ) : (
                  <View style={[styles.memberAvatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                    <Text style={[styles.avatarInitial, { color: colors.tint }]}>
                      {member.user.effectiveDisplayName?.[0]?.toUpperCase() || '?'}
                    </Text>
                  </View>
                )}
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName} numberOfLines={1}>
                    {member.user.effectiveDisplayName || 'Unknown'}
                  </Text>
                  <Text style={styles.memberRole}>{member.role}</Text>
                </View>
                {member.isSuperAdmin && (
                  <View style={[styles.ownerBadge, { backgroundColor: colors.tint + '20' }]}>
                    <FontAwesome name="star" size={10} color={colors.tint} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
            {members.length > 6 && (
              <TouchableOpacity
                style={styles.viewAllButton}
                onPress={() => router.push(`/group/${id}/members`)}
              >
                <Text style={[styles.viewAllText, { color: colors.tint }]}>
                  View all {members.length} members
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Events Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Events ({events.length})</Text>
            <TouchableOpacity
              style={[styles.addEventButton, { backgroundColor: colors.tint }]}
              onPress={() => router.push(`/group/${id}/create-event`)}
            >
              <FontAwesome name="plus" size={12} color="#fff" />
              <Text style={styles.addEventText}>New Event</Text>
            </TouchableOpacity>
          </View>
          {events.length === 0 ? (
            <View style={styles.emptyState}>
              <FontAwesome name="calendar" size={32} color={colors.text + '30'} />
              <Text style={styles.emptyText}>No events yet</Text>
              <Text style={[styles.emptySubtext, { color: colors.text + '50' }]}>
                Create an event to organize gift-giving occasions
              </Text>
            </View>
          ) : (
            <View style={styles.eventsList}>
              {events.map((event) => (
                <TouchableOpacity
                  key={event.id}
                  style={styles.eventCard}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/group/${id}/event/${event.id}`)}
                >
                  <View style={[styles.eventIcon, { backgroundColor: colors.tint + '15' }]}>
                    <Text style={styles.eventEmoji}>{event.icon || '🎉'}</Text>
                  </View>
                  <View style={styles.eventInfo}>
                    <Text style={styles.eventName}>{event.name}</Text>
                    <Text style={[styles.eventDate, { color: colors.text + '60' }]}>
                      {new Date(event.startDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Text>
                    {(event as any).wishlistCount != null && (
                      <Text style={[styles.eventStats, { color: colors.text + '50' }]}>
                        {(event as any).wishlistCount} wishlist{(event as any).wishlistCount !== 1 ? 's' : ''}
                      </Text>
                    )}
                  </View>
                  <FontAwesome name="chevron-right" size={14} color={colors.text + '40'} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Wishlists Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Wishlists ({wishlists.length})</Text>
          </View>
          {wishlists.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No wishlists in this group yet</Text>
            </View>
          ) : (
            <View style={styles.wishlistList}>
              {wishlists.map((wishlist) => (
                <TouchableOpacity
                  key={wishlist.id}
                  style={styles.wishlistCard}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/wishlist/${wishlist.id}`)}
                >
                  <View style={styles.wishlistInfo}>
                    <Text style={styles.wishlistName}>{wishlist.name}</Text>
                    <Text style={styles.wishlistOwner}>
                      by {wishlist.owner?.displayName || 'Unknown'}
                    </Text>
                  </View>
                  <FontAwesome name="chevron-right" size={14} color={colors.text + '40'} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Leave Group */}
        <View style={styles.dangerSection}>
          <TouchableOpacity
            style={styles.leaveButton}
            onPress={handleLeaveGroup}
            disabled={leaveMutation.isPending}
            activeOpacity={0.7}
          >
            {leaveMutation.isPending ? (
              <ActivityIndicator size="small" color="#ef4444" />
            ) : (
              <>
                <FontAwesome name="sign-out" size={16} color="#ef4444" />
                <Text style={styles.leaveButtonText}>Leave Group</Text>
              </>
            )}
          </TouchableOpacity>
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
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    opacity: 0.7,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 16,
  },
  groupIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  groupName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  manageMembersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  manageMembersText: {
    fontSize: 12,
    fontWeight: '500',
  },
  membersList: {
    gap: 8,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  memberAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '600',
  },
  memberInfo: {
    marginLeft: 12,
    flex: 1,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '500',
  },
  memberRole: {
    fontSize: 12,
    opacity: 0.6,
    textTransform: 'capitalize',
  },
  ownerBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllButton: {
    padding: 12,
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  wishlistList: {
    gap: 8,
  },
  wishlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  wishlistInfo: {
    flex: 1,
  },
  wishlistName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  wishlistOwner: {
    fontSize: 13,
    opacity: 0.6,
  },
  emptyState: {
    padding: 24,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.5,
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 12,
    textAlign: 'center',
  },
  addEventButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  addEventText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  eventsList: {
    gap: 8,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  eventIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventEmoji: {
    fontSize: 22,
  },
  eventInfo: {
    flex: 1,
    marginLeft: 12,
  },
  eventName: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 2,
  },
  eventDate: {
    fontSize: 13,
  },
  eventStats: {
    fontSize: 12,
    marginTop: 2,
  },
  dangerSection: {
    marginTop: 16,
    marginBottom: 32,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  leaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ef444440',
    gap: 8,
  },
  leaveButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '500',
  },
});
