# Dibs Screen Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/(tabs)/dibs/index.tsx`

The Dibs screen displays:
- "To Buy" section (unpurchased dibs)
- "Purchased" section (completed dibs)
- Item cards with toggle to mark purchased
- Group dib indicators
- Event badges

### Current Issues
1. Dense information layout, hard to scan
2. Purchase toggle is small and easy to miss
3. No visual celebration when marking purchased
4. Group dibs need clearer visualization
5. No filtering by event or person
6. Missing spending summary
7. No reminder functionality

---

## Proposed Improvements

### 1. Summary Header with Stats

**Proposed:** Add visual summary at top

```
┌────────────────────────────────────────────┐
│  My Dibs Summary                           │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐   │
│  │   8     │  │   3     │  │  $245   │   │
│  │ To Buy  │  │ Bought  │  │ Spent   │   │
│  └─────────┘  └─────────┘  └─────────┘   │
└────────────────────────────────────────────┘
```

**Implementation:**
```tsx
function DibsSummary({ dibs }) {
  const toBuy = dibs.filter(d => !d.purchased);
  const purchased = dibs.filter(d => d.purchased);
  const totalSpent = purchased.reduce((sum, d) =>
    sum + (d.contributionAmount ?? d.item.price ?? 0), 0
  );

  return (
    <Animated.View entering={FadeInDown} style={styles.summaryContainer}>
      <LinearGradient
        colors={[colors.primary + '10', 'transparent']}
        style={styles.summaryGradient}
      >
        <StatCard
          value={toBuy.length}
          label="To Buy"
          icon="shopping-bag"
          color={colors.warning}
        />
        <StatCard
          value={purchased.length}
          label="Bought"
          icon="check-circle"
          color={colors.success}
        />
        <StatCard
          value={`$${Math.round(totalSpent)}`}
          label="Spent"
          icon="dollar"
          color={colors.primary}
        />
      </LinearGradient>
    </Animated.View>
  );
}
```

---

### 2. Enhanced Dib Cards

**Current:** Row with image, info, toggle button

**Proposed:**
- Larger touch target for purchase toggle
- Swipe to mark purchased (swipe right)
- Swipe to release dib (swipe left with confirmation)
- Visual progress for group dibs
- Recipient avatar prominently displayed

**Card Layout:**
```
┌────────────────────────────────────────────┐
│ ┌─────┐  Nintendo Switch OLED      ┌───┐  │
│ │ 📷  │  $349.99                   │ ○ │  │
│ └─────┘  For: Mom 👩               └───┘  │
│          🎄 Christmas · Group Dib        │
│          ████████░░░░ 3/5 contributors   │
└────────────────────────────────────────────┘
```

**Implementation:**
```tsx
import { Swipeable } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

function DibCard({ dib, onTogglePurchased }) {
  const scale = useSharedValue(1);
  const checkScale = useSharedValue(dib.purchased ? 1 : 0);

  const handleToggle = () => {
    Haptics.notificationAsync(
      dib.purchased
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Success
    );

    // Animate checkbox
    checkScale.value = withSpring(dib.purchased ? 0 : 1);

    onTogglePurchased();
  };

  const renderRightActions = () => (
    <View style={styles.swipeActionRight}>
      <Icon name="check" customColor="#fff" size="lg" />
      <Text variant="label" style={{ color: '#fff' }}>Mark Bought</Text>
    </View>
  );

  const renderLeftActions = () => (
    <View style={styles.swipeActionLeft}>
      <Icon name="undo" customColor="#fff" size="lg" />
      <Text variant="label" style={{ color: '#fff' }}>Release</Text>
    </View>
  );

  return (
    <Swipeable
      renderRightActions={!dib.purchased ? renderRightActions : undefined}
      renderLeftActions={renderLeftActions}
      onSwipeableRightOpen={handleToggle}
      onSwipeableLeftOpen={() => handleReleaseDib(dib)}
    >
      <Animated.View style={[styles.dibCard, scaleStyle]}>
        <Pressable
          style={styles.dibCardContent}
          onPress={() => router.push(`/item/${dib.item.id}`)}
        >
          {/* Item Image */}
          <ItemThumbnail item={dib.item} size="lg" />

          {/* Item Info */}
          <View style={styles.dibInfo}>
            <Text variant="body" weight="medium" numberOfLines={2}>
              {dib.item.name}
            </Text>

            <PriceDisplay value={dib.item.price} size="sm" />

            {/* Recipient */}
            <View style={styles.recipientRow}>
              <Text variant="caption" color="muted">For: </Text>
              <Avatar
                source={dib.wishlist.owner.avatarUrl}
                size="xs"
              />
              <Text variant="caption" weight="medium">
                {dib.wishlist.owner.displayName}
              </Text>
            </View>

            {/* Badges */}
            <View style={styles.badgeRow}>
              {dib.event && (
                <EventBadge event={dib.event} size="sm" />
              )}
              {dib.isGroupDib && (
                <GroupDibBadge
                  isLeader={dib.dibType === 'GROUP_INITIATOR'}
                  contributorCount={dib.contributorCount}
                />
              )}
            </View>

            {/* Group Dib Progress */}
            {dib.isGroupDib && (
              <GroupDibProgress
                current={dib.currentAmount}
                target={dib.item.price}
                contributors={dib.contributors}
              />
            )}
          </View>
        </Pressable>

        {/* Purchase Toggle */}
        <Pressable
          style={styles.purchaseToggle}
          onPress={handleToggle}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
        >
          <AnimatedCheckbox checked={dib.purchased} />
        </Pressable>
      </Animated.View>
    </Swipeable>
  );
}
```

