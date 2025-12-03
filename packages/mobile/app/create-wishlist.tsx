/**
 * Create Wishlist Screen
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
  const colors = useThemeColors();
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
            {/* Name Input */}
            <RNView style={styles.field}>
              <Text variant="label" style={styles.label}>Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="My Birthday Wishlist"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </RNView>

            {/* Type Selection */}
            <RNView style={styles.field}>
              <Text variant="label" style={styles.label}>Type</Text>
              <RNView style={styles.typeGrid}>
                {WISHLIST_TYPES.map((item) => (
                  <Pressable
                    key={item.type}
                    style={[
                      styles.typeCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      selectedType === item.type && {
                        borderColor: colors.primary,
                        backgroundColor: colors.primary + '10',
                      },
                    ]}
                    onPress={() => setSelectedType(item.type)}
                  >
                    <Icon
                      name={item.icon as any}
                      size="lg"
                      customColor={selectedType === item.type ? colors.primary : colors.textMuted}
                    />
                    <Text
                      variant="body"
                      weight="semibold"
                      style={selectedType === item.type ? { color: colors.primary } : undefined}
                    >
                      {item.label}
                    </Text>
                    <Text variant="caption" color="muted" style={styles.typeDescription}>
                      {item.description}
                    </Text>
                  </Pressable>
                ))}
              </RNView>
            </RNView>
          </RNView>

          <Button
            variant="primary"
            onPress={handleSubmit}
            disabled={createMutation.isPending}
            fullWidth
            style={styles.submitButton}
          >
            {createMutation.isPending ? 'Creating...' : 'Create Wishlist'}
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
  typeGrid: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  typeCard: {
    flex: 1,
    padding: spacing[4],
    borderRadius: borderRadius.md,
    borderWidth: 2,
    alignItems: 'center',
    gap: spacing[2],
  },
  typeDescription: {
    textAlign: 'center',
  },
  submitButton: {
    marginTop: spacing[8],
  },
});
