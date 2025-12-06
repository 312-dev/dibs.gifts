# Groups Screen Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/(tabs)/groups/index.tsx`

The Groups screen displays:
- List of user's groups with role badges
- Member count per group
- Quick actions (Join Group, Create Group)
- Empty state when no groups

### Current Issues
1. Group cards are visually monotonous
2. No visual hierarchy between owned vs member groups
3. Role badges lack visual weight
4. Quick actions at bottom get lost in long lists
5. No search/filter functionality
6. No indication of pending invites
7. Missing group avatars/icons

---

## Proposed Improvements

### 1. Section-Based Organization

**Current:** Flat list of all groups

**Proposed:** Organize groups into sections based on role

```
My Groups (Owner/Admin)
├── Family Christmas
└── Birthday Club

Member Groups
├── Office Secret Santa
└── Neighborhood Gift Exchange
```

**Implementation:**
```tsx
const ownedGroups = groups.filter(g => g.role === 'owner' || g.role === 'admin');
const memberGroups = groups.filter(g => g.role === 'member');

return (
  <SectionList
    sections={[
      { title: 'My Groups', data: ownedGroups },
      { title: 'Member', data: memberGroups },
    ]}
    renderSectionHeader={({ section }) => (
      <SectionHeader title={section.title} count={section.data.length} />
    )}
    renderItem={({ item, index }) => (
      <GroupCard group={item} index={index} />
    )}
  />
);
```

---

### 2. Enhanced Group Cards

**Current:** Simple row with icon, name, member count, role badge

**Proposed:**
- Group avatar/photo or generated avatar from group name
- Upcoming event indicator (if any)
- Activity indicator (new items since last visit)
- Press animation with haptics
- Swipe actions (quick invite, settings for owners)

**Card Layout:**
```
┌────────────────────────────────────────────┐
│ ┌────┐                                     │
│ │ FG │  Family Gifts           [Owner] ▸  │
│ └────┘  12 members · 3 new items          │
│         🎄 Christmas 2024 in 23 days      │
└────────────────────────────────────────────┘
```

**Implementation:**
```tsx
import Animated, { FadeInRight } from 'react-native-reanimated';
import { Swipeable } from 'react-native-gesture-handler';

function GroupCard({ group, index }) {
  const scale = useSharedValue(1);
  const hasUpcomingEvent = group.nextEvent && isWithinDays(group.nextEvent.date, 30);

  return (
    <Animated.View entering={FadeInRight.delay(index * 60).springify()}>
      <Swipeable
        renderRightActions={() => (
          <SwipeActions
            onInvite={() => router.push(`/group/${group.id}/invite`)}
            isOwner={group.role === 'owner'}
          />
        )}
      >
        <Pressable
          onPressIn={() => {
            scale.value = withSpring(0.98);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
          onPressOut={() => scale.value = withSpring(1)}
          onPress={() => router.push(`/group/${group.id}`)}
        >
          <Animated.View style={[styles.card, scaleStyle]}>
            <GroupAvatar name={group.name} image={group.avatarUrl} />
            <View style={styles.cardContent}>
              <View style={styles.titleRow}>
                <Text variant="body" weight="semibold">{group.name}</Text>
                <RoleBadge role={group.role} />
              </View>
              <Text variant="caption" color="muted">
                {group.memberCount} members
                {group.newItemCount > 0 && ` · ${group.newItemCount} new`}
              </Text>
              {hasUpcomingEvent && (
                <EventChip event={group.nextEvent} />
              )}
            </View>
            <Icon name="chevron-right" color="muted" size="sm" />
          </Animated.View>
        </Pressable>
      </Swipeable>
    </Animated.View>
  );
}
```

---

### 3. Role Badges - Visual Enhancement

**Current:** Simple badge with text

**Proposed:**
- Icon + text for clearer meaning
- Color-coded by permission level
- Subtle glow effect for owner badge

| Role | Color | Icon |
|------|-------|------|
| Owner | Primary blue | crown |
| Admin | Purple | shield |
| Member | Gray ghost | user |

**Implementation:**
```tsx
function RoleBadge({ role }) {
  const config = {
    owner: { color: colors.primary, icon: 'crown', label: 'Owner' },
    admin: { color: colors.secondary, icon: 'shield', label: 'Admin' },
    member: { color: colors.muted, icon: 'user', label: '' },
  }[role];

  if (role === 'member') return null; // Don't show badge for regular members

  return (
    <View style={[styles.roleBadge, { backgroundColor: config.color + '15' }]}>
      <Icon name={config.icon} size="xs" customColor={config.color} />
      <Text variant="caption" weight="semibold" style={{ color: config.color }}>
        {config.label}
      </Text>
    </View>
  );
}
```

---

### 4. Pending Invites Section

**Proposed:** Show pending invites at top of screen

```tsx
function PendingInvites({ invites }) {
  if (invites.length === 0) return null;

  return (
    <Animated.View entering={FadeInDown} style={styles.pendingSection}>
      <BlurView intensity={80} tint="light" style={styles.inviteBanner}>
        <Icon name="envelope" customColor={colors.primary} />
        <Text variant="body" weight="medium">
          {invites.length} pending invite{invites.length > 1 ? 's' : ''}
        </Text>
        <Pressable onPress={() => router.push('/invites')}>
          <Text variant="label" color="primary">View</Text>
        </Pressable>
      </BlurView>
    </Animated.View>
  );
}
```

