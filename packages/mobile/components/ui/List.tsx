/**
 * List Component - List items and groups
 *
 * Standardized list components for displaying data.
 */

import React from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  ViewStyle,
  FlatList,
  FlatListProps,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { Avatar, AvatarSize } from './Avatar';
import { Badge, BadgeVariant } from './Badge';
import { Divider } from './Divider';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';
import { Icon } from './Icon';

// List Item
export interface ListItemProps {
  /** Title text */
  title: string;
  /** Subtitle/description */
  subtitle?: string;
  /** Left element (icon, avatar, etc.) */
  left?: React.ReactNode;
  /** Right element (icon, badge, etc.) */
  right?: React.ReactNode;
  /** Press handler */
  onPress?: () => void;
  /** Long press handler */
  onLongPress?: () => void;
  /** Disabled state */
  disabled?: boolean;
  /** Show chevron */
  chevron?: boolean;
  /** Destructive style */
  destructive?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function ListItem({
  title,
  subtitle,
  left,
  right,
  onPress,
  onLongPress,
  disabled = false,
  chevron = false,
  destructive = false,
  style,
}: ListItemProps) {
  const colors = useThemeColors();

  const content = (
    <View style={[styles.listItem, style]}>
      {left && <View style={styles.listItemLeft}>{left}</View>}

      <View style={styles.listItemContent}>
        <Text
          variant="body"
          color={destructive ? 'error' : disabled ? 'disabled' : 'default'}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle && (
          <Text variant="bodySm" color="muted" numberOfLines={2}>
            {subtitle}
          </Text>
        )}
      </View>

      {right && <View style={styles.listItemRight}>{right}</View>}

      {chevron && (
        <Icon name="chevron-right" size="xs" color="muted" style={styles.chevron} />
      )}
    </View>
  );

  if (onPress || onLongPress) {
    return (
      <Pressable
        onPress={disabled ? undefined : onPress}
        onLongPress={disabled ? undefined : onLongPress}
        disabled={disabled}
        style={({ pressed }) => [
          { backgroundColor: pressed ? colors.base200 : 'transparent' },
          disabled && { opacity: 0.5 },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

// List Item with Avatar
export interface ListItemAvatarProps extends Omit<ListItemProps, 'left'> {
  /** Avatar image source */
  avatarSource?: string;
  /** Avatar name for initials */
  avatarName?: string;
  /** Avatar size */
  avatarSize?: AvatarSize;
}

export function ListItemAvatar({
  avatarSource,
  avatarName,
  avatarSize = 'md',
  ...props
}: ListItemAvatarProps) {
  return (
    <ListItem
      left={
        <Avatar
          source={avatarSource}
          name={avatarName}
          size={avatarSize}
        />
      }
      {...props}
    />
  );
}

// List Section Header
export interface ListSectionProps {
  /** Section title */
  title?: string;
  /** Section footer text */
  footer?: string;
  /** Children (list items) */
  children: React.ReactNode;
  /** Card style (with background) */
  card?: boolean;
  /** Dividers between items */
  dividers?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function ListSection({
  title,
  footer,
  children,
  card = true,
  dividers = true,
  style,
}: ListSectionProps) {
  const colors = useThemeColors();
  const childArray = React.Children.toArray(children);

  return (
    <View style={[styles.section, style]}>
      {title && (
        <Text variant="overline" color="muted" style={styles.sectionTitle}>
          {title}
        </Text>
      )}

      <View
        style={[
          styles.sectionContent,
          card && {
            backgroundColor: colors.surface,
            borderRadius: borderRadius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            overflow: 'hidden',
            ...shadows.sm,
          },
        ]}
      >
        {childArray.map((child, index) => (
          <React.Fragment key={index}>
            {child}
            {dividers && index < childArray.length - 1 && (
              <Divider style={styles.listDivider} />
            )}
          </React.Fragment>
        ))}
      </View>

      {footer && (
        <Text variant="caption" color="muted" style={styles.sectionFooter}>
          {footer}
        </Text>
      )}
    </View>
  );
}

// Simple List wrapper
export interface SimpleListProps<T> extends Omit<FlatListProps<T>, 'renderItem'> {
  /** Render item function */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Show dividers */
  dividers?: boolean;
  /** Empty state message */
  emptyMessage?: string;
}

export function SimpleList<T>({
  data,
  renderItem,
  dividers = true,
  emptyMessage = 'No items',
  ...props
}: SimpleListProps<T>) {
  const colors = useThemeColors();

  return (
    <FlatList
      data={data}
      renderItem={({ item, index }) => (
        <View>
          {renderItem(item, index)}
          {dividers && index < (data?.length || 0) - 1 && (
            <Divider style={styles.listDivider} />
          )}
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text color="muted">{emptyMessage}</Text>
        </View>
      }
      {...props}
    />
  );
}

// Menu List Item (for settings/navigation)
export interface MenuItemProps {
  /** Label */
  label: string;
  /** Description */
  description?: string;
  /** Left icon */
  icon?: React.ReactNode;
  /** Value to display on right */
  value?: string;
  /** Badge variant */
  badge?: string;
  /** Badge color */
  badgeVariant?: BadgeVariant;
  /** Press handler */
  onPress?: () => void;
  /** Destructive style */
  destructive?: boolean;
}

export function MenuItem({
  label,
  description,
  icon,
  value,
  badge,
  badgeVariant = 'primary',
  onPress,
  destructive = false,
}: MenuItemProps) {
  return (
    <ListItem
      title={label}
      subtitle={description}
      left={icon}
      right={
        <View style={styles.menuRight}>
          {value && (
            <Text variant="bodySm" color="muted">
              {value}
            </Text>
          )}
          {badge && (
            <Badge variant={badgeVariant} size="sm">
              {badge}
            </Badge>
          )}
        </View>
      }
      onPress={onPress}
      chevron={!!onPress}
      destructive={destructive}
    />
  );
}

const styles = StyleSheet.create({
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3.5],
    paddingHorizontal: spacing[4],
    minHeight: 56,
  },
  listItemLeft: {
    marginRight: spacing[3],
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listItemContent: {
    flex: 1,
    gap: spacing[1],
  },
  listItemRight: {
    marginLeft: spacing[3],
  },
  chevron: {
    marginLeft: spacing[2],
  },
  section: {
    marginBottom: spacing[5],
  },
  sectionTitle: {
    paddingHorizontal: spacing[1],
    paddingBottom: spacing[2.5],
  },
  sectionContent: {},
  sectionFooter: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
  },
  listDivider: {
    marginLeft: spacing[14],
  },
  emptyState: {
    padding: spacing[8],
    alignItems: 'center',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
});

export default ListItem;
