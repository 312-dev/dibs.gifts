import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { useThemeColors, useIsDarkMode } from '@/hooks/useThemeColors';

export default function ProfileLayout() {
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
          title: 'Profile',
        }}
      />
    </Stack>
  );
}
