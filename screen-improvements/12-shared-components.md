# Shared Components Improvement Plan

## Current State Analysis

**Location:** `packages/mobile/components/ui/`

### Existing Components
- **Text** - Typography variants (h1-h6, body, caption, label)
- **Button** - Multiple variants (primary, secondary, ghost, outline, link)
- **Card** - Card with header, body, footer, image
- **Input** - Text input with variants and states
- **Badge** - Status badges with colors and sizes
- **Avatar** - User avatars with fallbacks and groups
- **Divider** - Horizontal/vertical separators
- **Loading** - Spinners, skeletons, page loading
- **BottomSheet** - Modal sheets and action sheets
- **Toast** - Notifications and alerts
- **List** - List items, sections, menus
- **EmptyState** - Empty/error states
- **Header** - Navigation headers
- **Icon** - FontAwesome icons with sizes/colors
- **Switch** - Toggle, checkbox, radio components
- **PriceInput** - Currency input with quick amounts
- **Progress** - Progress bars

### Current Issues
1. Limited animation support across components
2. No haptic feedback integration
3. Missing press states on interactive elements
4. Inconsistent accessibility labels
5. No loading/skeleton variants for all components
6. Limited gesture support
7. Missing glass morphism/blur components
8. No floating action button component

---

## Proposed Improvements

### 1. Animated Pressable Base Component

**Proposed:** Universal press animation wrapper

```tsx
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

interface AnimatedPressableProps extends PressableProps {
  /** Scale amount on press (default 0.97) */
  pressScale?: number;
  /** Enable haptic feedback */
  haptic?: 'light' | 'medium' | 'heavy' | 'selection' | false;
  /** Custom animation config */
  animationConfig?: {
    duration?: number;
    damping?: number;
    stiffness?: number;
  };
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
}

export function AnimatedPressable({
  pressScale = 0.97,
  haptic = 'light',
  animationConfig = {},
  onPressIn,
  onPressOut,
  onPress,
  children,
  style,
  ...props
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);
  const { duration = 100, damping = 15, stiffness = 400 } = animationConfig;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback((e: GestureResponderEvent) => {
    scale.value = withTiming(pressScale, { duration });
    onPressIn?.(e);
  }, [pressScale, duration, onPressIn]);

  const handlePressOut = useCallback((e: GestureResponderEvent) => {
    scale.value = withSpring(1, { damping, stiffness });
    onPressOut?.(e);
  }, [damping, stiffness, onPressOut]);

  const handlePress = useCallback((e: GestureResponderEvent) => {
    if (haptic) {
      const feedbackMap = {
        light: Haptics.ImpactFeedbackStyle.Light,
        medium: Haptics.ImpactFeedbackStyle.Medium,
        heavy: Haptics.ImpactFeedbackStyle.Heavy,
        selection: 'selection',
      };

      if (haptic === 'selection') {
        Haptics.selectionAsync();
      } else {
        Haptics.impactAsync(feedbackMap[haptic] as Haptics.ImpactFeedbackStyle);
      }
    }
    onPress?.(e);
  }, [haptic, onPress]);

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      {...props}
    >
      <Animated.View style={[style, animatedStyle]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
```

---

### 2. Glass Morphism Components

**Proposed:** Blur-based glass effect components

```tsx
import { BlurView } from 'expo-blur';

interface GlassCardProps {
  children: React.ReactNode;
  intensity?: number;
  tint?: 'light' | 'dark' | 'default';
  style?: ViewStyle;
}

export function GlassCard({
  children,
  intensity = 80,
  tint = 'light',
  style,
}: GlassCardProps) {
  const colors = useThemeColors();

  return (
    <View style={[styles.glassContainer, style]}>
      <BlurView intensity={intensity} tint={tint} style={StyleSheet.absoluteFill} />
      <View
        style={[
          styles.glassContent,
          { borderColor: colors.border + '40' },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

interface GlassButtonProps extends AnimatedPressableProps {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function GlassButton({
  children,
  variant = 'primary',
  size = 'md',
  ...props
}: GlassButtonProps) {
  const colors = useThemeColors();

  const sizeStyles = {
    sm: { height: 32, paddingHorizontal: spacing[3] },
    md: { height: 40, paddingHorizontal: spacing[4] },
    lg: { height: 48, paddingHorizontal: spacing[5] },
  };

  const variantStyles = {
    primary: { backgroundColor: colors.primary + '30' },
    secondary: { backgroundColor: colors.secondary + '30' },
    ghost: { backgroundColor: 'transparent' },
  };

  return (
    <AnimatedPressable {...props}>
      <BlurView intensity={60} tint="light" style={styles.glassButtonBlur}>
        <View
          style={[
            styles.glassButtonContent,
            sizeStyles[size],
            variantStyles[variant],
          ]}
        >
          {children}
        </View>
      </BlurView>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  glassContainer: {
    overflow: 'hidden',
    borderRadius: borderRadius.lg,
  },
  glassContent: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
  },
  glassButtonBlur: {
    overflow: 'hidden',
    borderRadius: borderRadius.full,
  },
  glassButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
});
```

