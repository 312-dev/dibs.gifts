/**
 * Members Screen - View and manage group members
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  Image,
  Alert,
  ActionSheetIOS,
  Platform,
  View as RNView,
} from 'react-native';
import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, PageLoading, Badge } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function MembersScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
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

  const currentUserMembership = members.find((m) => m.user.id === user?.id);
  const isAdmin = currentUserMembership?.role === 'ADMIN';
  const isSuperAdmin = currentUserMembership?.isSuperAdmin;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([groupQuery.refetch(), membersQuery.refetch()]);
    setRefreshing(false);
  }, [groupQuery, membersQuery]);

  const handleMemberPress = (member: (typeof members)[0]) => {
    if (!isAdmin) return;
    if (member.user.id === user?.id) return;
    if (member.isSuperAdmin) return;
    if (member.role === 'ADMIN' && !isSuperAdmin) return;

    const options: string[] = [];
    const actions: (() => void)[] = [];

    if (member.role === 'ADMIN') {
      options.push('Demote to Member');
      actions.push(() => handleChangeRole(member, 'MEMBER'));
    } else {
      options.push('Promote to Admin');
      actions.push(() => handleChangeRole(member, 'ADMIN'));
    }

    options.push('Remove from Group');
    actions.push(() => handleRemoveMember(member));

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
        <PageLoading text="Loading members..." />
      </>
    );
  }

  const adminCount = members.filter((m) => m.role === 'ADMIN').length;
  const memberCount = members.filter((m) => m.role === 'MEMBER').length;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Members',
          headerRight: () => (
            <Pressable
              onPress={() => router.push(`/group/${groupId}/invite`)}
              style={styles.headerButton}
            >
              <Icon name="user-plus" size="md" customColor={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats */}
        <RNView style={[styles.statsContainer, { backgroundColor: colors.primary + '10' }]}>
          <RNView style={styles.stat}>
            <Text variant="h2" color="primary">{members.length}</Text>
            <Text variant="caption" color="muted">Total</Text>
          </RNView>
          <RNView style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <RNView style={styles.stat}>
            <Text variant="h2" color="primary">{adminCount}</Text>
            <Text variant="caption" color="muted">Admins</Text>
          </RNView>
          <RNView style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <RNView style={styles.stat}>
            <Text variant="h2" color="primary">{memberCount}</Text>
            <Text variant="caption" color="muted">Members</Text>
          </RNView>
        </RNView>

        {isAdmin && (
          <RNView style={[styles.infoBox, { backgroundColor: colors.primary + '10' }]}>
            <Icon name="info-circle" size="sm" customColor={colors.primary} />
            <Text variant="caption" color="primary" style={styles.infoText}>
              Tap on a member to change their role or remove them
            </Text>
          </RNView>
        )}

        {/* Admins Section */}
        {adminCount > 0 && (
          <RNView style={styles.section}>
            <Text variant="body" weight="semibold" style={styles.sectionTitle}>
              Admins ({adminCount})
            </Text>
            {members
              .filter((m) => m.role === 'ADMIN')
              .map((member) => (
                <Pressable
                  key={member.id}
                  style={[
                    styles.memberCard,
                    { borderColor: colors.border, backgroundColor: colors.surface },
                    member.user.id === user?.id && { borderColor: colors.primary + '40' },
                  ]}
                  onPress={() => handleMemberPress(member)}
                  disabled={!isAdmin || member.user.id === user?.id || member.isSuperAdmin}
                >
                  {member.user.effectiveAvatarUrl ? (
                    <Image source={{ uri: member.user.effectiveAvatarUrl }} style={styles.avatar} />
                  ) : (
                    <RNView style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '20' }]}>
                      <Text variant="body" weight="semibold" color="primary">
                        {member.user.effectiveDisplayName?.[0]?.toUpperCase() || '?'}
                      </Text>
                    </RNView>
                  )}
                  <RNView style={styles.memberInfo}>
                    <RNView style={styles.nameRow}>
                      <Text variant="body" weight="medium" numberOfLines={1} style={styles.memberName}>
                        {member.user.effectiveDisplayName || 'Unknown'}
                      </Text>
                      {member.user.id === user?.id && (
                        <Text variant="caption" color="primary">(you)</Text>
                      )}
                    </RNView>
                    <RNView style={styles.roleRow}>
                      {member.isSuperAdmin ? (
                        <Badge variant="warning" size="sm">
                          <RNView style={styles.roleBadgeContent}>
                            <Icon name="star" size="xs" customColor={colors.warning} />
                            <Text variant="caption" style={{ color: colors.warning }}>Owner</Text>
                          </RNView>
                        </Badge>
                      ) : (
                        <Badge variant="primary" size="sm">
                          <RNView style={styles.roleBadgeContent}>
                            <Icon name="shield" size="xs" customColor={colors.primary} />
                            <Text variant="caption" style={{ color: colors.primary }}>Admin</Text>
                          </RNView>
                        </Badge>
                      )}
                      <Text variant="caption" color="muted">
                        Joined {new Date(member.joinedAt).toLocaleDateString()}
                      </Text>
                    </RNView>
                  </RNView>
                  {isAdmin && member.user.id !== user?.id && !member.isSuperAdmin && isSuperAdmin && (
                    <Icon name="ellipsis-v" size="sm" color="muted" />
                  )}
                </Pressable>
              ))}
          </RNView>
        )}

        {/* Members Section */}
        {memberCount > 0 && (
          <RNView style={styles.section}>
            <Text variant="body" weight="semibold" style={styles.sectionTitle}>
              Members ({memberCount})
            </Text>
            {members
              .filter((m) => m.role === 'MEMBER')
              .map((member) => (
                <Pressable
                  key={member.id}
                  style={[
                    styles.memberCard,
                    { borderColor: colors.border, backgroundColor: colors.surface },
                    member.user.id === user?.id && { borderColor: colors.primary + '40' },
                  ]}
                  onPress={() => handleMemberPress(member)}
                  disabled={!isAdmin || member.user.id === user?.id}
                >
                  {member.user.effectiveAvatarUrl ? (
                    <Image source={{ uri: member.user.effectiveAvatarUrl }} style={styles.avatar} />
                  ) : (
                    <RNView style={[styles.avatarPlaceholder, { backgroundColor: colors.border }]}>
                      <Text variant="body" weight="semibold" color="muted">
                        {member.user.effectiveDisplayName?.[0]?.toUpperCase() || '?'}
                      </Text>
                    </RNView>
                  )}
                  <RNView style={styles.memberInfo}>
                    <RNView style={styles.nameRow}>
                      <Text variant="body" weight="medium" numberOfLines={1} style={styles.memberName}>
                        {member.user.effectiveDisplayName || 'Unknown'}
                      </Text>
                      {member.user.id === user?.id && (
                        <Text variant="caption" color="primary">(you)</Text>
                      )}
                    </RNView>
                    <Text variant="caption" color="muted">
                      Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </Text>
                  </RNView>
                  {isAdmin && member.user.id !== user?.id && (
                    <Icon name="ellipsis-v" size="sm" color="muted" />
                  )}
                </Pressable>
              ))}
          </RNView>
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
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  headerButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    marginBottom: spacing[4],
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[4],
    gap: spacing[2],
  },
  infoText: {
    flex: 1,
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[3],
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing[2],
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
  memberInfo: {
    flex: 1,
    marginLeft: spacing[3],
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
  },
  memberName: {
    flexShrink: 1,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[1],
  },
  roleBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
});
