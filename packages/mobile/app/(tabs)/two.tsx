import { StyleSheet, View as RNView } from 'react-native';
import { Text, Icon } from '@/components/ui';
import { useThemeColors } from '@/hooks/useThemeColors';
import { spacing } from '@dibgifts/shared';

export default function TabTwoScreen() {
  const colors = useThemeColors();

  return (
    <RNView style={[styles.container, { backgroundColor: colors.background }]}>
      <Icon name="cog" size="xl" customColor={colors.primary} />
      <Text variant="h2" style={styles.title}>Tab Two</Text>
      <Text variant="body" color="muted">
        This tab is hidden and not used.
      </Text>
    </RNView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
    gap: spacing[4],
  },
  title: {
    marginTop: spacing[2],
  },
});