---

### 3. Floating Action Button (FAB)

**Proposed:** FAB with expandable actions

```tsx
interface FABAction {
  icon: string;
  label: string;
  onPress: () => void;
  color?: string;
}

interface FloatingActionButtonProps {
  icon?: string;
  onPress?: () => void;
  actions?: FABAction[];
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center';
}

export function FloatingActionButton({
  icon = 'plus',
  onPress,
  actions,
  position = 'bottom-right',
}: FloatingActionButtonProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [isExpanded, setIsExpanded] = useState(false);
  const rotation = useSharedValue(0);
  const expansion = useSharedValue(0);

  const toggleExpanded = () => {
    const newExpanded = !isExpanded;
    setIsExpanded(newExpanded);
    rotation.value = withSpring(newExpanded ? 45 : 0);
    expansion.value = withSpring(newExpanded ? 1 : 0, { damping: 15 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const mainButtonStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const positionStyles = {
    'bottom-right': { right: spacing[4], alignItems: 'flex-end' },
    'bottom-left': { left: spacing[4], alignItems: 'flex-start' },
    'bottom-center': { left: 0, right: 0, alignItems: 'center' },
  };

  return (
    <View
      style={[
        styles.fabContainer,
        { bottom: insets.bottom + spacing[4] },
        positionStyles[position],
      ]}
      pointerEvents="box-none"
    >
      {/* Action Buttons */}
      {actions && actions.map((action, index) => {
        const actionStyle = useAnimatedStyle(() => ({
          opacity: expansion.value,
          transform: [
            { translateY: interpolate(expansion.value, [0, 1], [50, 0]) },
            { scale: interpolate(expansion.value, [0, 1], [0.8, 1]) },
          ],
        }));

        return (
          <Animated.View
            key={action.label}
            style={[styles.fabAction, actionStyle]}
          >
            <Text variant="caption" weight="medium" style={styles.fabActionLabel}>
              {action.label}
            </Text>
            <AnimatedPressable
              onPress={() => {
                action.onPress();
                toggleExpanded();
              }}
              style={[
                styles.fabActionButton,
                { backgroundColor: action.color || colors.secondary },
              ]}
              haptic="light"
            >
              <Icon name={action.icon as any} size="sm" customColor="#fff" />
            </AnimatedPressable>
          </Animated.View>
        );
      })}

      {/* Main FAB */}
      <AnimatedPressable
        onPress={actions ? toggleExpanded : onPress}
        style={[styles.fabMain, { backgroundColor: colors.primary }]}
        haptic="medium"
      >
        <Animated.View style={mainButtonStyle}>
          <Icon name={icon as any} size="lg" customColor="#fff" />
        </Animated.View>
      </AnimatedPressable>

      {/* Backdrop */}
      {isExpanded && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={toggleExpanded}
        />
      )}
    </View>
  );
}
```

---

### 4. Swipeable Row Component

**Proposed:** Reusable swipeable list item

