/**
 * Share Screen - Handle shared content from other apps
 * Allows user to select a wishlist and add a shared URL as a new item
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  View as RNView,
} from 'react-native';
import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Card, Button } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';
import { useAuth } from '@/lib/auth';

export default function ShareScreen() {
  const params = useLocalSearchParams<{ url?: string; text?: string }>();
  const colors = useThemeColors();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [selectedWishlistId, setSelectedWishlistId] = useState<string | null>(null);

  // Extract URL from params - could be in 'url' or 'text' param
  const sharedUrl = params.url || params.text || '';

  // Fetch user's wishlists
  const wishlistsQuery = trpc.wishlist.listByUser.useQuery({}, {
    enabled: isAuthenticated,
  });

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace({
        pathname: '/(auth)/login',
        params: { returnTo: `/share?url=${encodeURIComponent(sharedUrl)}` },
      });
    }
  }, [isAuthenticated, isAuthLoading, sharedUrl]);

  const handleContinue = () => {
    if (!selectedWishlistId) return;

    router.replace({
      pathname: '/wishlist/[id]/add-item',
      params: { id: selectedWishlistId, sharedUrl },
    });
  };

  const handleCreateWishlist = () => {
    router.push({
      pathname: '/create-wishlist',
      params: { returnTo: `/share?url=${encodeURIComponent(sharedUrl)}` },
    });
  };

  if (isAuthLoading) {
    return (
      <RNView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </RNView>
    );
  }

  const wishlists = wishlistsQuery.data ?? [];

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Add to Wishlist',
          presentation: 'modal',
          headerLeft: () => (
            <Pressable onPress={() => router.back()} style={styles.headerButton}>
              <Text color="primary">Cancel</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        {/* Shared URL Preview */}
        {sharedUrl && (
          <RNView style={[styles.urlPreview, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Icon name="link" size="md" color="primary" />
            <Text variant="body" numberOfLines={2} style={styles.urlText}>
              {sharedUrl}
            </Text>
          </RNView>
        )}

        <Text variant="h4" style={styles.sectionTitle}>
          Select a Wishlist
        </Text>
        <Text variant="body" color="muted" style={styles.sectionSubtitle}>
          Choose which wishlist to add this item to
        </Text>

        {wishlistsQuery.isLoading ? (
          <RNView style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </RNView>
        ) : wishlists.length === 0 ? (
          <RNView style={styles.emptyState}>
            <Icon name="list" size="xl" color="muted" />
            <Text variant="body" color="muted" style={styles.emptyText}>
              You don't have any wishlists yet
            </Text>
            <Button variant="primary" onPress={handleCreateWishlist}>
              Create Your First Wishlist
            </Button>
          </RNView>
        ) : (
          <RNView style={styles.wishlistList}>
            {wishlists.map((wishlist) => (
              <Pressable
                key={wishlist.id}
                onPress={() => setSelectedWishlistId(wishlist.id)}
              >
                <Card
                  style={
                    selectedWishlistId === wishlist.id
                      ? [styles.wishlistCard, { borderColor: colors.primary, borderWidth: 2 }]
                      : styles.wishlistCard
                  }
                >
                  <RNView style={styles.wishlistCardContent}>
                    <RNView style={styles.wishlistInfo}>
                      <Text variant="body" weight="semibold">
                        {wishlist.name}
                      </Text>
                      {wishlist.description && (
                        <Text variant="caption" color="muted" numberOfLines={1}>
                          {wishlist.description}
                        </Text>
                      )}
                    </RNView>
                    {selectedWishlistId === wishlist.id && (
                      <Icon name="check-circle" size="lg" color="primary" />
                    )}
                  </RNView>
                </Card>
              </Pressable>
            ))}
          </RNView>
        )}

        {wishlists.length > 0 && (
          <Button
            variant="primary"
            onPress={handleContinue}
            disabled={!selectedWishlistId}
            fullWidth
            style={styles.continueButton}
          >
            Continue
          </Button>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[8],
  },
  headerButton: {
    paddingHorizontal: spacing[2],
  },
  urlPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing[6],
  },
  urlText: {
    flex: 1,
  },
  sectionTitle: {
    marginBottom: spacing[1],
  },
  sectionSubtitle: {
    marginBottom: spacing[4],
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing[8],
    gap: spacing[4],
  },
  emptyText: {
    textAlign: 'center',
  },
  wishlistList: {
    gap: spacing[3],
  },
  wishlistCard: {
    padding: spacing[4],
  },
  wishlistCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wishlistInfo: {
    flex: 1,
    gap: spacing[0.5],
  },
  continueButton: {
    marginTop: spacing[6],
  },
});
