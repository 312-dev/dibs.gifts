/**
 * Groups Screen - User's groups list
 *
 * Displays groups organized by role (owned/admin vs member)
 * with enhanced UI, animations, and haptic feedback.
 */

import { useState, useCallback, useMemo } from 'react';
import {
  SectionList,
  RefreshControl,
  View,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderHeight } from '@react-navigation/elements';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  EmptyGroups,
  GroupCard,
  GroupsSkeleton,
  SectionHeader,
  FAB,
  type RoleType,
} from '@/components/ui';
import { spacing } from '@dibgifts/shared';

interface GroupListItem {
  group: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  };
  role: string; // 'ADMIN' | 'MEMBER' from API
  isSuperAdmin: boolean;
  stats: {
    memberCount: number;
  };
}

interface Section {
  title: string;
  data: GroupListItem[];
}

export default function GroupsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const groupsQuery = trpc.group.list.useQuery(undefined, {
    enabled: !!user,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await groupsQuery.refetch();
    setRefreshing(false);
  }, [groupsQuery]);

  // Organize groups into sections by role
  const sections = useMemo<Section[]>(() => {
    const groups = groupsQuery.data ?? [];
    if (groups.length === 0) return [];

    // "My Groups" = super admins (owners) or admins
    const ownedGroups = groups.filter(
      (g) => g.isSuperAdmin || g.role === 'ADMIN'
    );
    // "Member" = regular members (not admin and not super admin)
    const memberGroups = groups.filter(
      (g) => !g.isSuperAdmin && g.role === 'MEMBER'
    );

    const result: Section[] = [];

    if (ownedGroups.length > 0) {
      result.push({ title: 'My Groups', data: ownedGroups });
    }
    if (memberGroups.length > 0) {
      result.push({ title: 'Member', data: memberGroups });
    }

    return result;
  }, [groupsQuery.data]);

  // Show skeleton while loading
  if (groupsQuery.isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: headerHeight }]}>
        <GroupsSkeleton count={4} />
      </View>
    );
  }

  const groups = groupsQuery.data ?? [];

  // Empty state
  if (groups.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: headerHeight }]}>
        <EmptyGroups
          onCreateGroup={() => router.push('/create-group')}
          onJoinGroup={() => router.push('/join-group')}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.group.id}
        contentContainerStyle={[
          styles.content,
          {
            // headerHeight includes status bar + navigation header for transparent headers
            paddingTop: headerHeight + spacing[4],
            // Account for tab bar (~60pt) + safe area + extra space for FAB
            paddingBottom: insets.bottom + 60 + spacing[24],
          },
        ]}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        renderSectionHeader={({ section }) => (
          <SectionHeader
            title={section.title}
            count={section.data.length}
            style={styles.sectionHeader}
          />
        )}
        renderItem={({ item, index, section }) => {
          // Calculate global index for animation delay
          const sectionIndex = sections.indexOf(section);
          const globalIndex =
            sections
              .slice(0, sectionIndex)
              .reduce((acc, s) => acc + s.data.length, 0) + index;

          // Convert API role to display role
          const displayRole: RoleType = item.isSuperAdmin
            ? 'owner'
            : item.role === 'ADMIN'
              ? 'admin'
              : 'member';

          return (
            <View style={styles.cardWrapper}>
              <GroupCard
                group={{
                  id: item.group.id,
                  name: item.group.name,
                  avatarUrl: item.group.avatarUrl,
                  memberCount: item.stats.memberCount,
                }}
                role={displayRole}
                index={globalIndex}
              />
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        SectionSeparatorComponent={() => <View style={styles.sectionSeparator} />}
      />

      {/* FAB for quick actions */}
      <FAB
        actions={[
          {
            icon: 'user-plus',
            label: 'Join Group',
            onPress: () => router.push('/join-group'),
          },
          {
            icon: 'plus',
            label: 'Create Group',
            onPress: () => router.push('/create-group'),
            primary: true,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing[4],
  },
  sectionHeader: {
    marginTop: spacing[2],
    marginBottom: spacing[2],
  },
  cardWrapper: {
    // Wrapper for proper layout
  },
  separator: {
    height: spacing[3],
  },
  sectionSeparator: {
    height: spacing[4],
  },
});