---

### 5. Search & Filter

**Proposed:** Add search bar with filter chips

```tsx
function GroupsHeader() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'owned' | 'member'>('all');

  return (
    <View style={styles.header}>
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search groups..."
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <FilterChip
          label="All"
          active={filter === 'all'}
          onPress={() => setFilter('all')}
        />
        <FilterChip
          label="My Groups"
          active={filter === 'owned'}
          onPress={() => setFilter('owned')}
        />
        <FilterChip
          label="Member"
          active={filter === 'member'}
          onPress={() => setFilter('member')}
        />
      </ScrollView>
    </View>
  );
}
```

---

### 6. Floating Action Button

**Current:** Buttons at bottom of scroll content

**Proposed:** Sticky FAB for primary action (Create Group), secondary action in header

```tsx
function GroupsFAB() {
  return (
    <View style={styles.fabContainer}>
      {/* Secondary action */}
      <Pressable
        style={[styles.fabSecondary, { backgroundColor: colors.surface }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push('/join-group');
        }}
      >
        <Icon name="sign-in" color="primary" size="md" />
      </Pressable>

      {/* Primary action */}
      <Pressable
        style={[styles.fabPrimary, { backgroundColor: colors.primary }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push('/create-group');
        }}
      >
        <Icon name="plus" customColor="#fff" size="lg" />
      </Pressable>
    </View>
  );
}
```

---

### 7. Empty State Enhancement

**Current:** Basic empty state component

**Proposed:**
- Animated illustration
- Clear value proposition
- Two action buttons with visual hierarchy
- Social proof (e.g., "Join 10,000+ families using Dibgifts")

```tsx
function EmptyGroupsState() {
  return (
    <Animated.View entering={FadeIn} style={styles.emptyState}>
      <LottieView
        source={require('@/assets/animations/groups-empty.json')}
        autoPlay
        loop
        style={styles.emptyAnimation}
      />
      <Text variant="h3" style={styles.emptyTitle}>
        No groups yet
      </Text>
      <Text variant="body" color="muted" style={styles.emptyDescription}>
        Create a group for your family, friends, or coworkers to start sharing wishlists
      </Text>
      <View style={styles.emptyActions}>
        <Button
          variant="primary"
          leftIcon={<Icon name="plus" customColor="#fff" />}
          onPress={() => router.push('/create-group')}
        >
          Create Group
        </Button>
        <Button
          variant="outline"
          leftIcon={<Icon name="sign-in" color="primary" />}
          onPress={() => router.push('/join-group')}
        >
          Join with Code
        </Button>
      </View>
    </Animated.View>
  );
}
```

---

### 8. Group Avatar Component

**Proposed:** Generate avatars from group initials with consistent colors

```tsx
function GroupAvatar({ name, image, size = 'md' }) {
  const initials = name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const backgroundColor = stringToColor(name); // Consistent color from name hash

  if (image) {
    return (
      <Image
        source={{ uri: image }}
        style={[styles.avatar, sizeStyles[size]]}
      />
    );
  }

  return (
    <View style={[styles.avatar, sizeStyles[size], { backgroundColor }]}>
      <Text variant="label" style={{ color: '#fff' }}>
        {initials}
      </Text>
    </View>
  );
}

// Hash string to consistent HSL color
function stringToColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = hash % 360;
  return `hsl(${hue}, 65%, 55%)`;
}
```

---

### 9. Pull-to-Refresh with Activity Indicator

```tsx
const [refreshing, setRefreshing] = useState(false);

const onRefresh = useCallback(async () => {
  setRefreshing(true);
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  await groupsQuery.refetch();
  setRefreshing(false);
}, []);

<SectionList
  refreshControl={
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={colors.primary}
    />
  }
  // ...
/>
```

---

## Skeleton Loading

```tsx
function GroupsSkeletonLoader() {
  return (
    <View style={styles.container}>
      <SkeletonBox width={120} height={24} style={styles.sectionHeader} />
      {[1, 2, 3].map(i => (
        <View key={i} style={styles.cardSkeleton}>
          <SkeletonBox width={48} height={48} borderRadius={24} />
          <View style={styles.cardContentSkeleton}>
            <SkeletonBox width={150} height={18} />
            <SkeletonBox width={100} height={14} style={{ marginTop: 6 }} />
          </View>
        </View>
      ))}
    </View>
  );
}
```

---

## Accessibility

1. Group cards should announce: "Family Gifts group, Owner, 12 members, 3 new items, double tap to open"
2. Swipe actions should be accessible via long-press menu
3. FAB should be reachable via accessibility focus order
4. Section headers should be announced

---

## Performance

1. Use `FlashList` for long group lists
2. Memoize group card components
3. Lazy load group avatars
4. Debounce search input

---

## Testing Checklist

- [ ] Groups display correctly by section
- [ ] Role badges show appropriate styling
- [ ] Swipe actions work on iOS and Android
- [ ] FAB stays visible during scroll
- [ ] Search filters groups correctly
- [ ] Empty state displays and animates
- [ ] Pull-to-refresh works with haptics
- [ ] Screen reader navigates correctly
