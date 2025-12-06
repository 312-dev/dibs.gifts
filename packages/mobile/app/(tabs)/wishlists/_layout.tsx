import { Stack, router } from 'expo-router';
import { Platform, Pressable } from 'react-native';
import { useThemeColors, useIsDarkMode } from '@/hooks/useThemeColors';
import { Icon } from '@/components/ui';

export default function WishlistsLayout() {
  const colors = useThemeColors();
  const isDarkMode = useIsDarkMode();

  return (
    <Stack
      screenOptions={{
        headerTransparent: Platform.OS === 'ios',
        headerBlurEffect: Platform.OS === 'ios'
          ? (isDarkMode ? 'systemMaterialDark' : 'systemMaterial')
          : undefined,
        headerStyle: Platform.OS === 'ios'
          ? { backgroundColor: 'transparent' }
          : { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontWeight: '600',
          fontSize: 17,
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Wishlists',
          headerRight: () => (
            <Pressable onPress={() => router.push('/create-wishlist')}>
              <Icon name="plus" size="md" customColor={colors.primary} />
            </Pressable>
          ),
        }}
      />
    </Stack>
  );
}
