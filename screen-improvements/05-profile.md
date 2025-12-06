# Profile Screen Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/(tabs)/profile/index.tsx`

The Profile screen displays:
- User avatar and info header
- Menu items (Edit Profile, Settings, Notifications, Help)
- Quick links to other tabs
- Sign out button
- App version

### Current Issues
1. Header feels static and unengaging
2. Menu items lack visual grouping hierarchy
3. Quick links duplicate tab bar functionality
4. No user statistics or achievements
5. Missing theme/appearance toggle
6. No recent activity or personalized content
7. Sign out action too easy to accidentally trigger

---

## Proposed Improvements

### 1. Enhanced Profile Header

**Current:** Simple centered avatar, name, email

**Proposed:**
- Gradient background with blur effect
- Larger, editable avatar with camera button
- User stats row (groups, wishlists, dibs)
- Animated entrance

**Layout:**
```
┌────────────────────────────────────────────┐
│ ╭────────────────────────────────────────╮ │
│ │     ┌─────────┐                        │ │
│ │     │         │  📷                    │ │
│ │     │  Avatar │                        │ │
│ │     └─────────┘                        │ │
│ │       John Smith                       │ │
│ │       john@email.com                   │ │
│ │                                        │ │
│ │   ┌─────┐  ┌─────┐  ┌─────┐          │ │
│ │   │  3  │  │  5  │  │ 12  │          │ │
│ │   │Group│  │Lists│  │Dibs │          │ │
│ │   └─────┘  └─────┘  └─────┘          │ │
│ ╰────────────────────────────────────────╯ │
└────────────────────────────────────────────┘
```

**Implementation:**
```tsx
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';

function ProfileHeader({ user, stats }) {
  return (
    <LinearGradient
      colors={[colors.primary + '20', colors.background]}
      style={styles.headerGradient}
    >
      <Animated.View entering={FadeIn.delay(100)} style={styles.avatarContainer}>
        <Avatar
          source={user?.image}
          name={user?.name}
          size="xxl"
        />
        <Pressable
          style={styles.editAvatarButton}
          onPress={() => handleEditAvatar()}
        >
          <BlurView intensity={80} style={styles.editAvatarBlur}>
            <Icon name="camera" size="sm" customColor="#fff" />
          </BlurView>
        </Pressable>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200)}>
        <Text variant="h2" style={styles.userName}>{user?.name}</Text>
        <Text variant="body" color="muted">{user?.email}</Text>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(300)}
        style={styles.statsRow}
      >
        <StatItem value={stats.groups} label="Groups" icon="users" />
        <View style={styles.statDivider} />
        <StatItem value={stats.wishlists} label="Wishlists" icon="gift" />
        <View style={styles.statDivider} />
        <StatItem value={stats.dibs} label="Dibs" icon="hand-paper-o" />
      </Animated.View>
    </LinearGradient>
  );
}

function StatItem({ value, label, icon }) {
  return (
    <Pressable style={styles.statItem}>
      <Text variant="h3">{value}</Text>
      <View style={styles.statLabel}>
        <Icon name={icon} size="xs" color="muted" />
        <Text variant="caption" color="muted">{label}</Text>
      </View>
    </Pressable>
  );
}
```

---

### 2. Reorganized Menu Sections

**Proposed:** Clear section groupings with better visual hierarchy

```tsx
function ProfileMenus() {
  return (
    <View style={styles.menuContainer}>
      {/* Account Section */}
      <MenuSection title="Account">
        <MenuItem
          icon="user"
          iconColor={colors.primary}
          title="Edit Profile"
          subtitle="Name, avatar, preferences"
          onPress={() => router.push('/edit-profile')}
        />
        <MenuItem
          icon="lock"
          iconColor={colors.secondary}
          title="Account & Security"
          subtitle="Password, email, delete account"
          onPress={() => router.push('/account')}
        />
      </MenuSection>

      {/* Preferences Section */}
      <MenuSection title="Preferences">
        <MenuItem
          icon="bell"
          iconColor={colors.warning}
          title="Notifications"
          subtitle="Push, email preferences"
          rightElement={<NotificationBadge count={unreadCount} />}
          onPress={() => router.push('/notification-settings')}
        />
        <MenuItem
          icon="moon-o"
          iconColor={colors.info}
          title="Appearance"
          subtitle="Theme, display options"
          rightElement={<ThemeToggle />}
        />
        <MenuItem
          icon="cog"
          iconColor={colors.muted}
          title="Settings"
          subtitle="Privacy, data, advanced"
          onPress={() => router.push('/settings')}
        />
      </MenuSection>

      {/* Support Section */}
      <MenuSection title="Support">
        <MenuItem
          icon="question-circle"
          iconColor={colors.success}
          title="Help & FAQ"
          onPress={() => router.push('/help')}
        />
        <MenuItem
          icon="comment"
          iconColor={colors.primary}
          title="Send Feedback"
          onPress={() => handleFeedback()}
        />
        <MenuItem
          icon="star"
          iconColor={colors.warning}
          title="Rate the App"
          onPress={() => handleRateApp()}
        />
      </MenuSection>
    </View>
  );
}
```

