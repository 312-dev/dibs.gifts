/**
 * Home Screen - Enhanced Dashboard with animations and micro-interactions
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  ScrollView,
  RefreshControl,
  View as RNView,
  Pressable,
  StyleSheet,
  useColorScheme,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderHeight } from '@react-navigation/elements';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeInRight,
  FadeInLeft,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  useReducedMotion,
} from 'react-native-reanimated';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Avatar,
  Icon,
  EmptyState,
} from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

// ============================================================================
// Helper Functions
// ============================================================================

const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const getPinIcon = (path: string): { name: 'gift' | 'users' | 'star'; color: string } => {
  if (path.startsWith('/wishlist/')) return { name: 'gift', color: '#f59e0b' };
  if (path.startsWith('/group/')) return { name: 'users', color: '#06b6d4' };
  return { name: 'star', color: '#8b5cf6' };
};

const formatTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

const activityTypeConfig: Record<string, { color: string; icon: 'hand-paper-o' | 'plus-circle' | 'comment' | 'lightbulb-o' | 'bell' }> = {
  dib: { color: '#f59e0b', icon: 'hand-paper-o' },
  item_added: { color: '#22c55e', icon: 'plus-circle' },
  comment: { color: '#06b6d4', icon: 'comment' },
  gift_idea: { color: '#8b5cf6', icon: 'lightbulb-o' },
  gift_idea_chip_in: { color: '#8b5cf6', icon: 'lightbulb-o' },
};

const getActivityConfig = (type: string) => activityTypeConfig[type] ?? { color: '#6b7280', icon: 'bell' as const };

// ============================================================================
// Skeleton Components
// ============================================================================

function SkeletonBox({
  width,
  height,
  style,
  rounded = 'md',
}: {
  width?: number | string;
  height?: number | string;
  style?: object;
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}) {
  const colors = useThemeColors();
  const radiusMap = { sm: 4, md: 8, lg: 12, full: 999 };

  return (
    <LinearGradient
      colors={[colors.skeleton, colors.skeletonHighlight, colors.skeleton]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[
        {
          width,
          height,
          borderRadius: radiusMap[rounded],
          opacity: 0.5,
        },
        style,
      ]}
    />
  );
}

function HomeSkeleton() {
  const colors = useThemeColors();
  const headerHeight = useHeaderHeight();

  return (
    <RNView style={[styles.container, { backgroundColor: colors.background }]}>
      <RNView style={[styles.content, { paddingTop: headerHeight + spacing[4] }]}>
        {/* Header skeleton */}
        <RNView style={styles.header}>
          <SkeletonBox width={200} height={28} rounded="md" />
          <SkeletonBox width={260} height={18} rounded="md" style={{ marginTop: spacing[2] }} />
        </RNView>

        {/* Stats skeleton */}
        <RNView style={styles.section}>
          <SkeletonBox width={100} height={20} rounded="md" style={{ marginBottom: spacing[3] }} />
          <RNView style={styles.statsRow}>
            {[1, 2, 3].map(i => (
              <SkeletonBox
                key={i}
                height={120}
                style={{ flex: 1 }}
                rounded="lg"
              />
            ))}
          </RNView>
        </RNView>

        {/* Activity skeleton */}
        <RNView style={styles.section}>
          <SkeletonBox width={130} height={20} rounded="md" style={{ marginBottom: spacing[3] }} />
          {[1, 2, 3].map(i => (
            <SkeletonBox
              key={i}
              height={76}
              rounded="lg"
              style={{ marginBottom: spacing[2.5] }}
            />
          ))}
        </RNView>
      </RNView>
    </RNView>
  );
}

// ============================================================================
// Interactive Components
// ============================================================================

interface StatCardProps {
  value: number;
  label: string;
  icon: 'users' | 'gift' | 'hand-paper-o';
  color: string;
  delay: number;
  onPress: () => void;
  reducedMotion: boolean;
}