---

### 3. Animated Checkbox Component

**Proposed:** Satisfying animated checkbox

```tsx
import Animated, {
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Circle } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

function AnimatedCheckbox({ checked, size = 28 }) {
  const scale = useSharedValue(checked ? 1 : 0);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (checked) {
      scale.value = withSequence(
        withTiming(1.2, { duration: 150 }),
        withSpring(1, { damping: 15 })
      );
      rotation.value = withSequence(
        withTiming(-10, { duration: 100 }),
        withSpring(0, { damping: 10 })
      );
    } else {
      scale.value = withTiming(0, { duration: 150 });
    }
  }, [checked]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(scale.value, [0, 1], [0.8, 1]) },
      { rotate: `${rotation.value}deg` }
    ],
  }));

  return (
    <Animated.View style={[styles.checkbox, containerStyle]}>
      {checked ? (
        <View style={[styles.checkboxFilled, { backgroundColor: colors.success }]}>
          <Icon name="check" customColor="#fff" size="sm" />
        </View>
      ) : (
        <View style={[styles.checkboxEmpty, { borderColor: colors.border }]} />
      )}
    </Animated.View>
  );
}
```

---

### 4. Group Dib Progress Component

```tsx
function GroupDibProgress({ current, target, contributors }) {
  const progress = target > 0 ? Math.min(current / target, 1) : 0;

  return (
    <View style={styles.groupDibProgress}>
      <View style={styles.progressBarContainer}>
        <View style={styles.progressBarBg}>
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                width: `${progress * 100}%`,
                backgroundColor: progress >= 1 ? colors.success : colors.primary
              }
            ]}
          />
        </View>
        <Text variant="caption" color="muted">
          ${current.toFixed(0)} / ${target.toFixed(0)}
        </Text>
      </View>

      {/* Contributor Avatars */}
      <View style={styles.contributorAvatars}>
        {contributors.slice(0, 3).map((c, i) => (
          <Avatar
            key={c.id}
            source={c.avatarUrl}
            size="xs"
            style={{ marginLeft: i > 0 ? -8 : 0 }}
          />
        ))}
        {contributors.length > 3 && (
          <View style={styles.moreContributors}>
            <Text variant="caption">+{contributors.length - 3}</Text>
          </View>
        )}
      </View>
    </View>
  );
}
```

---

### 5. Filter & Sort Options

**Proposed:** Filter by event, person, or status

```tsx
function DibsFilters({ activeFilter, onFilterChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.filtersContainer}
    >
      <FilterChip
        label="All"
        active={activeFilter === 'all'}
        onPress={() => onFilterChange('all')}
      />
      <FilterChip
        label="To Buy"
        icon="shopping-bag"
        active={activeFilter === 'to_buy'}
        onPress={() => onFilterChange('to_buy')}
        badgeCount={toBuyCount}
      />
      <FilterChip
        label="Bought"
        icon="check"
        active={activeFilter === 'bought'}
        onPress={() => onFilterChange('bought')}
      />
      <FilterChip
        label="Group Dibs"
        icon="users"
        active={activeFilter === 'group'}
        onPress={() => onFilterChange('group')}
      />

      {/* Event filters */}
      {events.map(event => (
        <FilterChip
          key={event.id}
          label={event.name}
          icon={getEventIcon(event.type)}
          active={activeFilter === `event_${event.id}`}
          onPress={() => onFilterChange(`event_${event.id}`)}
        />
      ))}
    </ScrollView>
  );
}
```

---

### 6. Celebration Animation

**Proposed:** Confetti/celebration when marking item as purchased

