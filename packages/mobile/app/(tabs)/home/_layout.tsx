import { Stack, router } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { StyleSheet } from 'react-native';
import { useThemeColors, useIsDarkMode } from '@/hooks/useThemeColors';
import { Icon } from '@/components/ui';

export default function HomeLayout() {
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
          title: 'Home',
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/search')}
              style={{ marginRight: Platform.OS === 'ios' ? 0 : 16 }}
            >
              <Icon name="search" size="md" customColor={colors.primary} />
            </Pressable>
          ),
        }}
      />
    </Stack>
  );
}
