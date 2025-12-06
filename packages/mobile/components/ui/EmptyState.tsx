/**
 * EmptyState Component - Empty content placeholder
 *
 * Displays when there's no content to show with optional actions.
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { Button, ButtonVariant } from './Button';
import { Icon } from './Icon';
import { spacing, borderRadius } from '@dibgifts/shared';

export interface EmptyStateAction {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
}

export interface EmptyStateProps {
  /** Icon or illustration */
  icon?: React.ReactNode;
  /** Main title */
  title: string;
  /** Description text */
  description?: string;
  /** Primary action button */
  action?: EmptyStateAction;
  /** Secondary action button */
  secondaryAction?: EmptyStateAction;
  /** Compact layout */
  compact?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  style,
}: EmptyStateProps) {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, compact && styles.compact, style]}>
      {icon && (
        <View
          style={[
            styles.iconContainer,
            compact && styles.iconCompact,
            { backgroundColor: colors.base200 },
          ]}
        >
          {icon}
        </View>
      )}

      <Text
        variant={compact ? 'h6' : 'h5'}
        center
        style={styles.title}
      >
        {title}
      </Text>

      {description && (
        <Text
          variant="bodySm"
          color="muted"
          center
          style={styles.description}
        >
          {description}
        </Text>
      )}

      {(action || secondaryAction) && (
        <View style={[styles.actions, compact && styles.actionsCompact]}>
          {action && (
            <Button
              variant={action.variant || 'primary'}
              onPress={action.onPress}
              size={compact ? 'sm' : 'md'}
            >
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              variant={secondaryAction.variant || 'ghost'}
              onPress={secondaryAction.onPress}
              size={compact ? 'sm' : 'md'}
            >
              {secondaryAction.label}
            </Button>
          )}
        </View>
      )}
    </View>
  );
}

// Specific empty states for common scenarios
export function EmptyWishlist({ onAddItem }: { onAddItem?: () => void }) {
  const colors = useThemeColors();
  return (
    <EmptyState
      icon={<Icon name="gift" size="xl" customColor={colors.primary} />}
      title="No wishlists yet"
      description="Create your first wishlist and start adding items you'd love to receive"
      action={onAddItem ? { label: 'Create Wishlist', onPress: onAddItem } : undefined}
    />
  );
}

export interface EmptyGroupsProps {
  onCreateGroup?: () => void;
  onJoinGroup?: () => void;
}

export function EmptyGroups({ onCreateGroup, onJoinGroup }: EmptyGroupsProps) {
  const colors = useThemeColors();
  return (
    <EmptyState
      icon={<Icon name="users" size="xl" customColor={colors.secondary} />}
      title="No groups yet"
      description="Create a group for your family, friends, or coworkers to start sharing wishlists"
      action={onCreateGroup ? { label: 'Create Group', onPress: onCreateGroup } : undefined}
      secondaryAction={onJoinGroup ? { label: 'Join with Code', onPress: onJoinGroup, variant: 'outline' } : undefined}
    />
  );
}

export function EmptyNotifications() {
  const colors = useThemeColors();
  return (
    <EmptyState
      icon={<Icon name="bell" size="lg" customColor={colors.success} />}
      title="All caught up!"
      description="You have no new notifications"
      compact
    />
  );
}

export function EmptySearch({ query }: { query: string }) {
  const colors = useThemeColors();
  return (
    <EmptyState
      icon={<Icon name="search" size="lg" customColor={colors.textMuted} />}
      title="No results found"
      description={`We couldn't find anything matching "${query}"`}
      compact
    />
  );
}

export function EmptyDibs() {
  const colors = useThemeColors();
  return (
    <EmptyState
      icon={<Icon name="hand-paper-o" size="xl" customColor="#22c55e" />}
      title="No dibs yet"
      description="When you claim items from others' wishlists, they'll appear here"
    />
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Please try again later',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  const colors = useThemeColors();
  return (
    <EmptyState
      icon={<Icon name="exclamation-circle" size="xl" customColor={colors.error} />}
      title={title}
      description={description}
      action={onRetry ? { label: 'Try Again', onPress: onRetry, variant: 'outline' } : undefined}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[10],
    paddingTop: spacing[12],
  },
  compact: {
    padding: spacing[6],
    paddingTop: spacing[8],
  },
  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[5],
  },
  iconCompact: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.lg,
    marginBottom: spacing[4],
  },
  title: {
    marginBottom: spacing[2],
  },
  description: {
    maxWidth: 300,
    marginBottom: spacing[5],
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing[3],
    marginTop: spacing[2],
  },
  actionsCompact: {
    flexDirection: 'row',
    gap: spacing[3],
  },
});

export default EmptyState;