function StatCard({ value, label, icon, color, delay, onPress, reducedMotion }: StatCardProps) {
  const colors = useThemeColors();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const enteringAnimation = reducedMotion ? undefined : FadeInUp.delay(delay).springify();

  return (
    <Animated.View
      entering={enteringAnimation}
      style={[styles.statCardWrapper, animatedStyle]}
    >
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${value} ${label}. Tap to view details.`}
      >
        <LinearGradient
          colors={[`${color}15`, `${color}08`]}
          style={[styles.statCard, { borderColor: `${color}25` }]}
        >
          <RNView style={[styles.statIconContainer, { backgroundColor: `${color}20` }]}>
            <Icon name={icon} customColor={color} size="md" />
          </RNView>
          <Text variant="h3">{value}</Text>
          <Text variant="overline" color="muted">{label}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

interface NotificationBannerProps {
  unreadCount: number;
  onPress: () => void;
  reducedMotion: boolean;
}

function NotificationBanner({ unreadCount, onPress, reducedMotion }: NotificationBannerProps) {
  const colorScheme = useColorScheme();
  const colors = useThemeColors();
  const scale = useSharedValue(1);
  const bellScale = useSharedValue(1);

  // Pulse animation for bell icon
  useEffect(() => {
    if (!reducedMotion) {
      bellScale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 500 }),
          withTiming(1, { duration: 500 })
        ),
        -1,
        true
      );
    }
  }, [reducedMotion, bellScale]);

  const bellAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bellScale.value }],
  }));

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const enteringAnimation = reducedMotion ? undefined : FadeInDown.delay(200).springify();

  return (
    <Animated.View entering={enteringAnimation} style={containerAnimatedStyle}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}. Tap to view.`}
      >
        <BlurView
          intensity={80}
          tint={colorScheme === 'dark' ? 'dark' : 'light'}
          style={[styles.notificationBanner, { borderColor: colors.primary + '30' }]}
        >
          <Animated.View style={[styles.notificationIcon, { backgroundColor: colors.primary }, bellAnimatedStyle]}>
            <Icon name="bell" size="sm" customColor="#fff" />
          </Animated.View>
          <Text variant="body" style={{ flex: 1, color: colors.primary }}>
            You have {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
          </Text>
          <Icon name="chevron-right" size="xs" customColor={colors.primary} />
        </BlurView>
      </Pressable>
    </Animated.View>
  );
}

interface PinCardProps {
  pin: { id: string; path: string; title: string };
  index: number;
  onPress: () => void;
  reducedMotion: boolean;
}