```tsx
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

interface SwipeAction {
  icon: string;
  label?: string;
  color: string;
  onPress: () => void;
}

interface SwipeableRowProps {
  children: React.ReactNode;
  leftActions?: SwipeAction[];
  rightActions?: SwipeAction[];
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

export function SwipeableRow({
  children,
  leftActions = [],
  rightActions = [],
  onSwipeLeft,
  onSwipeRight,
}: SwipeableRowProps) {
  const colors = useThemeColors();
  const translateX = useSharedValue(0);
  const rightActionWidth = rightActions.length * 80;
  const leftActionWidth = leftActions.length * 80;

  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((e) => {
      const maxRight = -rightActionWidth;
      const maxLeft = leftActionWidth;
      translateX.value = Math.max(maxRight, Math.min(maxLeft, e.translationX));
    })
    .onEnd((e) => {
      const velocity = e.velocityX;

      // Swipe threshold
      if (e.translationX < -rightActionWidth * 0.5 || velocity < -500) {
        if (onSwipeLeft && rightActions.length === 0) {
          runOnJS(onSwipeLeft)();
          translateX.value = withTiming(-SCREEN_WIDTH);
        } else {
          translateX.value = withSpring(-rightActionWidth);
        }
      } else if (e.translationX > leftActionWidth * 0.5 || velocity > 500) {
        if (onSwipeRight && leftActions.length === 0) {
          runOnJS(onSwipeRight)();
          translateX.value = withTiming(SCREEN_WIDTH);
        } else {
          translateX.value = withSpring(leftActionWidth);
        }
      } else {
        translateX.value = withSpring(0);
      }
    });

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const rightActionsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-rightActionWidth, 0], [1, 0]),
    transform: [
      {
        translateX: interpolate(
          translateX.value,
          [-rightActionWidth, 0],
          [0, rightActionWidth]
        ),
      },
    ],
  }));

  const leftActionsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, leftActionWidth], [0, 1]),
    transform: [
      {
        translateX: interpolate(
          translateX.value,
          [0, leftActionWidth],
          [-leftActionWidth, 0]
        ),
      },
    ],
  }));

  return (
    <View style={styles.swipeableContainer}>
      {/* Left Actions */}
      {leftActions.length > 0 && (
        <Animated.View style={[styles.actionsContainer, styles.leftActions, leftActionsStyle]}>
          {leftActions.map((action, index) => (
            <Pressable
              key={index}
              style={[styles.swipeAction, { backgroundColor: action.color }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                action.onPress();
                translateX.value = withSpring(0);
              }}
            >
              <Icon name={action.icon as any} size="md" customColor="#fff" />
              {action.label && (
                <Text variant="caption" style={{ color: '#fff' }}>{action.label}</Text>
              )}
            </Pressable>
          ))}
        </Animated.View>
      )}

      {/* Right Actions */}
      {rightActions.length > 0 && (
        <Animated.View style={[styles.actionsContainer, styles.rightActions, rightActionsStyle]}>
          {rightActions.map((action, index) => (
            <Pressable
              key={index}
              style={[styles.swipeAction, { backgroundColor: action.color }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                action.onPress();
                translateX.value = withSpring(0);
              }}
            >
              <Icon name={action.icon as any} size="md" customColor="#fff" />
              {action.label && (
                <Text variant="caption" style={{ color: '#fff' }}>{action.label}</Text>
              )}
            </Pressable>
          ))}
        </Animated.View>
      )}

      {/* Content */}
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.swipeableContent, contentStyle]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
```

---

### 5. Enhanced Skeleton Component

**Proposed:** Animated shimmer skeleton with variants

