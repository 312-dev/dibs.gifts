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
import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, PageLoading } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

const EVENT_ICONS = ['🎄', '🎁', '🎂', '💝', '🎉', '🎃', '🐰', '🦃', '🎊', '✨'];

export default function EditEventScreen() {
  const { id: groupId, eventId } = useLocalSearchParams<{ id: string; eventId: string }>();
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('🎁');
  const [startDate, setStartDate] = useState('');

  const eventQuery = trpc.event.getById.useQuery(
    { id: eventId! },
    { enabled: !!eventId }
  );

  const updateMutation = trpc.event.update.useMutation({
    onSuccess: () => {
      utils.event.getById.invalidate({ id: eventId });
      utils.event.listByGroup.invalidate({ groupId: groupId! });
      Alert.alert('Success', 'Event updated!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const deleteMutation = trpc.event.delete.useMutation({
    onSuccess: () => {
      utils.event.listByGroup.invalidate({ groupId: groupId! });
      Alert.alert('Deleted', 'Event has been deleted.', [
        { text: 'OK', onPress: () => router.replace(`/group/${groupId}`) },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  // Populate form when event data loads
  useEffect(() => {
    if (eventQuery.data) {
      setName(eventQuery.data.name || '');
      setDescription(eventQuery.data.description || '');
      setIcon(eventQuery.data.icon || '🎁');
      if (eventQuery.data.startDate) {
        const date = new Date(eventQuery.data.startDate);
        setStartDate(date.toISOString().split('T')[0]);
      }
    }
  }, [eventQuery.data]);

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

    updateMutation.mutate({
      id: eventId!,
      name: name.trim(),
      description: description.trim() || undefined,
      icon,
      startDate: parsedDate,
    });
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Event',
      'Are you sure you want to delete this event? All wishlists associated with this event will also be deleted. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMutation.mutate({ id: eventId! }),
        },
      ]
    );
  };

  const isSubmitting = updateMutation.isPending;

  if (eventQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Event', presentation: 'modal' }} />
        <PageLoading text="Loading event..." />
      </>
    );
  }

  if (!eventQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Event', presentation: 'modal' }} />
        <RNView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <Text variant="body" color="muted">Event not found</Text>
        </RNView>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Edit Event',
          presentation: 'modal',
          headerRight: () => (
            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={styles.headerButton}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text variant="body" weight="semibold" color="primary">Save</Text>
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
          </RNView>

          <Button
            variant="primary"
            onPress={handleSubmit}
            disabled={isSubmitting}
            loading={isSubmitting}
            fullWidth
            style={styles.submitButton}
          >
            Save Changes
          </Button>

          {/* Danger Zone */}
          <RNView style={[styles.dangerZone, { borderTopColor: colors.border }]}>
            <Text variant="label" style={styles.dangerTitle}>Danger Zone</Text>
            <Pressable
              style={[styles.deleteButton, { borderColor: colors.error + '40' }]}
              onPress={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <>
                  <Icon name="trash" size="sm" customColor={colors.error} />
                  <Text variant="body" weight="medium" style={{ color: colors.error }}>Delete Event</Text>
                </>
              )}
            </Pressable>
            <Text variant="caption" color="muted" style={styles.deleteHint}>
              This will delete the event and all associated wishlists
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  submitButton: {
    marginTop: spacing[6],
  },
  dangerZone: {
    marginTop: spacing[8],
    paddingTop: spacing[6],
    borderTopWidth: 1,
  },
  dangerTitle: {
    color: '#ef4444',
    marginBottom: spacing[3],
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[2],
  },
  deleteHint: {
    textAlign: 'center',
    marginTop: spacing[2],
  },
});
