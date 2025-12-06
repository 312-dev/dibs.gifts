# Tab Layout Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/(tabs)/_layout.tsx`

The current tab layout uses:
- Native tabs (`expo-router/unstable-native-tabs`)
- SF Symbols for iOS icons
- Dynamic color based on platform
- Badge on profile tab for notifications

### Current State - Good Practices Already Implemented
- Using `NativeTabs` for liquid glass support on iOS
- SF Symbol pairs (default/selected) for iOS
- Dynamic colors for iOS dark/light mode
- Notification badge integration

### Areas for Improvement
1. No Android icon support (SF Symbols are iOS-only)
2. Missing haptic feedback on tab press
3. No custom animations for tab transitions
4. Badge styling could be enhanced
5. Missing accessibility labels

---

## Proposed Improvements

### 1. Cross-Platform Icon Support

**Current:** SF Symbols only (iOS)

**Proposed:** Platform-specific icons with fallbacks

```tsx
import { Platform } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

// Icon configuration for both platforms
const TAB_ICONS = {
  home: {
    ios: { default: 'house', selected: 'house.fill' },
    android: { default: 'home-outline', selected: 'home' },
  },
  groups: {
    ios: { default: 'person.2', selected: 'person.2.fill' },
    android: { default: 'account-group-outline', selected: 'account-group' },
  },
  wishlists: {
    ios: { default: 'gift', selected: 'gift.fill' },
    android: { default: 'gift-outline', selected: 'gift' },
  },
  dibs: {
    ios: { default: 'hand.raised', selected: 'hand.raised.fill' },
    android: { default: 'hand-back-left-outline', selected: 'hand-back-left' },
  },
  profile: {
    ios: { default: 'person.crop.circle', selected: 'person.crop.circle.fill' },
    android: { default: 'account-circle-outline', selected: 'account-circle' },
  },
} as const;

// Cross-platform icon component
function TabIcon({ name, focused }: { name: keyof typeof TAB_ICONS; focused: boolean }) {
  const iconConfig = TAB_ICONS[name];

  if (Platform.OS === 'ios') {
    // Use SF Symbols via NativeTabs Icon
    return (
      <Icon
        sf={{
          default: iconConfig.ios.default,
          selected: iconConfig.ios.selected,
        }}
      />
    );
  }

  // Use Material Icons for Android
  const iconName = focused ? iconConfig.android.selected : iconConfig.android.default;
  return (
    <MaterialCommunityIcons
      name={iconName}
      size={24}
      color={focused ? colors.primary : colors.textMuted}
    />
  );
}
```

---

### 2. Haptic Feedback on Tab Press

**Proposed:** Add haptics when switching tabs

```tsx
import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';

export default function TabLayout() {
  const handleTabPress = useCallback((e: any) => {
    // Provide haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  return (
    <NativeTabs
      screenListeners={{
        tabPress: handleTabPress,
      }}
      // ...
    >
      {/* tabs */}
    </NativeTabs>
  );
}
```

For JavaScript tabs (if needed):
```tsx
<Tabs
  screenListeners={{
    tabPress: (e) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
  }}
>
```

---

### 3. Enhanced Badge Component

**Current:** Simple badge with count

**Proposed:** Animated badge with better styling

```tsx
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

function AnimatedBadge({ count }: { count: number }) {
  const scale = useSharedValue(1);
  const previousCount = useRef(count);

  useEffect(() => {
    if (count > previousCount.current) {
      // New notification - bounce animation
      scale.value = withSequence(
        withTiming(1.3, { duration: 100 }),
        withSpring(1, { damping: 10 })
      );
    }
    previousCount.current = count;
  }, [count]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (count === 0) return null;

  return (
    <Animated.View style={animatedStyle}>
      <Badge>
        {count > 99 ? '99+' : String(count)}
      </Badge>
    </Animated.View>
  );
}
```

---

### 4. Accessibility Enhancements

**Proposed:** Add proper accessibility labels

```tsx
<NativeTabs.Trigger
  name="home"
  accessibilityLabel="Home tab"
  accessibilityHint="View your dashboard and recent activity"
>
  <Icon sf={SF_SYMBOLS.home} />
  <Label>Home</Label>
</NativeTabs.Trigger>

<NativeTabs.Trigger
  name="profile"
  accessibilityLabel={
    unreadCount > 0
      ? `Profile tab, ${unreadCount} unread notifications`
      : 'Profile tab'
  }
>
  <Icon sf={SF_SYMBOLS.profile} />
  <Label>Profile</Label>
  {unreadCount > 0 && <Badge>{unreadCount}</Badge>}
</NativeTabs.Trigger>
```

---

### 5. Tab Bar Background Enhancement (iOS)

**Current:** Default liquid glass

**Proposed:** Custom styling for non-glass platforms

```tsx
import { BlurView } from 'expo-blur';

// For custom tabs (non-native)
function CustomTabBar({ state, descriptors, navigation }) {
  return (
    <BlurView
      intensity={Platform.OS === 'ios' ? 90 : 0}
      tint="light"
      style={styles.tabBar}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;

        return (
          <TabBarButton
            key={route.key}
            route={route}
            isFocused={isFocused}
            options={options}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate(route.name);
            }}
          />
        );
      })}
    </BlurView>
  );
}
```