```tsx
import { LinearGradient } from 'expo-linear-gradient';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  variant?: 'text' | 'rect' | 'circle' | 'avatar';
  animated?: boolean;
}

export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = borderRadius.DEFAULT,
  variant = 'rect',
  animated = true,
}: SkeletonProps) {
  const colors = useThemeColors();
  const shimmerPosition = useSharedValue(-1);

  useEffect(() => {
    if (animated) {
      shimmerPosition.value = withRepeat(
        withTiming(1, { duration: 1500 }),
        -1,
        false
      );
    }
  }, [animated]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(
          shimmerPosition.value,
          [-1, 1],
          [-100, 100]
        ),
      },
    ],
  }));

  // Variant styles
  const variantStyles = {
    text: { height: 12, borderRadius: borderRadius.xs },
    rect: { height, borderRadius },
    circle: {
      width: height,
      height,
      borderRadius: height / 2,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
    },
  };

  const finalStyles = variant === 'rect'
    ? { width, height, borderRadius }
    : { width, ...variantStyles[variant] };

  return (
    <View
      style={[
        styles.skeletonBase,
        { backgroundColor: colors.base200 },
        finalStyles,
      ]}
    >
      {animated && (
        <Animated.View style={[styles.shimmer, shimmerStyle]}>
          <LinearGradient
            colors={['transparent', colors.base300 + '50', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

// Preset skeleton groups
export function SkeletonCard() {
  return (
    <View style={styles.skeletonCard}>
      <Skeleton variant="rect" height={150} />
      <View style={styles.skeletonCardContent}>
        <Skeleton variant="text" width="70%" />
        <Skeleton variant="text" width="40%" />
      </View>
    </View>
  );
}

export function SkeletonListItem() {
  return (
    <View style={styles.skeletonListItem}>
      <Skeleton variant="avatar" />
      <View style={styles.skeletonListContent}>
        <Skeleton variant="text" width="60%" />
        <Skeleton variant="text" width="40%" />
      </View>
    </View>
  );
}
```

---

### 6. Pull-to-Refresh Enhanced

**Proposed:** Custom animated pull-to-refresh

```tsx
interface CustomRefreshControlProps {
  refreshing: boolean;
  onRefresh: () => void;
  children: React.ReactNode;
}

export function CustomRefreshControl({
  refreshing,
  onRefresh,
  children,
}: CustomRefreshControlProps) {
  const colors = useThemeColors();
  const translateY = useSharedValue(0);
  const rotation = useSharedValue(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (refreshing) {
      setIsRefreshing(true);
      rotation.value = withRepeat(
        withTiming(360, { duration: 1000 }),
        -1,
        false
      );
    } else {
      setIsRefreshing(false);
      rotation.value = 0;
    }
  }, [refreshing]);

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (!isRefreshing && e.translationY > 0) {
        translateY.value = Math.min(e.translationY * 0.5, 80);
        rotation.value = (e.translationY / 80) * 180;
      }
    })
    .onEnd((e) => {
      if (translateY.value >= 60 && !isRefreshing) {
        runOnJS(onRefresh)();
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
      }
      translateY.value = withSpring(0);
    });

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const refreshStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.value, [0, 60], [0, 1]),
    transform: [
      { translateY: interpolate(translateY.value, [0, 80], [-40, 0]) },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.refreshContainer}>
        {/* Refresh Indicator */}
        <Animated.View style={[styles.refreshIndicator, refreshStyle]}>
          <View style={[styles.refreshIcon, { backgroundColor: colors.primary }]}>
            <Icon name="refresh" size="md" customColor="#fff" />
          </View>
        </Animated.View>

        {/* Content */}
        <Animated.View style={contentStyle}>
          {children}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
```

---

### 7. Tooltip Component

**Proposed:** Context tooltips with animations

```tsx
interface TooltipProps {
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactNode;
}

export function Tooltip({
  content,
  position = 'top',
  children,
}: TooltipProps) {
  const colors = useThemeColors();
  const [isVisible, setIsVisible] = useState(false);
  const [layout, setLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  const showTooltip = () => {
    setIsVisible(true);
    opacity.value = withTiming(1, { duration: 150 });
    scale.value = withSpring(1, { damping: 15 });
    Haptics.selectionAsync();
  };

  const hideTooltip = () => {
    opacity.value = withTiming(0, { duration: 100 });
    scale.value = withTiming(0.8, { duration: 100 });
    setTimeout(() => setIsVisible(false), 100);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const positionStyles: Record<string, ViewStyle> = {
    top: {
      bottom: '100%',
      left: '50%',
      transform: [{ translateX: -50 }],
      marginBottom: spacing[2],
    },
    bottom: {
      top: '100%',
      left: '50%',
      transform: [{ translateX: -50 }],
      marginTop: spacing[2],
    },
    left: {
      right: '100%',
      top: '50%',
      transform: [{ translateY: -50 }],
      marginRight: spacing[2],
    },
    right: {
      left: '100%',
      top: '50%',
      transform: [{ translateY: -50 }],
      marginLeft: spacing[2],
    },
  };

  return (
    <View style={styles.tooltipWrapper}>
      <Pressable onLongPress={showTooltip} onPressOut={hideTooltip}>
        {children}
      </Pressable>

      {isVisible && (
        <Animated.View
          style={[
            styles.tooltip,
            { backgroundColor: colors.text },
            positionStyles[position],
            animatedStyle,
          ]}
        >
          <Text variant="caption" style={{ color: colors.background }}>
            {content}
          </Text>
          {/* Arrow */}
          <View
            style={[
              styles.tooltipArrow,
              { backgroundColor: colors.text },
              position === 'top' && styles.tooltipArrowBottom,
              position === 'bottom' && styles.tooltipArrowTop,
            ]}
          />
        </Animated.View>
      )}
    </View>
  );
}
```

