/**
 * Icon Component - Themed icon wrapper
 *
 * Wrapper for icons with theme-aware colors and sizes.
 * Uses FontAwesome icons (matching existing app setup).
 */

import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useThemeColors } from '@/hooks/useThemeColors';
import { componentSizes } from '@dibgifts/shared';

// Icon sizes
export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

// Icon colors
export type IconColor =
  | 'default'
  | 'muted'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

export interface IconProps {
  /** FontAwesome icon name */
  name: React.ComponentProps<typeof FontAwesome>['name'];
  /** Size variant */
  size?: IconSize;
  /** Color variant */
  color?: IconColor;
  /** Custom color override */
  customColor?: string;
  /** Custom size in pixels */
  customSize?: number;
  /** Container style */
  style?: ViewStyle | ViewStyle[];
}

export function Icon({
  name,
  size = 'md',
  color = 'default',
  customColor,
  customSize,
  style,
}: IconProps) {
  const colors = useThemeColors();

  const getIconSize = (): number => {
    if (customSize) return customSize;
    return componentSizes.icon[size];
  };

  const getIconColor = (): string => {
    if (customColor) return customColor;

    switch (color) {
      case 'muted':
        return colors.textMuted;
      case 'primary':
        return colors.primary;
      case 'secondary':
        return colors.secondary;
      case 'accent':
        return colors.accent;
      case 'success':
        return colors.success;
      case 'warning':
        return colors.warning;
      case 'error':
        return colors.error;
      case 'info':
        return colors.info;
      default:
        return colors.text;
    }
  };

  return (
    <View style={[styles.iconWrapper, style]}>
      <FontAwesome
        name={name}
        size={getIconSize()}
        color={getIconColor()}
      />
    </View>
  );
}

// Icon button (circular icon container)
export interface IconContainerProps extends IconProps {
  /** Background variant */
  variant?: 'filled' | 'outline' | 'ghost';
  /** Container size multiplier */
  containerScale?: number;
}

export function IconContainer({
  variant = 'ghost',
  containerScale = 2,
  ...iconProps
}: IconContainerProps) {
  const colors = useThemeColors();
  const iconSize = componentSizes.icon[iconProps.size || 'md'];
  const containerSize = iconSize * containerScale;

  const getContainerStyle = (): ViewStyle => {
    switch (variant) {
      case 'filled':
        return {
          backgroundColor: colors.primary,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: colors.border,
        };
      default:
        return {
          backgroundColor: colors.base200,
        };
    }
  };

  return (
    <View
      style={[
        styles.iconContainer,
        {
          width: containerSize,
          height: containerSize,
          borderRadius: containerSize / 2,
        },
        getContainerStyle(),
      ]}
    >
      <Icon
        {...iconProps}
        color={variant === 'filled' ? 'default' : iconProps.color}
        customColor={variant === 'filled' ? colors.primaryContent : iconProps.customColor}
      />
    </View>
  );
}

// Common icon shortcuts
export const Icons = {
  // Navigation
  home: (props: Partial<IconProps>) => <Icon name="home" {...props} />,
  back: (props: Partial<IconProps>) => <Icon name="chevron-left" {...props} />,
  forward: (props: Partial<IconProps>) => <Icon name="chevron-right" {...props} />,
  close: (props: Partial<IconProps>) => <Icon name="times" {...props} />,
  menu: (props: Partial<IconProps>) => <Icon name="bars" {...props} />,

  // Actions
  add: (props: Partial<IconProps>) => <Icon name="plus" {...props} />,
  edit: (props: Partial<IconProps>) => <Icon name="pencil" {...props} />,
  delete: (props: Partial<IconProps>) => <Icon name="trash" {...props} />,
  save: (props: Partial<IconProps>) => <Icon name="check" {...props} />,
  share: (props: Partial<IconProps>) => <Icon name="share" {...props} />,
  search: (props: Partial<IconProps>) => <Icon name="search" {...props} />,

  // Status
  check: (props: Partial<IconProps>) => <Icon name="check" {...props} />,
  checkCircle: (props: Partial<IconProps>) => <Icon name="check-circle" {...props} />,
  warning: (props: Partial<IconProps>) => <Icon name="exclamation-triangle" {...props} />,
  error: (props: Partial<IconProps>) => <Icon name="times-circle" {...props} />,
  info: (props: Partial<IconProps>) => <Icon name="info-circle" {...props} />,

  // Features
  gift: (props: Partial<IconProps>) => <Icon name="gift" {...props} />,
  wishlist: (props: Partial<IconProps>) => <Icon name="list" {...props} />,
  group: (props: Partial<IconProps>) => <Icon name="users" {...props} />,
  user: (props: Partial<IconProps>) => <Icon name="user" {...props} />,
  heart: (props: Partial<IconProps>) => <Icon name="heart" {...props} />,
  star: (props: Partial<IconProps>) => <Icon name="star" {...props} />,
  calendar: (props: Partial<IconProps>) => <Icon name="calendar" {...props} />,
  bell: (props: Partial<IconProps>) => <Icon name="bell" {...props} />,
  settings: (props: Partial<IconProps>) => <Icon name="cog" {...props} />,
  link: (props: Partial<IconProps>) => <Icon name="link" {...props} />,
  money: (props: Partial<IconProps>) => <Icon name="money" {...props} />,
  tag: (props: Partial<IconProps>) => <Icon name="tag" {...props} />,
  comment: (props: Partial<IconProps>) => <Icon name="comment" {...props} />,
};

const styles = StyleSheet.create({
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Icon;
