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

export default function EditWishlistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  // Fetch existing wishlist data
  const wishlistQuery = trpc.wishlist.getById.useQuery({ id: id! }, { enabled: !!id });

  const renameMutation = trpc.wishlist.rename.useMutation({
    onSuccess: () => {
      utils.wishlist.getById.invalidate({ id });
      utils.wishlist.listByUser.invalidate();
      Alert.alert('Success', 'Wishlist updated!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const archiveMutation = trpc.wishlist.archive.useMutation({
    onSuccess: () => {
      utils.wishlist.listByUser.invalidate();
      Alert.alert('Archived', 'Wishlist has been archived.', [
        { text: 'OK', onPress: () => router.replace('/(tabs)/wishlists') },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleArchive = () => {
    Alert.alert(
      'Archive Wishlist',
      'Are you sure you want to archive this wishlist? It will be hidden from your active wishlists.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: () => archiveMutation.mutate({ wishlistId: id! }),
        },
      ]
    );
  };

  // Populate form when wishlist data loads
  useEffect(() => {
    if (wishlistQuery.data) {
      setName(wishlistQuery.data.name || '');
      setDescription(wishlistQuery.data.description || '');
    }
  }, [wishlistQuery.data]);

  const handleSubmit = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a wishlist name');
      return;
    }

    renameMutation.mutate({
      wishlistId: id!,
      name: name.trim(),
    });
  };

  const isSubmitting = renameMutation.isPending;

  if (wishlistQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Wishlist', presentation: 'modal' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  if (!wishlistQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Wishlist', presentation: 'modal' }} />
        <View style={styles.loadingContainer}>
          <Text>Wishlist not found</Text>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Edit Wishlist',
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
            <View style={styles.field}>
              <Text style={styles.label}>Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="My Wishlist"
                placeholderTextColor={colors.text + '60'}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.text + '30' },
                ]}
                placeholder="What is this wishlist for?"
                placeholderTextColor={colors.text + '60'}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
              <Text style={[styles.hint, { color: colors.text + '50' }]}>
                Note: Description updates require settings access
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
              style={styles.archiveButton}
              onPress={handleArchive}
              disabled={archiveMutation.isPending}
              activeOpacity={0.7}
            >
              {archiveMutation.isPending ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <>
                  <FontAwesome name="archive" size={16} color="#ef4444" />
                  <Text style={styles.archiveButtonText}>Archive Wishlist</Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={styles.archiveHint}>
              Archived wishlists are hidden but can be restored later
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
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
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
  archiveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ef444440',
    gap: 8,
  },
  archiveButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '500',
  },
  archiveHint: {
    fontSize: 12,
    opacity: 0.5,
    textAlign: 'center',
    marginTop: 8,
  },
});
