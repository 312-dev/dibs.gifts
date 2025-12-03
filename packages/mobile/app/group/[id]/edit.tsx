/**
 * Edit Group Screen - Update group name and description
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  View as RNView,
} from 'react-native';
import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, PageLoading } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function EditGroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const groupQuery = trpc.group.getById.useQuery({ id: id! }, { enabled: !!id });

  const updateMutation = trpc.group.update.useMutation({
    onSuccess: () => {
      utils.group.getById.invalidate({ id: id! });
      utils.group.list.invalidate();
      Alert.alert('Success', 'Group updated successfully', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  useEffect(() => {
    if (groupQuery.data) {
      setName(groupQuery.data.name);
      setDescription(groupQuery.data.description || '');
    }
  }, [groupQuery.data]);

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Group name is required');
      return;
    }

    updateMutation.mutate({
      id: id!,
      name: name.trim(),
      description: description.trim() || undefined,
    });
  };

  const hasChanges =
    groupQuery.data &&
    (name !== groupQuery.data.name ||
      description !== (groupQuery.data.description || ''));

  if (groupQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Group' }} />
        <PageLoading text="Loading group..." />
      </>
    );
  }

  if (!groupQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Group' }} />
        <RNView style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
          <Text variant="body" color="muted">Group not found</Text>
        </RNView>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Edit Group',
          headerRight: () => (
            <Pressable
              onPress={handleSave}
              disabled={!hasChanges || updateMutation.isPending}
              style={styles.saveButton}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text
                  variant="body"
                  weight="semibold"
                  style={{ color: hasChanges ? colors.primary : colors.textMuted }}
                >
                  Save
                </Text>
              )}
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Group Icon */}
          <RNView style={styles.iconSection}>
            <RNView style={[styles.groupIcon, { backgroundColor: colors.primary + '20' }]}>
              <Icon name="users" size="xl" customColor={colors.primary} />
            </RNView>
          </RNView>

          {/* Name Input */}
          <RNView style={styles.fieldContainer}>
            <Text variant="label" color="muted" style={styles.label}>Group Name</Text>
            <TextInput
              style={[
                styles.input,
                { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
              ]}
              value={name}
              onChangeText={setName}
              placeholder="Enter group name"
              placeholderTextColor={colors.textMuted}
              maxLength={100}
              autoCapitalize="words"
            />
          </RNView>

          {/* Description Input */}
          <RNView style={styles.fieldContainer}>
            <Text variant="label" color="muted" style={styles.label}>Description (optional)</Text>
            <TextInput
              style={[
                styles.textArea,
                { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
              ]}
              value={description}
              onChangeText={setDescription}
              placeholder="Add a description for your group"
              placeholderTextColor={colors.textMuted}
              maxLength={500}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <Text variant="caption" color="muted" style={styles.charCount}>
              {description.length}/500
            </Text>
          </RNView>

          {/* Info */}
          <RNView style={[styles.infoBox, { backgroundColor: colors.primary + '10' }]}>
            <Icon name="info-circle" size="sm" customColor={colors.primary} />
            <Text variant="caption" color="primary" style={styles.infoText}>
              Only group admins can edit group settings
            </Text>
          </RNView>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
  },
  saveButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  iconSection: {
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  groupIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldContainer: {
    marginBottom: spacing[5],
  },
  label: {
    marginBottom: spacing[2],
    marginLeft: spacing[1],
  },
  input: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3.5],
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3.5],
    fontSize: 16,
    minHeight: 100,
  },
  charCount: {
    textAlign: 'right',
    marginTop: spacing[1],
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    gap: spacing[2.5],
    marginTop: spacing[2],
  },
  infoText: {
    flex: 1,
  },
});
