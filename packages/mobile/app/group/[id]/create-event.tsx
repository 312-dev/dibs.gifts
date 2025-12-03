/**
 * Create Event Screen - Create a new event for the group
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  View as RNView,
} from 'react-native';
import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

const EVENT_ICONS = ['🎄', '🎁', '🎂', '💝', '🎉', '🎃', '🐰', '🦃', '🎊', '✨'];

export default function CreateEventScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('🎁');
  const [startDate, setStartDate] = useState('');
  const [membershipMode, setMembershipMode] = useState<'ALL_MEMBERS' | 'SELECTED_USERS'>('ALL_MEMBERS');

  const createMutation = trpc.event.create.useMutation({
    onSuccess: () => {
      utils.event.listByGroup.invalidate({ groupId: groupId! });
      Alert.alert('Success', 'Event created!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleSubmit = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter an event name');
      return;
    }

    if (!startDate) {
      Alert.alert('Error', 'Please enter an event date');
      return;
    }

    const parsedDate = new Date(startDate);
    if (isNaN(parsedDate.getTime())) {
      Alert.alert('Error', 'Please enter a valid date (YYYY-MM-DD)');
      return;
    }

    createMutation.mutate({
      groupId: groupId!,
      name: name.trim(),
      description: description.trim() || undefined,
      icon,
      startDate: parsedDate,
      membershipMode,
      listMode: 'ONE_LIST_PER_MEMBER',
    });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'New Event',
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
            {/* Icon Picker */}
            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Icon</Text>
              <RNView style={styles.iconPicker}>
                {EVENT_ICONS.map((emoji) => (
                  <Pressable
                    key={emoji}
                    style={[
                      styles.iconOption,
                      { borderColor: 'transparent' },
                      icon === emoji && { backgroundColor: colors.primary + '20', borderColor: colors.primary },
                    ]}
                    onPress={() => setIcon(emoji)}
                  >
                    <Text style={styles.iconEmoji}>{emoji}</Text>
                  </Pressable>
                ))}
              </RNView>
            </RNView>

            {/* Event Name */}
            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Event Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="e.g., Christmas 2024"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
              />
            </RNView>

            {/* Description */}
            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Description</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                ]}
                placeholder="What's this event about?"
                placeholderTextColor={colors.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
            </RNView>

            {/* Date */}
            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Event Date *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                value={startDate}
                onChangeText={setStartDate}
              />
              <Text variant="caption" color="muted" style={styles.hint}>
                Format: YYYY-MM-DD (e.g., 2024-12-25)
              </Text>
            </RNView>

            {/* Membership Mode */}
            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Who's participating?</Text>
              <Pressable
                style={[
                  styles.modeOption,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                  membershipMode === 'ALL_MEMBERS' && { borderColor: colors.primary, backgroundColor: colors.primary + '10' },
                ]}
                onPress={() => setMembershipMode('ALL_MEMBERS')}
              >
                <Icon
                  name={membershipMode === 'ALL_MEMBERS' ? 'check-circle' : 'circle-o'}
                  size="md"
                  customColor={membershipMode === 'ALL_MEMBERS' ? colors.primary : colors.textMuted}
                />
                <RNView style={styles.modeText}>
                  <Text variant="body" weight="medium">All Group Members</Text>
                  <Text variant="caption" color="muted">
                    Everyone in the group gets a wishlist for this event
                  </Text>
                </RNView>
              </Pressable>
            </RNView>

            {/* Info */}
            <RNView style={[styles.infoBox, { backgroundColor: colors.primary + '10' }]}>
              <Icon name="info-circle" size="sm" customColor={colors.primary} />
              <Text variant="caption" color="primary" style={styles.infoText}>
                A wishlist will be created for each member to add their gift ideas for this event.
              </Text>
            </RNView>
          </RNView>

          <Button
            variant="primary"
            onPress={handleSubmit}
            disabled={createMutation.isPending}
            loading={createMutation.isPending}
            fullWidth
            style={styles.submitButton}
          >
            Create Event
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
    gap: spacing[5],
  },
  field: {
    gap: spacing[2],
  },
  label: {
    marginLeft: spacing[1],
  },
  iconPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  iconOption: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 24,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    fontSize: 16,
  },
  textArea: {
    height: 100,
    paddingTop: spacing[3],
    textAlignVertical: 'top',
  },
  hint: {
    marginTop: spacing[1],
    marginLeft: spacing[1],
  },
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[3],
  },
  modeText: {
    flex: 1,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    gap: spacing[2.5],
  },
  infoText: {
    flex: 1,
    lineHeight: 18,
  },
  submitButton: {
    marginTop: spacing[6],
  },
});