---

### 3. Enhanced Menu Item Component

```tsx
function MenuItem({
  icon,
  iconColor,
  title,
  subtitle,
  rightElement,
  onPress,
  destructive = false,
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={() => {
        scale.value = withSpring(0.98);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }}
      onPressOut={() => scale.value = withSpring(1)}
      onPress={onPress}
    >
      <Animated.View style={[styles.menuItem, animatedStyle]}>
        <View style={[styles.menuIconContainer, { backgroundColor: iconColor + '15' }]}>
          <Icon name={icon} size="md" customColor={iconColor} />
        </View>

        <View style={styles.menuContent}>
          <Text
            variant="body"
            weight="medium"
            style={destructive && { color: colors.error }}
          >
            {title}
          </Text>
          {subtitle && (
            <Text variant="caption" color="muted">{subtitle}</Text>
          )}
        </View>

        {rightElement || <Icon name="chevron-right" size="xs" color="muted" />}
      </Animated.View>
    </Pressable>
  );
}
```

---

### 4. Inline Theme Toggle

**Proposed:** Quick theme toggle without navigating

```tsx
function ThemeToggle() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const isLight = colorScheme === 'light';

  const handleToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setColorScheme(isLight ? 'dark' : 'light');
  };

  return (
    <Pressable onPress={handleToggle} style={styles.themeToggle}>
      <Animated.View
        style={[
          styles.themeOption,
          !isLight && styles.themeOptionActive
        ]}
      >
        <Icon name="moon-o" size="xs" color={!isLight ? 'primary' : 'muted'} />
      </Animated.View>
      <Animated.View
        style={[
          styles.themeOption,
          isLight && styles.themeOptionActive
        ]}
      >
        <Icon name="sun-o" size="xs" color={isLight ? 'primary' : 'muted'} />
      </Animated.View>
    </Pressable>
  );
}
```

---

### 5. Sign Out with Confirmation Sheet

**Current:** Alert dialog

**Proposed:** Bottom sheet with additional options

```tsx
import { BottomSheetModal } from '@gorhom/bottom-sheet';

function SignOutSheet({ bottomSheetRef }) {
  const handleSignOut = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    bottomSheetRef.current?.dismiss();
    await signOut();
  };

  return (
    <BottomSheetModal
      ref={bottomSheetRef}
      snapPoints={['35%']}
      backgroundStyle={{ backgroundColor: colors.surface }}
    >
      <View style={styles.sheetContent}>
        <Avatar source={user?.image} name={user?.name} size="lg" />
        <Text variant="h4" style={styles.sheetTitle}>
          Sign Out?
        </Text>
        <Text variant="body" color="muted" style={styles.sheetDescription}>
          You'll need to sign back in to access your wishlists and groups.
        </Text>

        <View style={styles.sheetActions}>
          <Button
            variant="ghost"
            onPress={() => bottomSheetRef.current?.dismiss()}
            fullWidth
          >
            Cancel
          </Button>
          <Button
            variant="outline"
            onPress={handleSignOut}
            fullWidth
            style={{ borderColor: colors.error }}
            textStyle={{ color: colors.error }}
          >
            Sign Out
          </Button>
        </View>
      </View>
    </BottomSheetModal>
  );
}
```

---

### 6. Activity Summary Section (Optional)

**Proposed:** Recent activity on profile

```tsx
function RecentActivity() {
  const { data: activities } = trpc.activity.getRecent.useQuery({ limit: 3 });

  if (!activities?.length) return null;

  return (
    <View style={styles.activitySection}>
      <View style={styles.sectionHeader}>
        <Text variant="h5">Recent Activity</Text>
        <Pressable onPress={() => router.push('/notifications')}>
          <Text variant="label" color="primary">See All</Text>
        </Pressable>
      </View>

      {activities.map((activity, index) => (
        <Animated.View
          key={activity.id}
          entering={FadeInRight.delay(index * 50)}
        >
          <ActivityItem activity={activity} />
        </Animated.View>
      ))}
    </View>
  );
}
```

