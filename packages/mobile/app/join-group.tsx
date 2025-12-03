/**
 * Join Group Screen
 */

import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  View as RNView,
} from 'react-native';
import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, Divider } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function JoinGroupScreen() {
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [code, setCode] = useState('');

  const joinMutation = trpc.group.joinGroup.useMutation({
    onSuccess: (data) => {
      utils.group.list.invalidate();
      Alert.alert('Success', `You've joined "${data.group.name}"!`, [
        { text: 'View Group', onPress: () => router.replace(`/group/${data.group.id}`) },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleJoin = () => {
    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedCode) {
      Alert.alert('Error', 'Please enter a join code');
      return;
    }
    joinMutation.mutate({ code: trimmedCode });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Join Group',
          presentation: 'modal',
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <RNView style={styles.content}>
          <RNView style={styles.header}>
            <RNView style={[styles.iconContainer, { backgroundColor: colors.secondary + '20' }]}>
              <Icon name="users" size="xl" customColor={colors.secondary} />
            </RNView>
            <Text variant="h2" style={styles.title}>Join a Group</Text>
            <Text variant="body" color="muted" style={styles.subtitle}>
              Enter the join code shared with you to join an existing group.
            </Text>
          </RNView>

          <RNView style={styles.form}>
            <Text variant="label" style={styles.label}>Join Code</Text>
            <TextInput
              style={[styles.codeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              placeholder="ABCD1234"
              placeholderTextColor={colors.textMuted}
              value={code}
              onChangeText={(text) => setCode(text.toUpperCase())}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
            />
            <Text variant="caption" color="muted" style={styles.hint}>
              Join codes are 8 characters long
            </Text>
          </RNView>

          <Button
            variant="primary"
            onPress={handleJoin}
            disabled={!code.trim() || joinMutation.isPending}
            fullWidth
            leftIcon={
              joinMutation.isPending
                ? undefined
                : <Icon name="sign-in" size="sm" customColor="#fff" />
            }
          >
            {joinMutation.isPending ? 'Joining...' : 'Join Group'}
          </Button>

          <Divider style={styles.divider} />

          <RNView style={[styles.infoBox, { backgroundColor: colors.primary + '10' }]}>
            <Icon name="info-circle" size="sm" customColor={colors.primary} />
            <Text variant="caption" color="muted" style={styles.infoText}>
              Don't have a code? Ask a group admin to share one with you, or check your email for
              an invitation.
            </Text>
          </RNView>
        </RNView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: spacing[6],
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing[8],
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  title: {
    marginBottom: spacing[2],
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 22,
  },
  form: {
    marginBottom: spacing[6],
  },
  label: {
    marginBottom: spacing[2],
    marginLeft: spacing[1],
  },
  codeInput: {
    height: 60,
    borderWidth: 2,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[5],
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 4,
    textAlign: 'center',
  },
  hint: {
    marginTop: spacing[2],
    textAlign: 'center',
  },
  divider: {
    marginVertical: spacing[6],
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: borderRadius.md,
  },
  infoText: {
    flex: 1,
    lineHeight: 20,
  },
});