```tsx
import ConfettiCannon from 'react-native-confetti-cannon';

function DibsScreen() {
  const confettiRef = useRef<ConfettiCannon>(null);

  const handleMarkPurchased = async (dib) => {
    await markPurchasedMutation.mutateAsync({
      dibId: dib.id,
      purchased: true,
    });

    // Trigger celebration
    confettiRef.current?.start();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <View style={styles.container}>
      {/* Screen content */}

      <ConfettiCannon
        ref={confettiRef}
        count={50}
        origin={{ x: Dimensions.get('window').width / 2, y: -20 }}
        autoStart={false}
        fadeOut
        colors={[colors.primary, colors.success, colors.warning]}
      />
    </View>
  );
}
```

---

### 7. Reminder Functionality

**Proposed:** Set reminders for upcoming events

```tsx
import * as Notifications from 'expo-notifications';

function ReminderButton({ dib }) {
  const [hasReminder, setHasReminder] = useState(false);

  const scheduleReminder = async () => {
    if (!dib.event?.date) return;

    const eventDate = new Date(dib.event.date);
    const reminderDate = subDays(eventDate, 7); // 7 days before

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Don't forget to buy ${dib.item.name}!`,
        body: `${dib.event.name} is in 7 days`,
      },
      trigger: { date: reminderDate },
    });

    setHasReminder(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <Pressable
      onPress={scheduleReminder}
      style={[styles.reminderButton, hasReminder && styles.reminderSet]}
    >
      <Icon
        name={hasReminder ? 'bell' : 'bell-o'}
        color={hasReminder ? 'primary' : 'muted'}
        size="sm"
      />
    </Pressable>
  );
}
```

---

### 8. Empty State

```tsx
function EmptyDibsState() {
  return (
    <Animated.View entering={FadeIn} style={styles.emptyState}>
      <LottieView
        source={require('@/assets/animations/dibs-empty.json')}
        autoPlay
        loop
        style={styles.emptyAnimation}
      />
      <Text variant="h3" style={styles.emptyTitle}>
        No Dibs Yet
      </Text>
      <Text variant="body" color="muted" style={styles.emptyDescription}>
        When you claim items from others' wishlists, they'll appear here
        so you can track what to buy.
      </Text>
      <Button
        variant="outline"
        leftIcon={<Icon name="search" color="primary" />}
        onPress={() => router.push('/(tabs)/groups')}
      >
        Browse Wishlists
      </Button>
    </Animated.View>
  );
}
```

---

### 9. Section Headers

```tsx
function SectionHeader({ title, count, variant }) {
  const config = {
    to_buy: { color: colors.warning, icon: 'shopping-bag' },
    purchased: { color: colors.success, icon: 'check-circle' },
  }[variant];

  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <Icon name={config.icon} customColor={config.color} size="sm" />
        <Text variant="h5">{title}</Text>
        <Badge
          variant={variant === 'to_buy' ? 'warning' : 'success'}
          size="sm"
        >
          {count}
        </Badge>
      </View>
    </View>
  );
}
```

---

## Skeleton Loading

```tsx
function DibsSkeletonLoader() {
  return (
    <View style={styles.container}>
      {/* Summary skeleton */}
      <View style={styles.summarySkeleton}>
        {[1, 2, 3].map(i => (
          <SkeletonBox key={i} width={100} height={80} borderRadius={12} />
        ))}
      </View>

      {/* Section header skeleton */}
      <SkeletonBox width={120} height={24} style={{ marginVertical: 16 }} />

      {/* Card skeletons */}
      {[1, 2, 3].map(i => (
        <View key={i} style={styles.cardSkeleton}>
          <SkeletonBox width={64} height={64} borderRadius={8} />
          <View style={styles.contentSkeleton}>
            <SkeletonBox width={180} height={18} />
            <SkeletonBox width={80} height={14} style={{ marginTop: 6 }} />
            <SkeletonBox width={120} height={14} style={{ marginTop: 6 }} />
          </View>
          <SkeletonBox width={28} height={28} borderRadius={14} />
        </View>
      ))}
    </View>
  );
}
```

---

## Accessibility

1. Purchase checkbox: "Mark Nintendo Switch as purchased, checkbox, unchecked"
2. Swipe actions should be available via context menu
3. Celebration animation should respect reduced motion
4. Group dib progress should announce progress percentage

---

## Testing Checklist

- [ ] Swipe to mark purchased works
- [ ] Celebration animation triggers
- [ ] Group dib progress displays correctly
- [ ] Filters work correctly
- [ ] Reminders schedule successfully
- [ ] Empty state displays properly
- [ ] Summary stats are accurate
- [ ] Screen reader navigates correctly