---

### 8. Enhanced Avatar Group

**Proposed:** Animated avatar stack with overflow

```tsx
interface AvatarGroupProps {
  avatars: Array<{ source?: string; name: string }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  onPress?: () => void;
}

export function AvatarGroup({
  avatars,
  max = 4,
  size = 'md',
  onPress,
}: AvatarGroupProps) {
  const colors = useThemeColors();
  const visible = avatars.slice(0, max);
  const remaining = avatars.length - max;

  const sizeMap = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 56,
  };

  const avatarSize = sizeMap[size];
  const overlap = avatarSize * 0.3;

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={!onPress}
      style={styles.avatarGroupContainer}
      haptic="selection"
    >
      {visible.map((avatar, index) => (
        <Animated.View
          key={index}
          entering={FadeInRight.delay(index * 50)}
          style={[
            styles.avatarGroupItem,
            {
              marginLeft: index > 0 ? -overlap : 0,
              zIndex: visible.length - index,
            },
          ]}
        >
          <Avatar
            source={avatar.source}
            name={avatar.name}
            size={size}
            style={{
              borderWidth: 2,
              borderColor: colors.background,
            }}
          />
        </Animated.View>
      ))}

      {remaining > 0 && (
        <Animated.View
          entering={FadeInRight.delay(max * 50)}
          style={[
            styles.avatarGroupOverflow,
            {
              width: avatarSize,
              height: avatarSize,
              borderRadius: avatarSize / 2,
              marginLeft: -overlap,
              backgroundColor: colors.base200,
              borderWidth: 2,
              borderColor: colors.background,
            },
          ]}
        >
          <Text variant="caption" weight="semibold" color="muted">
            +{remaining}
          </Text>
        </Animated.View>
      )}
    </AnimatedPressable>
  );
}
```

---

### 9. Chip/Tag Component

**Proposed:** Selectable chips for filters and tags

```tsx
interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: string;
  removable?: boolean;
  onRemove?: () => void;
  variant?: 'filled' | 'outline' | 'soft';
  color?: string;
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  removable = false,
  onRemove,
  variant = 'soft',
  color,
}: ChipProps) {
  const colors = useThemeColors();
  const scale = useSharedValue(1);
  const chipColor = color || colors.primary;

  const variantStyles = {
    filled: {
      backgroundColor: selected ? chipColor : colors.base200,
      borderColor: 'transparent',
    },
    outline: {
      backgroundColor: 'transparent',
      borderColor: selected ? chipColor : colors.border,
    },
    soft: {
      backgroundColor: selected ? chipColor + '20' : colors.base200,
      borderColor: 'transparent',
    },
  };

  const textColor = variant === 'filled' && selected
    ? '#fff'
    : selected
    ? chipColor
    : colors.text;

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={!onPress && !removable}
      haptic="selection"
      pressScale={0.95}
    >
      <View style={[styles.chip, variantStyles[variant]]}>
        {icon && (
          <Icon name={icon as any} size="xs" customColor={textColor} />
        )}
        <Text variant="caption" weight="medium" style={{ color: textColor }}>
          {label}
        </Text>
        {removable && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onRemove?.();
            }}
            hitSlop={8}
          >
            <Icon name="times" size="xs" customColor={textColor} />
          </Pressable>
        )}
      </View>
    </AnimatedPressable>
  );
}

export function ChipGroup({
  chips,
  selected,
  onSelect,
  multiSelect = false,
}: ChipGroupProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipGroup}
    >
      {chips.map((chip) => (
        <Chip
          key={chip.value}
          label={chip.label}
          icon={chip.icon}
          selected={
            multiSelect
              ? selected.includes(chip.value)
              : selected === chip.value
          }
          onPress={() => onSelect(chip.value)}
        />
      ))}
    </ScrollView>
  );
}
```

