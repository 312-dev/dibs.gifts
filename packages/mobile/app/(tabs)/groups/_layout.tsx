import { Stack, router } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';
import { useThemeColors, useIsDarkMode } from '@/hooks/useThemeColors';
import { Icon } from '@/components/ui';
import { spacing } from '@dibgifts/shared';

export default function GroupsLayout() {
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
          title: 'Groups',
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[4] }}>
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
    </Stack>
  );
}
