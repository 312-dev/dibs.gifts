/**
 * Loading Component - Loading indicators
 *
 * Various loading states including spinners, skeletons, and overlays.
 */

import React from 'react';
import {
  View,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  Animated,
  Easing,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { spacing, borderRadius } from '@dibgifts/shared';

// Loading sizes
export type LoadingSize = 'sm' | 'md' | 'lg';

export interface LoadingProps {
  /** Size of the spinner */
  size?: LoadingSize;
  /** Custom color */
  color?: string;
  /** Loading text */
  text?: string;
  /** Full screen overlay */
  overlay?: boolean;
  /** Center in container */
  center?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

const sizeMap = {
  sm: 'small' as const,
  md: 'small' as const,
  lg: 'large' as const,
};

export function Loading({
  size = 'md',
  color,
  text,
  overlay = false,
  center = false,
  style,
}: LoadingProps) {
  const colors = useThemeColors();
  const spinnerColor = color || colors.primary;

  const content = (
    <View style={[styles.content, style]}>
      <ActivityIndicator size={sizeMap[size]} color={spinnerColor} />
      {text && (
        <Text variant="bodySm" color="muted" style={styles.text}>
          {text}
        </Text>
      )}
    </View>
  );

  if (overlay) {
    return (
      <View style={[styles.overlay, { backgroundColor: colors.background + 'E6' }]}>
        {content}
      </View>
    );
  }

  if (center) {
    return <View style={styles.center}>{content}</View>;
  }

  return content;
}

// Skeleton loading placeholder
export interface SkeletonProps {
  /** Width of skeleton */
  width?: number | string;
  /** Height of skeleton */
  height?: number;
  /** Border radius */
  radius?: number;
  /** Circle shape */
  circle?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function Skeleton({
  width = '100%',
  height = 16,
  radius = borderRadius.DEFAULT,
  circle = false,
  style,
}: SkeletonProps) {
  const colors = useThemeColors();
  const animatedValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [animatedValue]);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const size = circle ? height : undefined;

  return (
    <Animated.View
      style={[
        {
          width: size || width as number | `${number}%` | 'auto',
          height: height,
          backgroundColor: colors.base300,
          borderRadius: circle ? height / 2 : radius,
          opacity,
        },
        style,
      ]}
    />
  );
}

// Skeleton group for common patterns
export interface SkeletonGroupProps {
  /** Number of lines */
  lines?: number;
  /** Line height */
  lineHeight?: number;
  /** Gap between lines */
  gap?: number;
  /** Show avatar */
  avatar?: boolean;
  /** Avatar size */
  avatarSize?: number;
}

export function SkeletonGroup({
  lines = 3,
  lineHeight = 14,
  gap = spacing[2],
  avatar = false,
  avatarSize = 40,
}: SkeletonGroupProps) {
  return (
    <View style={styles.skeletonGroup}>
      {avatar && (
        <Skeleton circle height={avatarSize} style={{ marginRight: spacing[3] }} />
      )}
      <View style={styles.skeletonLines}>
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton
            key={i}
            height={lineHeight}
            width={i === lines - 1 ? '60%' : '100%'}
            style={{ marginBottom: i < lines - 1 ? gap : 0 }}
          />
        ))}
      </View>
    </View>
  );
}

// Full page loading
export function PageLoading({ text = 'Loading...' }: { text?: string }) {
  return <Loading size="lg" text={text} center style={styles.pageLoading} />;
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    marginTop: spacing[2],
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  skeletonLines: {
    flex: 1,
  },
  pageLoading: {
    padding: spacing[8],
  },
});

export default Loading;