---

### 6. Complete Updated Implementation

```tsx
import React from 'react';
import { Platform, DynamicColorIOS, View, StyleSheet } from 'react-native';
import { NativeTabs, Icon, Label, Badge } from 'expo-router/unstable-native-tabs';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { useEffect, useRef, useCallback } from 'react';

import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';

// SF Symbols for iOS
const SF_SYMBOLS = {
  home: { default: 'house', selected: 'house.fill' },
  groups: { default: 'person.2', selected: 'person.2.fill' },
  wishlists: { default: 'gift', selected: 'gift.fill' },
  dibs: { default: 'hand.raised', selected: 'hand.raised.fill' },
  profile: { default: 'person.crop.circle', selected: 'person.crop.circle.fill' },
} as const;

// Material Icons for Android
const MATERIAL_ICONS = {
  home: { default: 'home-outline', selected: 'home' },
  groups: { default: 'account-group-outline', selected: 'account-group' },
  wishlists: { default: 'gift-outline', selected: 'gift' },
  dibs: { default: 'hand-back-left-outline', selected: 'hand-back-left' },
  profile: { default: 'account-circle-outline', selected: 'account-circle' },
} as const;

// Animated badge component
function NotificationBadge({ count }: { count: number }) {
  const scale = useSharedValue(1);
  const previousCount = useRef(count);

  useEffect(() => {
    if (count > previousCount.current && count > 0) {
      scale.value = withSequence(
        withTiming(1.4, { duration: 100 }),
        withSpring(1, { damping: 8, stiffness: 150 })
      );
    }
    previousCount.current = count;
  }, [count]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (count <= 0) return null;

  return (
    <Animated.View style={animatedStyle}>
      <Badge>{count > 99 ? '99+' : String(count)}</Badge>
    </Animated.View>
  );
}

export default function TabLayout() {
  const colors = useThemeColors();

  // Fetch unread notification count
  const unreadCountQuery = trpc.notification.getUnreadCount.useQuery(undefined, {
    refetchInterval: 30000,
    staleTime: 10000,
  });
  const unreadCount = unreadCountQuery.data?.count ?? 0;

  // Handle tab press with haptics
  const handleTabPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // Dynamic colors for iOS liquid glass
  const dynamicTintColor = Platform.OS === 'ios'
    ? DynamicColorIOS({ dark: '#FFFFFF', light: '#000000' })
    : colors.primary;

  return (
    <NativeTabs
      tintColor={dynamicTintColor}
      screenListeners={{
        tabPress: handleTabPress,
      }}
      labelStyle={{
        color: Platform.OS === 'ios'
          ? DynamicColorIOS({ dark: '#FFFFFF', light: '#000000' })
          : colors.text,
      }}
    >
      <NativeTabs.Trigger
        name="home"
        accessibilityLabel="Home"
        accessibilityHint="View dashboard and recent activity"
      >
        <Icon sf={SF_SYMBOLS.home} />
        <Label>Home</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="groups"
        accessibilityLabel="Groups"
        accessibilityHint="View and manage your groups"
      >
        <Icon sf={SF_SYMBOLS.groups} />
        <Label>Groups</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="wishlists"
        accessibilityLabel="Wishlists"
        accessibilityHint="View and manage your wishlists"
      >
        <Icon sf={SF_SYMBOLS.wishlists} />
        <Label>Wishlists</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="dibs"
        accessibilityLabel="My Dibs"
        accessibilityHint="View items you've claimed"
      >
        <Icon sf={SF_SYMBOLS.dibs} />
        <Label>My Dibs</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="profile"
        accessibilityLabel={
          unreadCount > 0
            ? `Profile, ${unreadCount} unread notifications`
            : 'Profile'
        }
        accessibilityHint="View profile and settings"
      >
        <Icon sf={SF_SYMBOLS.profile} />
        <Label>Profile</Label>
        <NotificationBadge count={unreadCount} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
```

---

### 7. Android-Specific Tab Bar (If Needed)

If native tabs don't work well on Android, create a platform-specific layout:

**File structure:**
```
app/(tabs)/
  _layout.tsx           # Default (iOS) - NativeTabs
  _layout.android.tsx   # Android override - JS Tabs
```

**_layout.android.tsx:**
```tsx
import { Tabs } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';

export default function TabLayoutAndroid() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
      screenListeners={{
        tabPress: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'home' : 'home-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      {/* ... other tabs */}
    </Tabs>
  );
}
```

---

## Performance Considerations

1. **Memoize haptic callback** to prevent recreation on each render
2. **Use staleTime** for notification query to reduce refetches
3. **Lazy load tab screens** (default behavior in Expo Router)

---

## Testing Checklist

- [ ] Tabs display correctly on iOS with SF Symbols
- [ ] Tabs display correctly on Android with Material Icons
- [ ] Haptic feedback works on tab press
- [ ] Badge animates when count increases
- [ ] Badge shows correct count (99+ for large numbers)
- [ ] Accessibility labels are announced correctly
- [ ] Tab bar appears correctly in light/dark mode
- [ ] Liquid glass effect works on iOS 26+
