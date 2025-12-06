/**
 * Edit Wishlist Screen - Rename and manage wishlist settings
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
import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, PageLoading, Divider } from '@/components/ui';
import { RadioGroup } from '@/components/ui/Switch';
import { spacing, borderRadius } from '@dibgifts/shared';

// Normalize deprecated visibility values to current options
function normalizeVisibility(
  vis: string
): 'PRIVATE' | 'MUTUAL_GROUP_MEMBERS' | 'PUBLIC' {
  if (vis === 'PUBLIC') return 'PUBLIC';
  if (vis === 'PRIVATE') return 'PRIVATE';
  // ALL_MY_GROUPS, GROUPS_AND_LINK, SPECIFIC_GROUPS -> MUTUAL_GROUP_MEMBERS
  return 'MUTUAL_GROUP_MEMBERS';
}

export default function EditWishlistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'PRIVATE' | 'MUTUAL_GROUP_MEMBERS' | 'PUBLIC'>('MUTUAL_GROUP_MEMBERS');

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

  const updateVisibilityMutation = trpc.wishlist.updateVisibility.useMutation({
    onSuccess: () => {
      utils.wishlist.getById.invalidate({ id });
      utils.wishlist.listByUser.invalidate();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
      // Reset to server value on error
      if (wishlistQuery.data) {
        setVisibility(normalizeVisibility(wishlistQuery.data.visibility));
      }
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

  useEffect(() => {
    if (wishlistQuery.data) {
      setName(wishlistQuery.data.name || '');
      setDescription(wishlistQuery.data.description || '');
      setVisibility(normalizeVisibility(wishlistQuery.data.visibility));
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

  const handleVisibilityChange = (newVisibility: 'PRIVATE' | 'MUTUAL_GROUP_MEMBERS' | 'PUBLIC') => {
    setVisibility(newVisibility);
    updateVisibilityMutation.mutate({
      wishlistId: id!,
      visibility: newVisibility,
    });
  };

  const visibilityOptions = [
    {
      value: 'PRIVATE' as const,
      label: 'Private',
      description: 'Only you can view this list',
    },
    {
      value: 'MUTUAL_GROUP_MEMBERS' as const,
      label: 'Mutual group members',
      description: 'Only people who share a group with you',
    },
    {
      value: 'PUBLIC' as const,
      label: 'Anyone with link',
      description: 'Anyone with the link can view',
    },
  ];

  const isEventWishlist = !!wishlistQuery.data?.event;

  const isSubmitting = renameMutation.isPending;

  if (wishlistQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Wishlist', presentation: 'modal' }} />
        <PageLoading text="Loading wishlist..." />
      </>
    );
  }

  if (!wishlistQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Wishlist', presentation: 'modal' }} />
        <RNView style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
          <Text variant="body" color="muted">Wishlist not found</Text>
        </RNView>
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
            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="My Wishlist"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </RNView>

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Description</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                ]}
                placeholder="What is this wishlist for?"
                placeholderTextColor={colors.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
              <Text variant="caption" color="muted" style={styles.hint}>
                Note: Description updates require settings access
              </Text>
            </RNView>
          </RNView>

          {/* Visibility Section - only for personal (non-event) lists */}
          {!isEventWishlist && (
            <RNView style={styles.visibilitySection}>
              <RNView style={styles.visibilityHeader}>
                <Text variant="label" color="muted">Visibility</Text>
                {updateVisibilityMutation.isPending && (
                  <ActivityIndicator size="small" color={colors.primary} />
                )}
              </RNView>
              <RNView
                style={[
                  styles.visibilityCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <RadioGroup
                  value={visibility}
                  onValueChange={handleVisibilityChange}
                  options={visibilityOptions}
                />
              </RNView>
              <Text variant="caption" color="muted" style={styles.visibilityHint}>
                Controls who can see this list and its items
              </Text>
            </RNView>
          )}

          {isEventWishlist && (
            <RNView style={styles.visibilitySection}>
              <Text variant="label" color="muted">Visibility</Text>
              <RNView
                style={[
                  styles.eventVisibilityCard,
                  { backgroundColor: colors.base200, borderColor: colors.border },
                ]}
              >
                <Icon name="users" size="sm" color="muted" />
                <Text variant="bodySm" color="muted">
                  Event lists are always visible to group members
                </Text>
              </RNView>
            </RNView>
          )}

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
            <Text variant="label" style={[styles.dangerTitle, { color: colors.error }]}>
              Danger Zone
            </Text>
            <Pressable
              style={[styles.archiveButton, { borderColor: colors.error + '40' }]}
              onPress={handleArchive}
              disabled={archiveMutation.isPending}
            >
              {archiveMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <>
                  <Icon name="archive" size="sm" customColor={colors.error} />
                  <Text variant="body" weight="medium" style={{ color: colors.error }}>
                    Archive Wishlist
                  </Text>
                </>
              )}
            </Pressable>
            <Text variant="caption" color="muted" style={styles.archiveHint}>
              Archived wishlists are hidden but can be restored later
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
  headerButton: {
    paddingHorizontal: spacing[2],
  },
  form: {
    gap: spacing[5],
  },
  field: {
    gap: spacing[1.5],
  },
  label: {
    marginLeft: spacing[1],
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
    marginBottom: spacing[3],
  },
  archiveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[2],
  },
  archiveHint: {
    textAlign: 'center',
    marginTop: spacing[2],
  },
  visibilitySection: {
    marginTop: spacing[6],
    gap: spacing[2],
  },
  visibilityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginLeft: spacing[1],
  },
  visibilityCard: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[3],
  },
  visibilityHint: {
    marginLeft: spacing[1],
  },
  eventVisibilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
  },
});
