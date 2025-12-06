import { Link, Stack } from 'expo-router';
import { StyleSheet, View as RNView } from 'react-native';
import { Text, Icon, Button } from '@/components/ui';
import { useThemeColors } from '@/hooks/useThemeColors';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function NotFoundScreen() {
  const colors = useThemeColors();

  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <RNView style={[styles.container, { backgroundColor: colors.background }]}>
        <RNView style={[styles.iconContainer, { backgroundColor: colors.warning + '20' }]}>
          <Icon name="exclamation-triangle" size="xl" customColor={colors.warning} />
        </RNView>
        <Text variant="h2" style={styles.title}>Page Not Found</Text>
        <Text variant="body" color="muted" style={styles.subtitle}>
          This screen doesn't exist.
        </Text>

        <Link href="/(tabs)/home" asChild>
          <Button variant="primary" style={styles.button}>
            Go to Home
          </Button>
        </Link>
      </RNView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  title: {
    marginBottom: spacing[2],
  },
  subtitle: {
    marginBottom: spacing[6],
    textAlign: 'center',
  },
  button: {
    minWidth: 160,
  },
});
