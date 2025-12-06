# Wishlists Screen Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/(tabs)/wishlists/index.tsx`

The Wishlists screen displays:
- Drafts banner (if user has unpublished items)
- List of user's wishlists
- Item count per wishlist
- Empty state when no wishlists

### Current Issues
1. Wishlists lack visual differentiation (all look the same)
2. No quick actions (add item directly)
3. No progress indicator (items dibbed vs total)
4. Missing wishlist cover images/thumbnails
5. No sorting/filtering options
6. Drafts banner could be more prominent
7. No "shared with" indicator

---

## Proposed Improvements

### 1. Wishlist Cards - Visual Enhancement

**Current:** Simple row with icon, name, item count

**Proposed:**
- Wishlist hero image (first item image or gradient)
- Progress ring showing "dibs completion"
- Quick add button on card
- Type-based styling (Birthday, Holiday, Wedding, etc.)
- Last updated timestamp

**Card Layout:**
```
┌────────────────────────────────────────────┐
│ ┌─────────┐                                │
│ │  📷     │  Christmas Wishlist      ▸    │
│ │ (hero)  │  12 items · 4 dibbed          │
│ └─────────┘  🎄 Holiday · Updated 2h ago  │
│              ████████░░ 33%               │
└────────────────────────────────────────────┘
```

**Implementation:**
```tsx
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

function WishlistCard({ wishlist, index }) {
  const dibbedCount = wishlist.items?.filter(i => i.isDibbed).length ?? 0;
  const progress = wishlist.itemCount > 0 ? dibbedCount / wishlist.itemCount : 0;
  const heroImage = wishlist.items?.[0]?.imageUrl;

  return (
    <Animated.View entering={FadeInUp.delay(index * 70).springify()}>
      <Pressable
        style={styles.card}
        onPress={() => router.push(`/wishlist/${wishlist.id}`)}
        onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
      >
        {/* Hero Image or Gradient */}
        {heroImage ? (
          <Image source={{ uri: heroImage }} style={styles.heroImage} />
        ) : (
          <LinearGradient
            colors={getTypeGradient(wishlist.type)}
            style={styles.heroGradient}
          >
            <Icon name={getTypeIcon(wishlist.type)} size="xl" customColor="#fff" />
          </LinearGradient>
        )}

        <View style={styles.cardContent}>
          <View style={styles.titleRow}>
            <Text variant="body" weight="semibold" numberOfLines={1}>
              {wishlist.name}
            </Text>
            {wishlist.isShared && (
              <Icon name="share-alt" size="xs" color="muted" />
            )}
          </View>

          <Text variant="caption" color="muted">
            {wishlist.itemCount} items · {dibbedCount} dibbed
          </Text>

          <View style={styles.metaRow}>
            <TypeChip type={wishlist.type} />
            <Text variant="caption" color="muted">
              {formatTimeAgo(wishlist.updatedAt)}
            </Text>
          </View>

          {/* Progress bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <Animated.View
                style={[
                  styles.progressFill,
                  { width: `${progress * 100}%`, backgroundColor: colors.success }
                ]}
              />
            </View>
            <Text variant="caption" color="muted">{Math.round(progress * 100)}%</Text>
          </View>
        </View>

        <Icon name="chevron-right" color="muted" size="sm" />
      </Pressable>
    </Animated.View>
  );
}
```

---

### 2. Wishlist Type Styling

**Type Colors and Icons:**
| Type | Gradient | Icon |
|------|----------|------|
| Birthday | Pink → Rose | cake |
| Christmas | Red → Green | tree |
| Wedding | Gold → Cream | heart |
| Baby Shower | Blue → Pink | baby-carriage |
| General | Primary → Secondary | gift |

```tsx
const wishlistTypeConfig = {
  birthday: {
    gradient: ['#ec4899', '#f43f5e'],
    icon: 'birthday-cake',
  },
  christmas: {
    gradient: ['#ef4444', '#22c55e'],
    icon: 'tree',
  },
  wedding: {
    gradient: ['#f59e0b', '#fef3c7'],
    icon: 'heart',
  },
  baby_shower: {
    gradient: ['#3b82f6', '#ec4899'],
    icon: 'child',
  },
  default: {
    gradient: ['#3b82f6', '#8b5cf6'],
    icon: 'gift',
  },
};
```

---

### 3. Enhanced Drafts Banner

**Current:** Simple pressable banner

**Proposed:**
- Animated attention indicator
- Preview of draft items
- Swipe to dismiss (snooze for 24h)
- More prominent positioning

```tsx
function DraftsBanner({ count, drafts }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1,
      true
    );
  }, []);

  return (
    <Animated.View style={[styles.draftsBanner, pulseStyle]}>
      <BlurView intensity={90} tint="light" style={styles.draftsContent}>
        <View style={styles.draftsIcon}>
          <Icon name="edit" customColor={colors.warning} />
          <Badge variant="warning" size="sm">{count}</Badge>
        </View>
        <View style={styles.draftsText}>
          <Text variant="label" weight="semibold">
            {count} Draft{count > 1 ? 's' : ''} Waiting
          </Text>
          <Text variant="caption" color="muted">
            Tap to review and publish
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/drafts')}
          style={styles.draftsAction}
        >
          <Text variant="label" color="primary">Review</Text>
          <Icon name="chevron-right" color="primary" size="xs" />
        </Pressable>
      </BlurView>
    </Animated.View>
  );
}
```

---

### 4. Quick Actions Header

**Proposed:** Add action buttons in header area

