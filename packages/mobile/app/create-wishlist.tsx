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

type WishlistType = 'BIRTHDAY' | 'CUSTOM';

const WISHLIST_TYPES: { type: WishlistType; label: string; icon: string; description: string }[] = [
  {
    type: 'BIRTHDAY',
    label: 'Birthday',
    icon: 'birthday-cake',
    description: 'A wishlist for your birthday',
  },
  {
    type: 'CUSTOM',
    label: 'Custom',
    icon: 'star',
    description: 'Any occasion or general wishlist',
  },
];

export default function CreateWishlistScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [selectedType, setSelectedType] = useState<WishlistType>('CUSTOM');

  const createMutation = trpc.wishlist.create.useMutation({
    onSuccess: (wishlist) => {
      utils.wishlist.listByUser.invalidate();
      Alert.alert('Success', 'Wishlist created!', [
        { text: 'View Wishlist', onPress: () => router.replace(`/wishlist/${wishlist.id}`) },
        { text: 'Done', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleSubmit = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a wishlist name');
      return;
    }

    createMutation.mutate({
      name: name.trim(),
      type: selectedType,
    });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Create Wishlist',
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
            {/* Name Input */}
            <View style={styles.field}>
              <Text style={styles.label}>Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="My Birthday Wishlist"
                placeholderTextColor={colors.text + '60'}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            {/* Type Selection */}
            <View style={styles.field}>
              <Text style={styles.label}>Type</Text>
              <View style={styles.typeGrid}>
                {WISHLIST_TYPES.map((item) => (
                  <TouchableOpacity
                    key={item.type}
                    style={[
                      styles.typeCard,
                      { borderColor: colors.text + '20' },
                      selectedType === item.type && {
                        borderColor: colors.tint,
                        backgroundColor: colors.tint + '10',
                      },
                    ]}
                    onPress={() => setSelectedType(item.type)}
                  >
                    <FontAwesome
                      name={item.icon as any}
                      size={28}
                      color={selectedType === item.type ? colors.tint : colors.text + '60'}
                    />
                    <Text
                      style={[
                        styles.typeLabel,
                        selectedType === item.type && { color: colors.tint },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text style={styles.typeDescription}>{item.description}</Text>
                  </TouchableOpacity>
                ))}
              </View>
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
              <Text style={styles.submitButtonText}>Create Wishlist</Text>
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
  typeGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  typeCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    gap: 8,
  },
  typeLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  typeDescription: {
    fontSize: 11,
    opacity: 0.5,
    textAlign: 'center',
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
