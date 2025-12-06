import React from 'react';
import { Platform, DynamicColorIOS } from 'react-native';
import { NativeTabs, Icon, Label, Badge } from 'expo-router/unstable-native-tabs';

import { trpc } from '@/lib/trpc';

// SF Symbols for iOS, with filled variants for selected state
const SF_SYMBOLS = {
  home: { default: 'house', selected: 'house.fill' },
  groups: { default: 'person.2', selected: 'person.2.fill' },
  wishlists: { default: 'gift', selected: 'gift.fill' },
  dibs: { default: 'hand.raised', selected: 'hand.raised.fill' },
  profile: { default: 'person.crop.circle', selected: 'person.crop.circle.fill' },
} as const;

export default function TabLayout() {
  const unreadCountQuery = trpc.notification.getUnreadCount.useQuery(undefined, {
    refetchInterval: 30000, // Refresh every 30 seconds
  });
  const unreadCount = unreadCountQuery.data?.count ?? 0;

  // Dynamic colors for liquid glass on iOS
  const dynamicTintColor = Platform.OS === 'ios'
    ? DynamicColorIOS({ dark: '#FFFFFF', light: '#000000' })
    : '#000000';

  return (
    <NativeTabs
      tintColor={dynamicTintColor}
      labelStyle={{
        color: Platform.OS === 'ios'
          ? DynamicColorIOS({ dark: '#FFFFFF', light: '#000000' })
          : '#000000',
      }}
    >
      <NativeTabs.Trigger name="home">
        <Icon sf={SF_SYMBOLS.home} />
        <Label>Home</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="groups">
        <Icon sf={SF_SYMBOLS.groups} />
        <Label>Groups</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="wishlists">
        <Icon sf={SF_SYMBOLS.wishlists} />
        <Label>Wishlists</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="dibs">
        <Icon sf={SF_SYMBOLS.dibs} />
        <Label>My Dibs</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <Icon sf={SF_SYMBOLS.profile} />
        <Label>Profile</Label>
        {unreadCount > 0 && <Badge>{unreadCount > 99 ? '99+' : String(unreadCount)}</Badge>}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
