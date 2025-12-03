import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useState, useEffect } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

const EVENT_ICONS = ['🎄', '🎁', '🎂', '💝', '🎉', '🎃', '🐰', '🦃', '🎊', '✨'];

export default function EditEventScreen() {
  const { id: groupId, eventId } = useLocalSearchParams<{ id: string; eventId: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  if (!eventQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Event', presentation: 'modal' }} />
        <View style={styles.loadingContainer}>
          <Text>Event not found</Text>
        </View>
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
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={styles.headerButton}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={colors.tint} />
              ) : (
                <Text style={[styles.saveText, { color: colors.tint }]}>Save</Text>
              )}
            </TouchableOpacity>
          ),
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          <View style={styles.form}>
            {/* Icon Picker */}
            <View style={styles.field}>
              <Text style={styles.label}>Icon</Text>
              <View style={styles.iconPicker}>
                {EVENT_ICONS.map((emoji) => (
                  <TouchableOpacity
                    key={emoji}
                    style={[
                      styles.iconOption,
                      icon === emoji && { backgroundColor: colors.tint + '20', borderColor: colors.tint },
                    ]}
                    onPress={() => setIcon(emoji)}
                  >
                    <Text style={styles.iconEmoji}>{emoji}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Event Name */}
            <View style={styles.field}>
              <Text style={styles.label}>Event Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="e.g., Christmas 2024"
                placeholderTextColor={colors.text + '60'}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Description */}
            <View style={styles.field}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.text + '30' },
                ]}
                placeholder="What's this event about?"
                placeholderTextColor={colors.text + '60'}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Date */}
            <View style={styles.field}>
              <Text style={styles.label}>Event Date *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.text + '60'}
                value={startDate}
                onChangeText={setStartDate}
              />
              <Text style={[styles.hint, { color: colors.text + '50' }]}>
                Format: YYYY-MM-DD (e.g., 2024-12-25)
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: colors.tint },
              isSubmitting && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>

          {/* Danger Zone */}
          <View style={styles.dangerZone}>
            <Text style={styles.dangerTitle}>Danger Zone</Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDelete}
              disabled={deleteMutation.isPending}
              activeOpacity={0.7}
            >
              {deleteMutation.isPending ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <>
                  <FontAwesome name="trash" size={16} color="#ef4444" />
                  <Text style={styles.deleteButtonText}>Delete Event</Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={[styles.deleteHint, { color: colors.text + '50' }]}>
              This will delete the event and all associated wishlists
            </Text>
          </View>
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
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: 8,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
  },
  form: {
    gap: 20,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  iconPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconOption: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 24,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: 12,
    marginTop: 4,
  },
  submitButton: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  dangerZone: {
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  dangerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ef4444',
    marginBottom: 12,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ef444440',
    gap: 8,
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '500',
  },
  deleteHint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
