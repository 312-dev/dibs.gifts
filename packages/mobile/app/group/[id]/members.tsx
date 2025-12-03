import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
  Alert,
  ActionSheetIOS,
  Platform,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function MembersScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const utils = trpc.useUtils();

  const groupQuery = trpc.group.getById.useQuery({ id: groupId! }, { enabled: !!groupId });
  const membersQuery = trpc.group.listMembers.useQuery({ groupId: groupId! }, { enabled: !!groupId });

  const removeMemberMutation = trpc.group.removeMember.useMutation({
    onSuccess: () => {
      membersQuery.refetch();
      Alert.alert('Success', 'Member removed from group');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const updateRoleMutation = trpc.group.updateMemberRole.useMutation({
    onSuccess: () => {
      membersQuery.refetch();
      Alert.alert('Success', 'Member role updated');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const group = groupQuery.data;
  const members = membersQuery.data ?? [];

  // Check if current user is admin
  const currentUserMembership = members.find((m) => m.user.id === user?.id);
  const isAdmin = currentUserMembership?.role === 'ADMIN';
  const isSuperAdmin = currentUserMembership?.isSuperAdmin;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([groupQuery.refetch(), membersQuery.refetch()]);
    setRefreshing(false);
  }, [groupQuery, membersQuery]);

  const handleMemberPress = (member: (typeof members)[0]) => {
    // Only admins can manage members
    if (!isAdmin) return;

    // Can't manage yourself or the super admin (unless you're the super admin)
    if (member.user.id === user?.id) return;
    if (member.isSuperAdmin) return;

    // Only super admin can manage other admins
    if (member.role === 'ADMIN' && !isSuperAdmin) return;

    const options: string[] = [];
    const actions: (() => void)[] = [];

    // Role toggle
    if (member.role === 'ADMIN') {
      options.push('Demote to Member');
      actions.push(() => handleChangeRole(member, 'MEMBER'));
    } else {
      options.push('Promote to Admin');
      actions.push(() => handleChangeRole(member, 'ADMIN'));
    }

    // Remove option
    options.push('Remove from Group');
    actions.push(() => handleRemoveMember(member));

    // Cancel
    options.push('Cancel');

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          destructiveButtonIndex: options.indexOf('Remove from Group'),
          cancelButtonIndex: options.length - 1,
          title: member.user.effectiveDisplayName || 'Member',
        },
        (buttonIndex) => {
          if (buttonIndex !== options.length - 1) {
            actions[buttonIndex]?.();
          }
        }
      );
    } else {
      // Android fallback - simple alert
      Alert.alert(
        member.user.effectiveDisplayName || 'Member',
        'Choose an action',
        [
          ...options.slice(0, -1).map((option, index) => ({
            text: option,
            style: option === 'Remove from Group' ? 'destructive' as const : 'default' as const,
            onPress: actions[index],
          })),
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    }
  };

  const handleChangeRole = (member: (typeof members)[0], newRole: 'ADMIN' | 'MEMBER') => {
    const action = newRole === 'ADMIN' ? 'promote' : 'demote';
    Alert.alert(
      `${action.charAt(0).toUpperCase() + action.slice(1)} Member`,
      `Are you sure you want to ${action} ${member.user.effectiveDisplayName || 'this member'} to ${newRole.toLowerCase()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action.charAt(0).toUpperCase() + action.slice(1),
          onPress: () => updateRoleMutation.mutate({
            groupId: groupId!,
            membershipId: member.id,
            role: newRole,
          }),
        },
      ]
    );
  };

  const handleRemoveMember = (member: (typeof members)[0]) => {
    Alert.alert(
      'Remove Member',
      `Are you sure you want to remove ${member.user.effectiveDisplayName || 'this member'} from the group? Their wishlists will be archived.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeMemberMutation.mutate({
            groupId: groupId!,
            userId: member.user.id,
          }),
        },
      ]
    );
  };

  if (membersQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Members' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  // Count admins and members
  const adminCount = members.filter((m) => m.role === 'ADMIN').length;
  const memberCount = members.filter((m) => m.role === 'MEMBER').length;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Members',
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push(`/group/${groupId}/invite`)}
              style={styles.headerButton}
            >
              <FontAwesome name="user-plus" size={18} color={colors.tint} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats */}
        <View style={[styles.statsContainer, { backgroundColor: colors.tint + '10' }]}>
          <View style={styles.stat}>
            <Text style={[styles.statNumber, { color: colors.tint }]}>{members.length}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '60' }]}>Total</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.text + '15' }]} />
          <View style={styles.stat}>
            <Text style={[styles.statNumber, { color: colors.tint }]}>{adminCount}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '60' }]}>Admins</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.text + '15' }]} />
          <View style={styles.stat}>
            <Text style={[styles.statNumber, { color: colors.tint }]}>{memberCount}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '60' }]}>Members</Text>
          </View>
        </View>

        {isAdmin && (
          <View style={[styles.infoBox, { backgroundColor: colors.tint + '10' }]}>
            <FontAwesome name="info-circle" size={14} color={colors.tint} />
            <Text style={[styles.infoText, { color: colors.tint }]}>
              Tap on a member to change their role or remove them
            </Text>
          </View>
        )}

        {/* Admins Section */}
        {adminCount > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Admins ({adminCount})</Text>
            {members
              .filter((m) => m.role === 'ADMIN')
              .map((member) => (
                <TouchableOpacity
                  key={member.id}
                  style={[
                    styles.memberCard,
                    { borderColor: colors.text + '15' },
                    member.user.id === user?.id && { borderColor: colors.tint + '40' },
                  ]}
                  onPress={() => handleMemberPress(member)}
                  disabled={!isAdmin || member.user.id === user?.id || (member.isSuperAdmin)}
                  activeOpacity={isAdmin && member.user.id !== user?.id && !member.isSuperAdmin ? 0.7 : 1}
                >
                  {member.user.effectiveAvatarUrl ? (
                    <Image source={{ uri: member.user.effectiveAvatarUrl }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                      <Text style={[styles.avatarInitial, { color: colors.tint }]}>
                        {member.user.effectiveDisplayName?.[0]?.toUpperCase() || '?'}
                      </Text>
                    </View>
                  )}
                  <View style={styles.memberInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.memberName} numberOfLines={1}>
                        {member.user.effectiveDisplayName || 'Unknown'}
                      </Text>
                      {member.user.id === user?.id && (
                        <Text style={[styles.youBadge, { color: colors.tint }]}>(you)</Text>
                      )}
                    </View>
                    <View style={styles.roleRow}>
                      {member.isSuperAdmin ? (
                        <View style={[styles.roleBadge, { backgroundColor: '#eab308' + '20' }]}>
                          <FontAwesome name="star" size={10} color="#eab308" />
                          <Text style={[styles.roleBadgeText, { color: '#eab308' }]}>Owner</Text>
                        </View>
                      ) : (
                        <View style={[styles.roleBadge, { backgroundColor: colors.tint + '20' }]}>
                          <FontAwesome name="shield" size={10} color={colors.tint} />
                          <Text style={[styles.roleBadgeText, { color: colors.tint }]}>Admin</Text>
                        </View>
                      )}
                      <Text style={[styles.joinedText, { color: colors.text + '50' }]}>
                        Joined {new Date(member.joinedAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                  {isAdmin && member.user.id !== user?.id && !member.isSuperAdmin && isSuperAdmin && (
                    <FontAwesome name="ellipsis-v" size={16} color={colors.text + '40'} />
                  )}
                </TouchableOpacity>
              ))}
          </View>
        )}

        {/* Members Section */}
        {memberCount > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Members ({memberCount})</Text>
            {members
              .filter((m) => m.role === 'MEMBER')
              .map((member) => (
                <TouchableOpacity
                  key={member.id}
                  style={[
                    styles.memberCard,
                    { borderColor: colors.text + '15' },
                    member.user.id === user?.id && { borderColor: colors.tint + '40' },
                  ]}
                  onPress={() => handleMemberPress(member)}
                  disabled={!isAdmin || member.user.id === user?.id}
                  activeOpacity={isAdmin && member.user.id !== user?.id ? 0.7 : 1}
                >
                  {member.user.effectiveAvatarUrl ? (
                    <Image source={{ uri: member.user.effectiveAvatarUrl }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.text + '15' }]}>
                      <Text style={[styles.avatarInitial, { color: colors.text + '60' }]}>
                        {member.user.effectiveDisplayName?.[0]?.toUpperCase() || '?'}
                      </Text>
                    </View>
                  )}
                  <View style={styles.memberInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.memberName} numberOfLines={1}>
                        {member.user.effectiveDisplayName || 'Unknown'}
                      </Text>
                      {member.user.id === user?.id && (
                        <Text style={[styles.youBadge, { color: colors.tint }]}>(you)</Text>
                      )}
                    </View>
                    <Text style={[styles.joinedText, { color: colors.text + '50' }]}>
                      Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  {isAdmin && member.user.id !== user?.id && (
                    <FontAwesome name="ellipsis-v" size={16} color={colors.text + '40'} />
                  )}
                </TouchableOpacity>
              ))}
          </View>
        )}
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
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: '600',
  },
  memberInfo: {
    flex: 1,
    marginLeft: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '500',
    flexShrink: 1,
  },
  youBadge: {
    fontSize: 13,
    fontWeight: '500',
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  joinedText: {
    fontSize: 12,
  },
});