---

### 10. Animated Icon Component

**Proposed:** Icons with animation support

```tsx
interface AnimatedIconProps extends IconProps {
  animation?: 'pulse' | 'spin' | 'bounce' | 'shake' | 'none';
  animationDuration?: number;
}

export function AnimatedIcon({
  animation = 'none',
  animationDuration = 1000,
  ...props
}: AnimatedIconProps) {
  const animValue = useSharedValue(0);

  useEffect(() => {
    if (animation === 'none') return;

    switch (animation) {
      case 'spin':
        animValue.value = withRepeat(
          withTiming(360, { duration: animationDuration }),
          -1,
          false
        );
        break;
      case 'pulse':
        animValue.value = withRepeat(
          withSequence(
            withTiming(1.2, { duration: animationDuration / 2 }),
            withTiming(1, { duration: animationDuration / 2 })
          ),
          -1,
          false
        );
        break;
      case 'bounce':
        animValue.value = withRepeat(
          withSequence(
            withTiming(-10, { duration: animationDuration / 4 }),
            withSpring(0)
          ),
          -1,
          false
        );
        break;
      case 'shake':
        animValue.value = withRepeat(
          withSequence(
            withTiming(-5, { duration: 50 }),
            withTiming(5, { duration: 50 }),
            withTiming(0, { duration: 50 })
          ),
          -1,
          false
        );
        break;
    }
  }, [animation]);

  const animatedStyle = useAnimatedStyle(() => {
    switch (animation) {
      case 'spin':
        return { transform: [{ rotate: `${animValue.value}deg` }] };
      case 'pulse':
        return { transform: [{ scale: animValue.value || 1 }] };
      case 'bounce':
        return { transform: [{ translateY: animValue.value }] };
      case 'shake':
        return { transform: [{ translateX: animValue.value }] };
      default:
        return {};
    }
  });

  return (
    <Animated.View style={animatedStyle}>
      <Icon {...props} />
    </Animated.View>
  );
}
```

---

## Component Export Updates

```tsx
// components/ui/index.ts

// New exports
export {
  AnimatedPressable,
  type AnimatedPressableProps,
} from './AnimatedPressable';

export {
  GlassCard,
  GlassButton,
  type GlassCardProps,
  type GlassButtonProps,
} from './Glass';

export {
  FloatingActionButton,
  type FABAction,
  type FloatingActionButtonProps,
} from './FloatingActionButton';

export {
  SwipeableRow,
  type SwipeAction,
  type SwipeableRowProps,
} from './SwipeableRow';

export {
  Tooltip,
  type TooltipProps,
} from './Tooltip';

export {
  Chip,
  ChipGroup,
  type ChipProps,
  type ChipGroupProps,
} from './Chip';

export {
  AnimatedIcon,
  type AnimatedIconProps,
} from './AnimatedIcon';

// Enhanced exports
export {
  Skeleton,
  SkeletonCard,
  SkeletonListItem,
  SkeletonGroup,
  type SkeletonProps,
} from './Loading';

export {
  AvatarGroup,
  type AvatarGroupProps,
} from './Avatar';

export {
  CustomRefreshControl,
  type CustomRefreshControlProps,
} from './CustomRefreshControl';
```

---

## Testing Checklist

- [ ] AnimatedPressable scales on press with haptics
- [ ] GlassCard/GlassButton render blur correctly
- [ ] FAB expands with animated actions
- [ ] SwipeableRow reveals actions on swipe
- [ ] Skeleton shimmer animates smoothly
- [ ] Tooltip shows/hides with correct positioning
- [ ] AvatarGroup handles overflow correctly
- [ ] Chip selection works with haptics
- [ ] AnimatedIcon loops animations correctly
- [ ] All components work in light/dark mode
- [ ] Accessibility labels present on all interactive elements
- [ ] Performance is smooth on older devices
