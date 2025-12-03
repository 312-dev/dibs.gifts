/**
 * Card Component - Themed card container with sub-components
 *
 * A flexible card component matching the web app design system.
 * Includes Card, CardHeader, CardBody, CardFooter sub-components.
 */

import React from 'react';
import {
  View,
  ViewProps,
  StyleSheet,
  ViewStyle,
  Pressable,
  PressableProps,
  Image,
  ImageSourcePropType,
  ImageStyle,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

// Card variants
export type CardVariant = 'default' | 'bordered' | 'elevated' | 'ghost' | 'compact';

export interface CardProps extends ViewProps {
  /** Visual variant */
  variant?: CardVariant;
  /** Pressable card (for navigation) */
  pressable?: boolean;
  /** onPress handler for pressable cards */
  onPress?: () => void;
  /** Full width card */
  fullWidth?: boolean;
  /** Custom padding */
  padding?: keyof typeof spacing;
  /** No padding */
  noPadding?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
  /** Children */
  children?: React.ReactNode;
}

export function Card({
  variant = 'default',
  pressable = false,
  onPress,
  fullWidth = false,
  padding,
  noPadding = false,
  style,
  children,
  ...props
}: CardProps) {
  const colors = useThemeColors();

  // Get variant styles
  const getVariantStyles = (pressed?: boolean): ViewStyle => {
    const baseStyle: ViewStyle = {
      backgroundColor: colors.card,
      borderRadius: borderRadius.md,
    };

    switch (variant) {
      case 'bordered':
        return {
          ...baseStyle,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        };

      case 'elevated':
        return {
          ...baseStyle,
          ...shadows.md,
        };

      case 'ghost':
        return {
          backgroundColor: 'transparent',
          borderRadius: borderRadius.md,
        };

      case 'compact':
        return {
          ...baseStyle,
          borderRadius: borderRadius.DEFAULT,
        };

      default:
        return {
          ...baseStyle,
          ...shadows.sm,
        };
    }
  };

  const containerStyle: ViewStyle = {
    ...getVariantStyles(),
    ...(fullWidth && { width: '100%' }),
  };

  const content = (
    <View
      style={[
        styles.container,
        containerStyle,
        !noPadding && { padding: padding ? spacing[padding] : spacing[4] },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );

  if (pressable && onPress) {
    return (
      <Pressable onPress={onPress}>
        {({ pressed }) => (
          <View
            style={[
              styles.container,
              getVariantStyles(pressed),
              !noPadding && { padding: padding ? spacing[padding] : spacing[4] },
              pressed && { opacity: 0.9 },
              style,
            ]}
          >
            {children}
          </View>
        )}
      </Pressable>
    );
  }

  return content;
}

// Card Header
export interface CardHeaderProps extends ViewProps {
  /** Title text */
  title?: string;
  /** Subtitle text */
  subtitle?: string;
  /** Right-side action component */
  action?: React.ReactNode;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
  /** Children (overrides title/subtitle) */
  children?: React.ReactNode;
}

export function CardHeader({
  title,
  subtitle,
  action,
  style,
  children,
  ...props
}: CardHeaderProps) {
  const colors = useThemeColors();

  if (children) {
    return (
      <View style={[styles.header, style]} {...props}>
        {children}
      </View>
    );
  }

  return (
    <View style={[styles.header, styles.headerRow, style]} {...props}>
      <View style={styles.headerContent}>
        {title && (
          <Text variant="h5" numberOfLines={1}>
            {title}
          </Text>
        )}
        {subtitle && (
          <Text variant="bodySm" color="muted" numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {action && <View style={styles.headerAction}>{action}</View>}
    </View>
  );
}

// Card Body
export interface CardBodyProps extends ViewProps {
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
  /** Children */
  children?: React.ReactNode;
}

export function CardBody({ style, children, ...props }: CardBodyProps) {
  return (
    <View style={[styles.body, style]} {...props}>
      {children}
    </View>
  );
}

// Card Footer
export interface CardFooterProps extends ViewProps {
  /** Align items to the end */
  alignEnd?: boolean;
  /** Space between children */
  spaceBetween?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
  /** Children */
  children?: React.ReactNode;
}

export function CardFooter({
  alignEnd = false,
  spaceBetween = false,
  style,
  children,
  ...props
}: CardFooterProps) {
  return (
    <View
      style={[
        styles.footer,
        alignEnd && styles.footerEnd,
        spaceBetween && styles.footerSpaceBetween,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

// Card Image
export interface CardImageProps {
  /** Image source */
  source: ImageSourcePropType;
  /** Image height */
  height?: number;
  /** Position at top of card */
  top?: boolean;
  /** Position at bottom of card */
  bottom?: boolean;
  /** Custom styles */
  style?: ImageStyle | ImageStyle[];
}

export function CardImage({
  source,
  height = 160,
  top = false,
  bottom = false,
  style,
}: CardImageProps) {
  return (
    <Image
      source={source}
      style={[
        styles.image,
        { height },
        top && styles.imageTop,
        bottom && styles.imageBottom,
        style,
      ]}
      resizeMode="cover"
    />
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  header: {
    marginBottom: spacing[3],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerContent: {
    flex: 1,
    marginRight: spacing[2],
  },
  headerAction: {
    flexShrink: 0,
  },
  body: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[3],
    gap: spacing[2],
  },
  footerEnd: {
    justifyContent: 'flex-end',
  },
  footerSpaceBetween: {
    justifyContent: 'space-between',
  },
  image: {
    width: '100%',
  },
  imageTop: {
    borderTopLeftRadius: borderRadius.md,
    borderTopRightRadius: borderRadius.md,
    marginBottom: spacing[3],
  },
  imageBottom: {
    borderBottomLeftRadius: borderRadius.md,
    borderBottomRightRadius: borderRadius.md,
    marginTop: spacing[3],
  },
});

// Compound export
Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;
Card.Image = CardImage;

export default Card;
