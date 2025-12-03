import { Stack, router } from 'expo-router';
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

export default function CreateGroupScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={createMutation.isPending}
              style={styles.headerButton}
            >
              {createMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.tint} />
              ) : (
                <Text style={[styles.saveText, { color: colors.tint }]}>Create</Text>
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
            {/* Icon */}
            <View style={styles.iconContainer}>
              <View style={[styles.groupIcon, { backgroundColor: colors.tint + '20' }]}>
                <FontAwesome name="users" size={40} color={colors.tint} />
              </View>
            </View>

            {/* Name Input */}
            <View style={styles.field}>
              <Text style={styles.label}>Group Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="Smith Family, Book Club, etc."
                placeholderTextColor={colors.text + '60'}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            {/* Description Input */}
            <View style={styles.field}>
              <Text style={styles.label}>Description (optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.text + '30' },
                ]}
                placeholder="What is this group for?"
                placeholderTextColor={colors.text + '60'}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Info */}
            <View style={[styles.infoBox, { backgroundColor: colors.tint + '10' }]}>
              <FontAwesome name="info-circle" size={16} color={colors.tint} />
              <Text style={[styles.infoText, { color: colors.text }]}>
                After creating a group, you can invite family and friends to join and share wishlists.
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
              <Text style={styles.submitButtonText}>Create Group</Text>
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
  saveText: {
    fontSize: 16,
    fontWeight: '600',
  },
  form: {
    gap: 24,
  },
  iconContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  groupIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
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
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.8,
  },
  submitButton: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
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
