import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View as RNView } from 'react-native';
import { Text, Icon } from '@/components/ui';
import { useThemeColors } from '@/hooks/useThemeColors';
import { spacing } from '@dibgifts/shared';

export default function ModalScreen() {
  const colors = useThemeColors();

  return (
    <RNView style={[styles.container, { backgroundColor: colors.background }]}>
      <Icon name="info-circle" size="xl" customColor={colors.primary} />
      <Text variant="h2" style={styles.title}>Modal</Text>
      <Text variant="body" color="muted">
        This is a modal screen example.
      </Text>

      {/* Use a light status bar on iOS to account for the black space above the modal */}
      <StatusBar style={Platform.OS === 'ios' ? 'light' : 'auto'} />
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
