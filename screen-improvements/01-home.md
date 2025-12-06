# Home Screen Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/(tabs)/home/index.tsx`

The Home screen serves as the dashboard with:
- Welcome header with user greeting
- Notification banner
- Pinned pages grid
- Quick stats cards (Groups, Wishlists, Dibs)
- Recent activity feed
- Quick action buttons

### Current Issues
1. Static, flat card design lacks visual hierarchy
2. No animations or micro-interactions
3. Activity cards lack visual differentiation by type
4. Stats cards are clickable but don't provide visual feedback
5. No skeleton loading states
6. Pinned items grid doesn't scale well

---

## Proposed Improvements

### 1. Header Enhancement

**Current:**
```tsx
<Text variant="h2">Welcome back, {name}!</Text>
<Text variant="body" color="muted">Here's what's happening...</Text>
```

**Proposed:**
- Add animated greeting based on time of day (Good morning/afternoon/evening)
- Subtle fade-in animation on load using `react-native-reanimated`
- Consider adding user avatar next to greeting for personalization

**Implementation:**
```tsx
import Animated, { FadeInDown } from 'react-native-reanimated';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

<Animated.View entering={FadeInDown.delay(100).springify()}>
  <Text variant="h2">{getGreeting()}, {firstName}!</Text>
</Animated.View>
```

---

### 2. Notification Banner - Glass Morphism Style

**Current:** Simple colored banner with opacity

**Proposed:**
- Use `expo-blur` BlurView for glass effect
- Add haptic feedback on press using `expo-haptics`
- Pulse animation for the bell icon
- Swipe-to-dismiss gesture

**Implementation:**
```tsx
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';

// Pulse animation for bell icon
const scale = useSharedValue(1);
useEffect(() => {
  scale.value = withRepeat(
    withSequence(
      withTiming(1.1, { duration: 500 }),
      withTiming(1, { duration: 500 })
    ),
    -1,
    true
  );
}, []);

<BlurView intensity={80} tint="light" style={styles.notificationBanner}>
  <Animated.View style={pulseStyle}>
    <Icon name="bell" />
  </Animated.View>
  <Text>{unreadCount} notifications</Text>
</BlurView>
```

---

### 3. Quick Stats Cards - Interactive Design

**Current:** Static cards with icon, number, and label

**Proposed:**
- Add press scale animation (spring physics)
- Animated number counting on load
- Gradient backgrounds matching web app style
- Haptic feedback on press
- Staggered entrance animation

**Implementation:**
```tsx
import Animated, {
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withSpring
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

function StatCard({ value, label, icon, color, delay, onPress }) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  return (
    <Animated.View
      entering={FadeInUp.delay(delay).springify()}
      style={animatedStyle}
    >
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
      >
        <LinearGradient
          colors={[`${color}15`, `${color}05`]}
          style={styles.statCard}
        >
          {/* Card content */}
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}
```

---

### 4. Pinned Pages - Improved Grid

**Current:** Simple flex-wrap grid

**Proposed:**
- Horizontal ScrollView for better UX on many pins
- Long-press to unpin with haptic feedback
- Drag-to-reorder capability
- Add/manage pins button at end
- Entrance animations

**Implementation:**
```tsx
<ScrollView
  horizontal
  showsHorizontalScrollIndicator={false}
  contentContainerStyle={styles.pinsScroll}
>
  {pins.map((pin, index) => (
    <Animated.View
      key={pin.id}
      entering={FadeInRight.delay(index * 50)}
    >
      <Pressable
        onLongPress={() => handleUnpin(pin)}
        delayLongPress={500}
      >
        <PinCard pin={pin} />
      </Pressable>
    </Animated.View>
  ))}
  <AddPinButton />
</ScrollView>
```

---

### 5. Activity Feed - Enhanced Cards

**Current:** Simple list with avatar and text

**Proposed:**
- Color-coded left border by activity type
- Animated entrance (staggered)
- Swipe actions (mark as read, quick dib)
- Pull-to-refresh with custom animation
- "Load more" with infinite scroll