function PinCard({ pin, index, onPress, reducedMotion }: PinCardProps) {
  const colors = useThemeColors();
  const scale = useSharedValue(1);
  const icon = getPinIcon(pin.path);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const enteringAnimation = reducedMotion ? undefined : FadeInRight.delay(index * 50).springify();

  return (
    <Animated.View entering={enteringAnimation} style={animatedStyle}>
      <Pressable
        style={[styles.pinCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Pinned: ${pin.title}. Tap to open.`}
      >
        <RNView style={[styles.pinIcon, { backgroundColor: icon.color + '15' }]}>
          <Icon name={icon.name} customColor={icon.color} size="sm" />
        </RNView>
        <Text variant="bodySm" numberOfLines={1} style={styles.pinTitle}>
          {pin.title}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

interface ActivityCardProps {
  activity: {
    id: string;
    type: string;
    actor: { displayName?: string | null; avatarUrl?: string | null };
    action: string;
    target: string;
    groupName: string;
    createdAt: string;
    itemId?: string | null;
    wishlistId?: string | null;
  };
  index: number;
  onPress: () => void;
  reducedMotion: boolean;
}

function ActivityCard({ activity, index, onPress, reducedMotion }: ActivityCardProps) {
  const colors = useThemeColors();
  const scale = useSharedValue(1);
  const config = getActivityConfig(activity.type);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const enteringAnimation = reducedMotion ? undefined : FadeInLeft.delay(index * 80).springify();

  return (
    <Animated.View entering={enteringAnimation} style={animatedStyle}>
      <Pressable
        style={[styles.activityCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${activity.actor.displayName || 'Someone'} ${activity.action} ${activity.target} in ${activity.groupName}, ${formatTimeAgo(activity.createdAt)}`}
      >
        {/* Color-coded left border */}
        <RNView style={[styles.activityBorder, { backgroundColor: config.color }]} />

        <Avatar
          source={activity.actor.avatarUrl ?? undefined}
          name={activity.actor.displayName ?? undefined}
          size="md"
        />
        <RNView style={styles.activityContent}>
          <Text variant="bodySm" numberOfLines={2}>
            <Text variant="bodySm" weight="semibold">
              {activity.actor.displayName || 'Someone'}
            </Text>
            {' '}{activity.action}{' '}
            <Text variant="bodySm" weight="medium">
              {activity.target}
            </Text>
          </Text>
          <RNView style={styles.activityMeta}>
            <Text variant="caption" color="muted">{activity.groupName}</Text>
            <Text variant="caption" color="muted">{formatTimeAgo(activity.createdAt)}</Text>
          </RNView>
        </RNView>
        <RNView style={[styles.activityIconBadge, { backgroundColor: config.color + '15' }]}>
          <Icon name={config.icon} customColor={config.color} size="xs" />
        </RNView>
      </Pressable>
    </Animated.View>
  );
}

interface FABProps {
  reducedMotion: boolean;
  bottomInset?: number;
}

function FAB({ reducedMotion, bottomInset = 0 }: FABProps) {
  const [expanded, setExpanded] = useState(false);
  const colorScheme = useColorScheme();
  const colors = useThemeColors();
  const rotation = useSharedValue(0);
  const menuOpacity = useSharedValue(0);
  const menuScale = useSharedValue(0.8);

  const toggleExpanded = () => {
    const newExpanded = !expanded;
    setExpanded(newExpanded);

    if (reducedMotion) {
      rotation.value = newExpanded ? 45 : 0;
      menuOpacity.value = newExpanded ? 1 : 0;
      menuScale.value = newExpanded ? 1 : 0.8;
    } else {
      rotation.value = withSpring(newExpanded ? 45 : 0);
      menuOpacity.value = withSpring(newExpanded ? 1 : 0);
      menuScale.value = withSpring(newExpanded ? 1 : 0.8);
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const rotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const menuStyle = useAnimatedStyle(() => ({
    opacity: menuOpacity.value,
    transform: [{ scale: menuScale.value }],
  }));

  const handleAction = (action: 'wishlist' | 'group') => {
    setExpanded(false);
    rotation.value = withSpring(0);
    menuOpacity.value = withSpring(0);
    menuScale.value = withSpring(0.8);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (action === 'wishlist') {
      router.push('/create-wishlist');
    } else {
      router.push('/join-group');
    }
  };

  // Tab bar is ~49pt + safe area
  const fabBottom = bottomInset + 100;

  return (
    <RNView style={[styles.fabContainer, { bottom: fabBottom }]} pointerEvents="box-none">
      {expanded && (
        <Pressable
          style={styles.fabBackdrop}
          onPress={toggleExpanded}
          accessibilityLabel="Close menu"
        />
      )}

      <Animated.View style={[styles.fabMenu, menuStyle]} pointerEvents={expanded ? 'auto' : 'none'}>
        <BlurView
          intensity={90}
          tint={colorScheme === 'dark' ? 'dark' : 'light'}
          style={[styles.fabMenuContent, { borderColor: colors.border }]}
        >
          <Pressable
            style={styles.fabAction}
            onPress={() => handleAction('wishlist')}
            accessibilityRole="button"
            accessibilityLabel="Create new wishlist"
          >
            <RNView style={[styles.fabActionIcon, { backgroundColor: colors.primary }]}>
              <Icon name="gift" customColor="#fff" size="sm" />
            </RNView>
            <Text variant="body" weight="medium">New Wishlist</Text>
          </Pressable>

          <RNView style={[styles.fabDivider, { backgroundColor: colors.border }]} />

          <Pressable
            style={styles.fabAction}
            onPress={() => handleAction('group')}
            accessibilityRole="button"
            accessibilityLabel="Join a group"
          >
            <RNView style={[styles.fabActionIcon, { backgroundColor: '#06b6d4' }]}>
              <Icon name="sign-in" customColor="#fff" size="sm" />
            </RNView>
            <Text variant="body" weight="medium">Join Group</Text>
          </Pressable>
        </BlurView>
      </Animated.View>

      <Pressable
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={toggleExpanded}
        accessibilityRole="button"
        accessibilityLabel={expanded ? 'Close quick actions' : 'Open quick actions'}
      >
        <Animated.View style={rotationStyle}>
          <Icon name="plus" size="lg" customColor="#fff" />
        </Animated.View>
      </Pressable>
    </RNView>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function HomeScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colors = useThemeColors();
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  // Queries
  const groupsQuery = trpc.group.list.useQuery(undefined, { enabled: !!user });
  const wishlistsQuery = trpc.wishlist.listByUser.useQuery({}, { enabled: !!user });
  const activityQuery = trpc.notification.getCrossGroupActivity.useQuery(
    { limit: 5 },
    { enabled: !!user }
  );
  const unreadQuery = trpc.notification.getUnreadCount.useQuery(undefined, { enabled: !!user });
  const dibsCountQuery = trpc.dib.getActiveDibsCount.useQuery(undefined, { enabled: !!user });
  const pinsQuery = trpc.pin.list.useQuery(undefined, { enabled: !!user });

  const isLoading = !groupsQuery.data && groupsQuery.isLoading;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Promise.all([
      groupsQuery.refetch(),
      wishlistsQuery.refetch(),
      activityQuery.refetch(),
      unreadQuery.refetch(),
      dibsCountQuery.refetch(),
      pinsQuery.refetch(),
    ]);
    setRefreshing(false);
  }, [groupsQuery, wishlistsQuery, activityQuery, unreadQuery, dibsCountQuery, pinsQuery]);

  const activities = useMemo(() => activityQuery.data?.activities ?? [], [activityQuery.data]);
  const unreadCount = unreadQuery.data?.count ?? 0;
  const dibsCount = dibsCountQuery.data?.count ?? 0;
  const pins = useMemo(() => pinsQuery.data ?? [], [pinsQuery.data]);
  const firstName = user?.name?.split(' ')[0] ?? '';

  // Greeting animation
  const headerEntering = reducedMotion ? undefined : FadeInDown.delay(100).springify();

  if (isLoading) {
    return <HomeSkeleton />;
  }

  return (
    <RNView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            // headerHeight includes status bar + navigation header for transparent headers
            paddingTop: headerHeight + spacing[4],
            // Account for tab bar (~60pt) + safe area + extra space for FAB
            paddingBottom: insets.bottom + 60 + spacing[24],
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header with time-based greeting */}
        <Animated.View entering={headerEntering} style={styles.header}>
          <Text variant="h2">
            {getGreeting()}{firstName ? `, ${firstName}` : ''}!
          </Text>
          <Text variant="body" color="muted">
            Here's what's happening with your wishlists
          </Text>
        </Animated.View>

        {/* Notification Banner */}
        {unreadCount > 0 && (
          <RNView style={styles.bannerContainer}>
            <NotificationBanner
              unreadCount={unreadCount}
              onPress={() => router.push('/notifications')}
              reducedMotion={!!reducedMotion}
            />
          </RNView>
        )}

        {/* Pinned Pages */}
        {pins.length > 0 && (
          <RNView style={styles.section}>
            <Animated.View entering={reducedMotion ? undefined : FadeInDown.delay(150)}>
              <Text variant="h5" style={styles.sectionTitle}>Pinned</Text>
            </Animated.View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pinsScroll}
            >
              {pins.map((pin, index) => (
                <PinCard
                  key={pin.id}
                  pin={pin}
                  index={index}
                  onPress={() => router.push(pin.path as any)}
                  reducedMotion={!!reducedMotion}
                />
              ))}
            </ScrollView>
          </RNView>
        )}

        {/* Quick Stats */}
        <RNView style={styles.section}>
          <Animated.View entering={reducedMotion ? undefined : FadeInDown.delay(200)}>
            <Text variant="h5" style={styles.sectionTitle}>Quick Stats</Text>
          </Animated.View>
          <RNView style={styles.statsRow}>
            <StatCard
              value={groupsQuery.data?.length ?? 0}
              label="Groups"
              icon="users"
              color={colors.primary}
              delay={250}
              onPress={() => router.push('/(tabs)/groups')}
              reducedMotion={!!reducedMotion}
            />
            <StatCard
              value={wishlistsQuery.data?.length ?? 0}
              label="Wishlists"
              icon="gift"
              color="#f59e0b"
              delay={300}
              onPress={() => router.push('/(tabs)/wishlists')}
              reducedMotion={!!reducedMotion}
            />
            <StatCard
              value={dibsCount}
              label="My Dibs"
              icon="hand-paper-o"
              color="#22c55e"
              delay={350}
              onPress={() => router.push('/(tabs)/dibs')}
              reducedMotion={!!reducedMotion}
            />
          </RNView>
        </RNView>

        {/* Recent Activity */}
        <RNView style={styles.section}>
          <RNView style={styles.sectionHeader}>
            <Animated.View entering={reducedMotion ? undefined : FadeInDown.delay(400)}>
              <Text variant="h5">Recent Activity</Text>
            </Animated.View>
            {activities.length > 0 && (
              <Pressable
                onPress={() => router.push('/notifications')}
                accessibilityRole="button"
                accessibilityLabel="See all notifications"
              >
                <Text variant="label" color="primary">See All</Text>
              </Pressable>
            )}
          </RNView>

          {activities.length === 0 ? (
            <Animated.View entering={reducedMotion ? undefined : FadeInUp.delay(450)}>
              <EmptyState
                icon={<Icon name="clock-o" size="xl" color="muted" />}
                title="No Recent Activity"
                description="Activity from your groups will appear here"
                compact
              />
            </Animated.View>
          ) : (
            <RNView style={styles.activityList}>
              {activities.map((activity, index) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  index={index}
                  onPress={() => {
                    if (activity.itemId) {
                      const groupId = (activity as any).groupId;
                      const itemUrl = groupId
                        ? `/item/${activity.itemId}?groupId=${groupId}`
                        : `/item/${activity.itemId}`;
                      router.push(itemUrl as any);
                    } else if (activity.wishlistId) {
                      router.push(`/wishlist/${activity.wishlistId}`);
                    }
                  }}
                  reducedMotion={!!reducedMotion}
                />
              ))}
            </RNView>
          )}
        </RNView>

      </ScrollView>

      {/* Floating Action Button */}
      <FAB reducedMotion={!!reducedMotion} bottomInset={insets.bottom} />
    </RNView>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing[4],
  },
  header: {
    marginBottom: spacing[6],
    gap: spacing[1],
  },
  bannerContainer: {
    marginBottom: spacing[6],
  },
  notificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    gap: spacing[3],
    borderWidth: 1,
    overflow: 'hidden',
    ...shadows.sm,
  },
  notificationIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: spacing[7],
  },
  sectionTitle: {
    marginBottom: spacing[3],
    marginLeft: spacing[0.5],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
    paddingHorizontal: spacing[0.5],
  },
  pinsScroll: {
    gap: spacing[3],
    paddingRight: spacing[4],
  },
  pinCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    minWidth: 140,
    gap: spacing[2.5],
    ...shadows.sm,
  },
  pinIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinTitle: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  statCardWrapper: {
    flex: 1,
  },
  statCard: {
    padding: spacing[4],
    paddingVertical: spacing[5],
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    borderWidth: 1,
    gap: spacing[2],
    ...shadows.sm,
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityList: {
    gap: spacing[2.5],
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
    paddingLeft: spacing[1],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[3],
    overflow: 'hidden',
    ...shadows.sm,
  },
  activityBorder: {
    width: 3,
    height: '100%',
    borderRadius: 2,
    marginRight: spacing[1],
  },
  activityContent: {
    flex: 1,
    gap: spacing[1],
  },
  activityMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  activityIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabContainer: {
    position: 'absolute',
    right: spacing[4],
    alignItems: 'flex-end',
  },
  fabBackdrop: {
    position: 'absolute',
    top: -1000,
    left: -1000,
    right: -100,
    bottom: -100,
  },
  fabMenu: {
    position: 'absolute',
    bottom: 64,
    right: 0,
  },
  fabMenuContent: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    minWidth: 180,
    ...shadows.lg,
  },
  fabAction: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    gap: spacing[3],
  },
  fabActionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabDivider: {
    height: 1,
    marginHorizontal: spacing[3],
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.lg,
  },
});
