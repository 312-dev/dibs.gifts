import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs, router } from 'expo-router';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { trpc } from '@/lib/trpc';

function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
  badge?: number;
}) {
  const { badge, ...iconProps } = props;
  return (
    <View style={styles.iconContainer}>
      <FontAwesome size={24} style={{ marginBottom: -3 }} {...iconProps} />
      {badge && badge > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const unreadCountQuery = trpc.notification.getUnreadCount.useQuery(undefined, {
    refetchInterval: 30000, // Refresh every 30 seconds
  });
  const unreadCount = unreadCountQuery.data?.count ?? 0;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push('/search')}
              style={{ marginRight: 16 }}
            >
              <FontAwesome name="search" size={20} color={Colors[colorScheme ?? 'light'].tint} />
            </TouchableOpacity>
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
              <TouchableOpacity onPress={() => router.push('/join-group')}>
                <FontAwesome name="sign-in" size={20} color={Colors[colorScheme ?? 'light'].tint} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push('/create-group')}>
                <FontAwesome name="plus" size={20} color={Colors[colorScheme ?? 'light'].tint} />
              </TouchableOpacity>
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
            <TouchableOpacity
              onPress={() => router.push('/create-wishlist')}
              style={{ marginRight: 16 }}
            >
              <FontAwesome name="plus" size={20} color={Colors[colorScheme ?? 'light'].tint} />
            </TouchableOpacity>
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
