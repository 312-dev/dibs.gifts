import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useState, useEffect } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function EditGroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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

  // Initialize form with current values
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
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  if (!groupQuery.data) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Group not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Edit Group',
          headerRight: () => (
            <TouchableOpacity
              onPress={handleSave}
              disabled={!hasChanges || updateMutation.isPending}
              style={styles.saveButton}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.tint} />
              ) : (
                <Text
                  style={[
                    styles.saveButtonText,
                    { color: hasChanges ? colors.tint : colors.text + '40' },
                  ]}
                >
                  Save
                </Text>
              )}
            </TouchableOpacity>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Group Icon */}
          <View style={styles.iconSection}>
            <View style={[styles.groupIcon, { backgroundColor: colors.tint + '20' }]}>
              <FontAwesome name="users" size={40} color={colors.tint} />
            </View>
          </View>

          {/* Name Input */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Group Name</Text>
            <TextInput
              style={[
                styles.input,
                { color: colors.text, borderColor: colors.text + '20' },
              ]}
              value={name}
              onChangeText={setName}
              placeholder="Enter group name"
              placeholderTextColor={colors.text + '50'}
              maxLength={100}
              autoCapitalize="words"
            />
          </View>

          {/* Description Input */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Description (optional)</Text>
            <TextInput
              style={[
                styles.textArea,
                { color: colors.text, borderColor: colors.text + '20' },
              ]}
              value={description}
              onChangeText={setDescription}
              placeholder="Add a description for your group"
              placeholderTextColor={colors.text + '50'}
              maxLength={500}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>
              {description.length}/500
            </Text>
          </View>

          {/* Info */}
          <View style={[styles.infoBox, { backgroundColor: colors.tint + '10' }]}>
            <FontAwesome name="info-circle" size={16} color={colors.tint} />
            <Text style={[styles.infoText, { color: colors.tint }]}>
              Only group admins can edit group settings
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    opacity: 0.7,
  },
  saveButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  iconSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  groupIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    opacity: 0.8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    minHeight: 100,
  },
  charCount: {
    textAlign: 'right',
    fontSize: 12,
    opacity: 0.5,
    marginTop: 4,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 10,
    marginTop: 8,
  },
  infoText: {
    fontSize: 13,
    flex: 1,
  },
});
