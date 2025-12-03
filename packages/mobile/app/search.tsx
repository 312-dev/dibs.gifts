/**
 * Search Screen - Search groups and wishlists
 */

import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  View as RNView,
} from 'react-native';
import { useState, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, PageLoading, EmptyState } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function SearchScreen() {
  const colors = useThemeColors();
  const [query, setQuery] = useState('');

  const groupsQuery = trpc.group.list.useQuery();
  const wishlistsQuery = trpc.wishlist.listByUser.useQuery({});

  const isLoading = groupsQuery.isLoading || wishlistsQuery.isLoading;

  const searchResults = useMemo(() => {
    const searchTerm = query.toLowerCase().trim();
    if (!searchTerm) return { groups: [], wishlists: [] };

    const groups = (groupsQuery.data ?? []).filter(
      (item) =>
        item.group.name.toLowerCase().includes(searchTerm) ||
        item.group.description?.toLowerCase().includes(searchTerm)
    );

    const wishlists = (wishlistsQuery.data ?? []).filter(
      (wishlist) =>
        wishlist.name.toLowerCase().includes(searchTerm) ||
        wishlist.description?.toLowerCase().includes(searchTerm)
    );

    return { groups, wishlists };
  }, [query, groupsQuery.data, wishlistsQuery.data]);

  const hasResults = searchResults.groups.length > 0 || searchResults.wishlists.length > 0;
  const hasQuery = query.trim().length > 0;

  return (
    <>
      <Stack.Screen options={{ title: 'Search' }} />
      <RNView style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Search Input */}
        <RNView style={styles.searchContainer}>
          <RNView style={[styles.searchInputContainer, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Icon name="search" size="sm" color="muted" style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search groups, wishlists..."
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={setQuery}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} style={styles.clearButton}>
                <Icon name="times-circle" size="md" color="muted" />
              </Pressable>
            )}
          </RNView>
        </RNView>

        {/* Results */}
        <ScrollView style={styles.results} contentContainerStyle={styles.resultsContent}>
          {isLoading ? (
            <PageLoading text="Searching..." />
          ) : !hasQuery ? (
            <EmptyState
              icon={<Icon name="search" size="xl" color="muted" />}
              title="Search Everything"
              description="Find groups, wishlists, and more by typing above"
            />
          ) : !hasResults ? (
            <EmptyState
              icon={<Icon name="frown-o" size="xl" color="muted" />}
              title="No Results"
              description={`No matches found for "${query}"`}
            />
          ) : (
            <>
              {/* Groups Results */}
              {searchResults.groups.length > 0 && (
                <RNView style={styles.section}>
                  <Text variant="caption" color="muted" weight="semibold" style={styles.sectionTitle}>
                    GROUPS ({searchResults.groups.length})
                  </Text>
                  {searchResults.groups.map((item) => (
                    <Pressable
                      key={item.group.id}
                      style={[styles.resultCard, { borderColor: colors.border, backgroundColor: colors.surface }]}
                      onPress={() => router.push(`/group/${item.group.id}`)}
                    >
                      <RNView style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
                        <Icon name="users" size="md" customColor={colors.primary} />
                      </RNView>
                      <RNView style={styles.resultContent}>
                        <Text variant="body" weight="medium" numberOfLines={1}>
                          {item.group.name}
                        </Text>
                        {item.group.description && (
                          <Text variant="caption" color="muted" numberOfLines={1}>
                            {item.group.description}
                          </Text>
                        )}
                      </RNView>
                      <Icon name="chevron-right" size="sm" color="muted" />
                    </Pressable>
                  ))}
                </RNView>
              )}

              {/* Wishlists Results */}
              {searchResults.wishlists.length > 0 && (
                <RNView style={styles.section}>
                  <Text variant="caption" color="muted" weight="semibold" style={styles.sectionTitle}>
                    WISHLISTS ({searchResults.wishlists.length})
                  </Text>
                  {searchResults.wishlists.map((wishlist) => (
                    <Pressable
                      key={wishlist.id}
                      style={[styles.resultCard, { borderColor: colors.border, backgroundColor: colors.surface }]}
                      onPress={() => router.push(`/wishlist/${wishlist.id}`)}
                    >
                      <RNView style={[styles.iconContainer, { backgroundColor: colors.warning + '15' }]}>
                        <Icon name="gift" size="md" customColor={colors.warning} />
                      </RNView>
                      <RNView style={styles.resultContent}>
                        <Text variant="body" weight="medium" numberOfLines={1}>
                          {wishlist.name}
                        </Text>
                        {wishlist.description && (
                          <Text variant="caption" color="muted" numberOfLines={1}>
                            {wishlist.description}
                          </Text>
                        )}
                      </RNView>
                      <Icon name="chevron-right" size="sm" color="muted" />
                    </Pressable>
                  ))}
                </RNView>
              )}
            </>
          )}
        </ScrollView>
      </RNView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    padding: spacing[4],
    paddingBottom: spacing[2],
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[3.5],
    height: 48,
  },
  searchIcon: {
    marginRight: spacing[2.5],
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    height: '100%',
  },
  clearButton: {
    padding: spacing[1],
  },
  results: {
    flex: 1,
  },
  resultsContent: {
    padding: spacing[4],
    paddingTop: spacing[2],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[2.5],
    marginLeft: spacing[1],
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing[2],
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
  },
  resultContent: {
    flex: 1,
  },
});
