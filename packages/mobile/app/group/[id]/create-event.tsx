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
import { useState } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

const EVENT_ICONS = ['🎄', '🎁', '🎂', '💝', '🎉', '🎃', '🐰', '🦃', '🎊', '✨'];

export default function CreateEventScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={createMutation.isPending}
              style={styles.headerButton}
            >
              {createMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.tint} />
              ) : (
                <Text style={[styles.createText, { color: colors.tint }]}>Create</Text>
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

            {/* Membership Mode */}
            <View style={styles.field}>
              <Text style={styles.label}>Who's participating?</Text>
              <TouchableOpacity
                style={[
                  styles.modeOption,
                  { borderColor: colors.text + '30' },
                  membershipMode === 'ALL_MEMBERS' && { borderColor: colors.tint, backgroundColor: colors.tint + '10' },
                ]}
                onPress={() => setMembershipMode('ALL_MEMBERS')}
              >
                <FontAwesome
                  name={membershipMode === 'ALL_MEMBERS' ? 'check-circle' : 'circle-o'}
                  size={20}
                  color={membershipMode === 'ALL_MEMBERS' ? colors.tint : colors.text + '50'}
                />
                <View style={styles.modeText}>
                  <Text style={styles.modeName}>All Group Members</Text>
                  <Text style={[styles.modeDesc, { color: colors.text + '60' }]}>
                    Everyone in the group gets a wishlist for this event
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Info */}
            <View style={[styles.infoBox, { backgroundColor: colors.tint + '10' }]}>
              <FontAwesome name="info-circle" size={16} color={colors.tint} />
              <Text style={[styles.infoText, { color: colors.tint }]}>
                A wishlist will be created for each member to add their gift ideas for this event.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: colors.tint },
              createMutation.isPending && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>Create Event</Text>
            )}
          </TouchableOpacity>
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
  headerButton: {
    paddingHorizontal: 8,
  },
  createText: {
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
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  modeText: {
    flex: 1,
  },
  modeName: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 2,
  },
  modeDesc: {
    fontSize: 13,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  infoText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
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
});