---

### 7. App Info Footer

```tsx
function AppFooter() {
  const appVersion = Constants.expoConfig?.version || '1.0.0';
  const buildNumber = Constants.expoConfig?.ios?.buildNumber || '1';

  return (
    <View style={styles.footer}>
      <Image
        source={require('@/assets/images/logo-small.png')}
        style={styles.footerLogo}
      />
      <Text variant="caption" color="muted">
        Dibgifts v{appVersion} ({buildNumber})
      </Text>
      <View style={styles.footerLinks}>
        <Pressable onPress={() => Linking.openURL('https://dib.gifts/privacy')}>
          <Text variant="caption" color="primary">Privacy</Text>
        </Pressable>
        <Text variant="caption" color="muted"> · </Text>
        <Pressable onPress={() => Linking.openURL('https://dib.gifts/terms')}>
          <Text variant="caption" color="primary">Terms</Text>
        </Pressable>
      </View>
      <Text variant="caption" color="muted" style={styles.tagline}>
        Made with ❤️ for gift-givers
      </Text>
    </View>
  );
}
```

---

### 8. Remove Redundant Quick Links

**Current:** Quick links to tabs (Groups, Wishlists, Dibs)

**Proposed:** Remove these as they duplicate tab bar. Instead, use the stats row as interactive elements that navigate to those tabs.

```tsx
// In ProfileHeader stats row
<Pressable
  onPress={() => router.push('/(tabs)/groups')}
  style={styles.statItem}
>
  <Text variant="h3">{stats.groups}</Text>
  <Text variant="caption" color="muted">Groups</Text>
</Pressable>
```

---

### 9. Avatar Edit Modal

```tsx
function AvatarEditSheet({ bottomSheetRef, currentAvatar }) {
  const [uploading, setUploading] = useState(false);

  const handleTakePhoto = async () => {
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      await uploadAvatar(result.assets[0].uri);
    }
  };

  const handleChoosePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      await uploadAvatar(result.assets[0].uri);
    }
  };

  return (
    <BottomSheetModal ref={bottomSheetRef} snapPoints={['30%']}>
      <View style={styles.avatarSheetContent}>
        <Text variant="h4">Change Avatar</Text>

        <View style={styles.avatarOptions}>
          <Pressable onPress={handleTakePhoto} style={styles.avatarOption}>
            <Icon name="camera" size="lg" color="primary" />
            <Text variant="label">Take Photo</Text>
          </Pressable>

          <Pressable onPress={handleChoosePhoto} style={styles.avatarOption}>
            <Icon name="image" size="lg" color="primary" />
            <Text variant="label">Choose Photo</Text>
          </Pressable>

          {currentAvatar && (
            <Pressable onPress={handleRemoveAvatar} style={styles.avatarOption}>
              <Icon name="trash-o" size="lg" customColor={colors.error} />
              <Text variant="label" style={{ color: colors.error }}>Remove</Text>
            </Pressable>
          )}
        </View>
      </View>
    </BottomSheetModal>
  );
}
```

---

## Skeleton Loading

```tsx
function ProfileSkeletonLoader() {
  return (
    <View style={styles.container}>
      {/* Header skeleton */}
      <View style={styles.headerSkeleton}>
        <SkeletonBox width={100} height={100} borderRadius={50} />
        <SkeletonBox width={150} height={24} style={{ marginTop: 16 }} />
        <SkeletonBox width={200} height={16} style={{ marginTop: 8 }} />
        <View style={styles.statsSkeleton}>
          {[1, 2, 3].map(i => (
            <SkeletonBox key={i} width={60} height={50} />
          ))}
        </View>
      </View>

      {/* Menu skeletons */}
      {[1, 2, 3, 4].map(i => (
        <SkeletonBox
          key={i}
          height={60}
          style={styles.menuSkeleton}
        />
      ))}
    </View>
  );
}
```

---

## Accessibility

1. Avatar edit button: "Change profile picture, button"
2. Stats items: "3 groups, button, double tap to view groups"
3. Menu items: "Edit Profile, button, double tap to open"
4. Theme toggle: "Dark mode, switch, on/off"
5. Sign out: Require confirmation before action

---

## Testing Checklist

- [ ] Header displays user info correctly
- [ ] Stats show accurate counts
- [ ] Theme toggle changes app appearance
- [ ] Avatar edit flow works (camera & library)
- [ ] Sign out confirmation sheet appears
- [ ] Menu items navigate correctly
- [ ] Footer links open correctly
- [ ] Haptics work on all interactions
- [ ] Screen reader navigates properly
