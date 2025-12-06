/**
 * GroupCard Component - Enhanced group list item
 *
 * A card displaying group information with animations, haptics,
 * and visual indicators for new activity and upcoming events.
 */

import React from 'react';
import { Pressable, View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInRight,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { Icon } from './Icon';
import { GroupAvatar } from './GroupAvatar';
import { RoleBadge, RoleType } from './RoleBadge';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

export interface GroupData {
  id: string;
  name: string;
  avatarUrl?: string | null;
  memberCount: number;
  newItemCount?: number;
  nextEvent?: {
    name: string;
    date: Date;
  } | null;
}

export interface GroupCardProps {
  /** Group data */
  group: GroupData;
  /** User's role in this group */
  role: RoleType;
  /** Animation delay index */
  index?: number;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
  /** Disable press animation */
  disableAnimation?: boolean;
  /** Custom press handler */
  onPress?: () => void;
}

/**
 * Calculate days until an event
 */
function getDaysUntil(date: Date): number {
  const now = new Date();
  const eventDate = new Date(date);
  const diffTime = eventDate.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Format event countdown text
 */
function formatEventCountdown(event: { name: string; date: Date }): string {
  const days = getDaysUntil(event.date);
  if (days < 0) return '';
  if (days === 0) return `🎉 ${event.name} is today!`;
  if (days === 1) return `🎉 ${event.name} tomorrow`;
  if (days <= 30) return `🎄 ${event.name} in ${days} days`;
  return '';
}

export function GroupCard({
  group,
  role,
  index = 0,
  style,
  disableAnimation = false,
  onPress,
}: GroupCardProps) {
  const colors = useThemeColors();
  const scale = useSharedValue(1);

  // Scale animation for press feedback - applied to the pressable wrapper
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (!disableAnimation) {
      scale.value = withSpring(0.98, { damping: 15, stiffness: 400 });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handlePressOut = () => {
    if (!disableAnimation) {
      scale.value = withSpring(1, { damping: 15, stiffness: 400 });
    }
  };

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push(`/group/${group.id}`);
    }
  };

  // Check for upcoming event (within 30 days)
  const eventText = group.nextEvent ? formatEventCountdown(group.nextEvent) : '';
  const hasNewItems = (group.newItemCount ?? 0) > 0;

  // Card content without animations - just layout
  const cardContent = (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <GroupAvatar
        name={group.name}
        image={group.avatarUrl}
        size="md"
      />

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            variant="body"
            weight="semibold"
            numberOfLines={1}
            style={styles.title}
          >
            {group.name}
          </Text>
          <RoleBadge role={role} />
        </View>

        <Text variant="caption" color="muted">
          {group.memberCount} member{group.memberCount !== 1 ? 's' : ''}
          {hasNewItems && (
            <Text variant="caption" style={{ color: colors.primary }}>
              {' · '}{group.newItemCount} new
            </Text>
          )}
        </Text>

        {eventText ? (
          <Text
            variant="caption"
            style={[styles.eventText, { color: colors.accent }]}
            numberOfLines={1}
          >
            {eventText}
          </Text>
        ) : null}
      </View>

      <Icon name="chevron-right" size="sm" color="muted" />
    </View>
  );

  const accessibilityLabel = `${group.name} group, ${role}, ${group.memberCount} members${hasNewItems ? `, ${group.newItemCount} new items` : ''}`;

  // Wrap with animated entrance if animation enabled
  if (!disableAnimation) {
    return (
      <Animated.View entering={FadeInRight.delay(index * 50).springify()}>
        <Pressable
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityHint="Double tap to open group"
        >
          <Animated.View style={scaleStyle}>
            {cardContent}
          </Animated.View>
        </Pressable>
      </Animated.View>
    );
  }

  // No animation version
  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Double tap to open group"
    >
      {cardContent}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[3],
    ...shadows.sm,
  },
  content: {
    flex: 1,
    gap: spacing[0.5],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  title: {
    flex: 1,
  },
  eventText: {
    marginTop: spacing[0.5],
  },
});

export default GroupCard;