**Activity Type Visual Differentiation:**
| Type | Color | Icon |
|------|-------|------|
| dib | Amber (#f59e0b) | hand-raised |
| item_added | Green (#22c55e) | plus-circle |
| comment | Cyan (#06b6d4) | message |
| gift_idea | Purple (#8b5cf6) | lightbulb |

**Implementation:**
```tsx
function ActivityCard({ activity, index }) {
  const typeColor = getActivityColor(activity.type);

  return (
    <Animated.View entering={FadeInLeft.delay(index * 80)}>
      <Pressable style={styles.activityCard}>
        <View style={[styles.activityBorder, { backgroundColor: typeColor }]} />
        <Avatar source={activity.actor.avatarUrl} size="sm" />
        <View style={styles.activityContent}>
          {/* Content */}
        </View>
        <Icon name={getActivityIcon(activity.type)} color={typeColor} />
      </Pressable>
    </Animated.View>
  );
}
```

---

### 6. Quick Actions - Floating Action Button

**Current:** Two buttons at bottom of scroll

**Proposed:**
- Replace with FAB (Floating Action Button) in bottom-right
- Expandable menu with multiple actions
- Glass morphism background
- Spring animation on expand
- Haptic feedback

**Actions:**
- New Wishlist (primary)
- Join Group
- Add Item (quick add to default wishlist)

**Implementation:**
```tsx
import { BlurView } from 'expo-blur';

function FAB() {
  const [expanded, setExpanded] = useState(false);
  const rotation = useSharedValue(0);

  const toggleExpanded = () => {
    rotation.value = withSpring(expanded ? 0 : 45);
    setExpanded(!expanded);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <View style={styles.fabContainer}>
      {expanded && (
        <BlurView intensity={90} style={styles.fabMenu}>
          <FABAction icon="gift" label="New Wishlist" />
          <FABAction icon="sign-in" label="Join Group" />
        </BlurView>
      )}
      <Pressable onPress={toggleExpanded} style={styles.fab}>
        <Animated.View style={rotationStyle}>
          <Icon name="plus" size="lg" color="white" />
        </Animated.View>
      </Pressable>
    </View>
  );
}
```

---

### 7. Skeleton Loading States

**Current:** Simple "Loading..." text

**Proposed:**
- Shimmer skeleton matching actual layout
- Use `expo-linear-gradient` for shimmer effect

**Implementation:**
```tsx
function HomeSkeletonLoader() {
  return (
    <View style={styles.container}>
      {/* Header skeleton */}
      <SkeletonBox width={200} height={32} />
      <SkeletonBox width={280} height={20} style={{ marginTop: 8 }} />

      {/* Stats skeleton */}
      <View style={styles.statsRow}>
        {[1, 2, 3].map(i => (
          <SkeletonBox key={i} style={styles.statSkeleton} />
        ))}
      </View>

      {/* Activity skeleton */}
      {[1, 2, 3].map(i => (
        <SkeletonBox key={i} style={styles.activitySkeleton} />
      ))}
    </View>
  );
}
```

---

### 8. Pull-to-Refresh Enhancement

**Current:** Standard RefreshControl

**Proposed:**
- Custom animated refresh indicator
- Haptic feedback when refresh triggers
- Brand-themed loading animation

---

## Dependencies to Add/Verify

```bash
npx expo install expo-haptics expo-blur expo-linear-gradient
```

Note: `react-native-reanimated` should already be installed.

---

## Design Tokens (Matching Web App)

```tsx
const designTokens = {
  colors: {
    primary: '#3b82f6',      // Blue
    secondary: '#8b5cf6',    // Purple
    success: '#22c55e',      // Green
    warning: '#f59e0b',      // Amber
    error: '#ef4444',        // Red
    info: '#06b6d4',         // Cyan
  },
  gradients: {
    primary: ['#3b82f6', '#2563eb'],
    hero: ['rgba(56,189,248,0.18)', 'transparent'],
  },
  shadows: {
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
  },
};
```

---

## Accessibility Improvements

1. Add `accessibilityRole` to all interactive elements
2. Provide `accessibilityLabel` for icon-only buttons
3. Ensure color contrast meets WCAG AA standards
4. Support reduced motion preferences

```tsx
import { useReducedMotion } from 'react-native-reanimated';

const reducedMotion = useReducedMotion();
const enteringAnimation = reducedMotion ? undefined : FadeInDown.springify();
```

---

## Performance Considerations

1. Use `useMemo` for sorted/filtered activity lists
2. Implement `FlashList` instead of mapping for activity feed
3. Lazy load images with `expo-image`
4. Cache API responses with React Query (already via tRPC)

---

## Testing Checklist

- [ ] Animations run at 60fps
- [ ] Haptics work on iOS and Android
- [ ] Skeleton loader matches layout
- [ ] Pull-to-refresh works smoothly
- [ ] All cards are tappable with proper feedback
- [ ] Screen reader announces all content correctly
- [ ] Works in both light and dark mode
