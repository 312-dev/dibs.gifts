import React from 'react';
import { Tabs, router } from 'expo-router';
import { Pressable, View, Text, StyleSheet } from 'react-native';

import { useThemeColors } from '@/hooks/useThemeColors';
import { Icon } from '@/components/ui';
import { trpc } from '@/lib/trpc';

function TabBarIcon(props: {
  name: React.ComponentProps<typeof Icon>['name'];
  color: string;
  badge?: number;
}) {
  const { badge, name, color } = props;
  return (
    <View style={styles.iconContainer}>
      <Icon name={name} size="md" customColor={color} />
      {badge && badge > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function TabLayout() {
  const colors = useThemeColors();
  const unreadCountQuery = trpc.notification.getUnreadCount.useQuery(undefined, {
    refetchInterval: 30000, // Refresh every 30 seconds
  });
  const unreadCount = unreadCountQuery.data?.count ?? 0;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.text,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/search')}
              style={{ marginRight: 16 }}
            >
              <Icon name="search" size="md" customColor={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="groups"
        options={{
          title: 'Groups',
          tabBarIcon: ({ color }) => <TabBarIcon name="users" color={color} />,
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginRight: 16 }}>
              <Pressable onPress={() => router.push('/join-group')}>
                <Icon name="sign-in" size="md" customColor={colors.primary} />
              </Pressable>
              <Pressable onPress={() => router.push('/create-group')}>
                <Icon name="plus" size="md" customColor={colors.primary} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="wishlists"
        options={{
          title: 'Wishlists',
          tabBarIcon: ({ color }) => <TabBarIcon name="gift" color={color} />,
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/create-wishlist')}
              style={{ marginRight: 16 }}
            >
              <Icon name="plus" size="md" customColor={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="dibs"
        options={{
          title: 'My Dibs',
          tabBarIcon: ({ color }) => <TabBarIcon name="hand-paper-o" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <TabBarIcon name="user" color={color} badge={unreadCount} />,
        }}
      />
      {/* Hide the old two tab */}
      <Tabs.Screen
        name="two"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
});
