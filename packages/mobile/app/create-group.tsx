/**
 * Create Group Screen
 */

import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Pressable,
  View as RNView,
} from 'react-native';
import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function CreateGroupScreen() {
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const createMutation = trpc.group.create.useMutation({
    onSuccess: (group) => {
      utils.group.list.invalidate();
      Alert.alert('Success', 'Group created!', [
        { text: 'View Group', onPress: () => router.replace(`/group/${group.id}`) },
        { text: 'Done', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleSubmit = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a group name');
      return;
    }

    createMutation.mutate({
      name: name.trim(),
      description: description.trim() || undefined,
    });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Create Group',
          presentation: 'modal',
          headerRight: () => (
            <Pressable
              onPress={handleSubmit}
              disabled={createMutation.isPending}
              style={styles.headerButton}
            >
              {createMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text variant="body" weight="semibold" color="primary">Create</Text>
              )}
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          <RNView style={styles.form}>
            {/* Icon */}
            <RNView style={styles.iconContainer}>
              <RNView style={[styles.groupIcon, { backgroundColor: colors.secondary + '20' }]}>
                <Icon name="users" size="xl" customColor={colors.secondary} />
              </RNView>
            </RNView>

            {/* Name Input */}
            <RNView style={styles.field}>
              <Text variant="label" style={styles.label}>Group Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="Smith Family, Book Club, etc."
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </RNView>

            {/* Description Input */}
            <RNView style={styles.field}>
              <Text variant="label" style={styles.label}>Description (optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                ]}
                placeholder="What is this group for?"
                placeholderTextColor={colors.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
            </RNView>

            {/* Info */}
            <RNView style={[styles.infoBox, { backgroundColor: colors.primary + '10' }]}>
              <Icon name="info-circle" size="sm" customColor={colors.primary} />
              <Text variant="caption" color="muted" style={styles.infoText}>
                After creating a group, you can invite family and friends to join and share wishlists.
              </Text>
            </RNView>
          </RNView>

          <Button
            variant="primary"
            onPress={handleSubmit}
            disabled={createMutation.isPending}
            fullWidth
            style={styles.submitButton}
          >
            {createMutation.isPending ? 'Creating...' : 'Create Group'}
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
  },
  headerButton: {
    paddingHorizontal: spacing[2],
  },
  form: {
    gap: spacing[6],
  },
  iconContainer: {
    alignItems: 'center',
    paddingVertical: spacing[4],
  },
  groupIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    gap: spacing[2],
  },
  label: {
    marginLeft: spacing[1],
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[4],
    fontSize: 16,
  },
  textArea: {
    height: 100,
    paddingTop: spacing[3],
    textAlignVertical: 'top',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2.5],
    padding: spacing[3.5],
    borderRadius: borderRadius.md,
  },
  infoText: {
    flex: 1,
    lineHeight: 18,
  },
  submitButton: {
    marginTop: spacing[8],
  },
});