```tsx
function WishlistsHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <Text variant="h4">My Wishlists</Text>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push('/shared-wishlists')}
            style={styles.headerButton}
          >
            <Icon name="users" size="sm" color="primary" />
          </Pressable>
          <Pressable
            onPress={() => router.push('/create-wishlist')}
            style={styles.headerButton}
          >
            <Icon name="plus" size="sm" color="primary" />
          </Pressable>
        </View>
      </View>

      {/* Sort/Filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <FilterChip label="All" active />
        <FilterChip label="Birthday" icon="birthday-cake" />
        <FilterChip label="Holiday" icon="tree" />
        <FilterChip label="Recent" icon="clock-o" />
      </ScrollView>
    </View>
  );
}
```

---

### 5. Quick Add Item (Long Press Action)

**Proposed:** Long press on wishlist card to show quick actions

```tsx
const handleLongPress = (wishlist) => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

  ActionSheetIOS.showActionSheetWithOptions(
    {
      options: ['Cancel', 'Add Item', 'Edit Wishlist', 'Share', 'Delete'],
      destructiveButtonIndex: 4,
      cancelButtonIndex: 0,
    },
    (buttonIndex) => {
      switch (buttonIndex) {
        case 1:
          router.push(`/wishlist/${wishlist.id}/add-item`);
          break;
        case 2:
          router.push(`/wishlist/${wishlist.id}/edit`);
          break;
        // ...
      }
    }
  );
};
```

---

### 6. Shared Wishlists Section

**Proposed:** Show wishlists shared with user at bottom

```tsx
function SharedWithMe({ wishlists }) {
  if (wishlists.length === 0) return null;

  return (
    <View style={styles.sharedSection}>
      <View style={styles.sectionHeader}>
        <Icon name="share-alt" color="primary" size="sm" />
        <Text variant="h5">Shared with Me</Text>
        <Pressable onPress={() => router.push('/shared-wishlists')}>
          <Text variant="label" color="primary">See All</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {wishlists.slice(0, 5).map((wishlist) => (
          <SharedWishlistCard key={wishlist.id} wishlist={wishlist} />
        ))}
      </ScrollView>
    </View>
  );
}
```

---

### 7. Empty State Enhancement

```tsx
function EmptyWishlistsState() {
  return (
    <Animated.View entering={FadeIn} style={styles.emptyState}>
      <LottieView
        source={require('@/assets/animations/wishlist-empty.json')}
        autoPlay
        loop
        style={styles.emptyAnimation}
      />
      <Text variant="h3" style={styles.emptyTitle}>
        Start Your First Wishlist
      </Text>
      <Text variant="body" color="muted" style={styles.emptyDescription}>
        Create a wishlist for birthdays, holidays, or any occasion.
        Share it with family and friends so they know exactly what you want!
      </Text>

      <View style={styles.wishlistTypes}>
        <QuickCreateChip
          icon="birthday-cake"
          label="Birthday"
          type="birthday"
        />
        <QuickCreateChip
          icon="tree"
          label="Christmas"
          type="christmas"
        />
        <QuickCreateChip
          icon="gift"
          label="Custom"
          type="general"
        />
      </View>

      <Button
        variant="primary"
        size="lg"
        leftIcon={<Icon name="plus" customColor="#fff" />}
        onPress={() => router.push('/create-wishlist')}
      >
        Create Wishlist
      </Button>
    </Animated.View>
  );
}
```

---

### 8. Progress Ring Component

**Proposed:** Visual indicator of wishlist completion

```tsx
import Svg, { Circle } from 'react-native-svg';
import Animated, { useAnimatedProps } from 'react-native-reanimated';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function ProgressRing({ progress, size = 40, strokeWidth = 3 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;

  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(progress, { duration: 800 });
  }, [progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animatedProgress.value),
  }));

  return (
    <Svg width={size} height={size}>
      {/* Background circle */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={colors.border}
        strokeWidth={strokeWidth}
        fill="none"
      />
      {/* Progress circle */}
      <AnimatedCircle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={colors.success}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        animatedProps={animatedProps}
        strokeLinecap="round"
        fill="none"
        rotation="-90"
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  );
}
```

---

### 9. FAB for Quick Create

```tsx
function WishlistsFAB() {
  return (
    <Pressable
      style={styles.fab}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        router.push('/create-wishlist');
      }}
    >
      <LinearGradient
        colors={[colors.primary, colors.primaryDark]}
        style={styles.fabGradient}
      >
        <Icon name="plus" customColor="#fff" size="lg" />
      </LinearGradient>
    </Pressable>
  );
}
```

---

## Skeleton Loading

```tsx
function WishlistsSkeletonLoader() {
  return (
    <View style={styles.container}>
      {[1, 2, 3, 4].map(i => (
        <View key={i} style={styles.cardSkeleton}>
          <SkeletonBox width={80} height={80} borderRadius={12} />
          <View style={styles.contentSkeleton}>
            <SkeletonBox width={180} height={20} />
            <SkeletonBox width={120} height={14} style={{ marginTop: 8 }} />
            <SkeletonBox width={200} height={8} style={{ marginTop: 12 }} />
          </View>
        </View>
      ))}
    </View>
  );
}
```

---

## Accessibility

1. Wishlist cards: "Christmas Wishlist, 12 items, 4 dibbed, 33% complete, double tap to open"
2. Progress indicators should announce percentage
3. Quick actions accessible via context menu
4. Draft banner should announce urgency

---

## Testing Checklist

- [ ] Wishlist cards show correct progress
- [ ] Type-based styling works correctly
- [ ] Drafts banner is dismissible
- [ ] Quick actions work on long press
- [ ] Filter chips filter correctly
- [ ] Empty state animates properly
- [ ] FAB remains visible during scroll
- [ ] Shared wishlists section displays
