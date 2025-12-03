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
import { spacing } from '@dibgifts/shared';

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
  return (
    <EmptyState
      title="No items yet"
      description="Add items to your wishlist to get started"
      action={onAddItem ? { label: 'Add First Item', onPress: onAddItem } : undefined}
    />
  );
}

export function EmptyGroups({ onCreateGroup }: { onCreateGroup?: () => void }) {
  return (
    <EmptyState
      title="No groups yet"
      description="Create or join a group to share wishlists with family and friends"
      action={onCreateGroup ? { label: 'Create Group', onPress: onCreateGroup } : undefined}
    />
  );
}

export function EmptyNotifications() {
  return (
    <EmptyState
      title="All caught up!"
      description="You have no new notifications"
      compact
    />
  );
}

export function EmptySearch({ query }: { query: string }) {
  return (
    <EmptyState
      title="No results found"
      description={`We couldn't find anything matching "${query}"`}
      compact
    />
  );
}

export function EmptyDibs() {
  return (
    <EmptyState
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
  return (
    <EmptyState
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
    padding: spacing[8],
  },
  compact: {
    padding: spacing[4],
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
  },
  iconCompact: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginBottom: spacing[3],
  },
  title: {
    marginBottom: spacing[2],
  },
  description: {
    maxWidth: 280,
    marginBottom: spacing[4],
  },
  actions: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing[2],
  },
  actionsCompact: {
    flexDirection: 'row',
    gap: spacing[3],
  },
});

export default EmptyState;
