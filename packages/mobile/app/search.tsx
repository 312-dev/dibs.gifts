import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useState, useMemo } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function SearchScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
      <View style={styles.container}>
        {/* Search Input */}
        <View style={styles.searchContainer}>
          <View style={[styles.searchInputContainer, { borderColor: colors.text + '20' }]}>
            <FontAwesome name="search" size={16} color={colors.text + '50'} style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search groups, wishlists..."
              placeholderTextColor={colors.text + '50'}
              value={query}
              onChangeText={setQuery}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} style={styles.clearButton}>
                <FontAwesome name="times-circle" size={18} color={colors.text + '40'} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Results */}
        <ScrollView style={styles.results} contentContainerStyle={styles.resultsContent}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.tint} />
            </View>
          ) : !hasQuery ? (
            <View style={styles.emptyState}>
              <FontAwesome name="search" size={48} color={colors.text + '20'} />
              <Text style={styles.emptyTitle}>Search Everything</Text>
              <Text style={styles.emptyText}>
                Find groups, wishlists, and more by typing above
              </Text>
            </View>
          ) : !hasResults ? (
            <View style={styles.emptyState}>
              <FontAwesome name="frown-o" size={48} color={colors.text + '20'} />
              <Text style={styles.emptyTitle}>No Results</Text>
              <Text style={styles.emptyText}>
                No matches found for "{query}"
              </Text>
            </View>
          ) : (
            <>
              {/* Groups Results */}
              {searchResults.groups.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    Groups ({searchResults.groups.length})
                  </Text>
                  {searchResults.groups.map((item) => (
                    <TouchableOpacity
                      key={item.group.id}
                      style={[styles.resultCard, { borderColor: colors.text + '15' }]}
                      activeOpacity={0.7}
                      onPress={() => router.push(`/group/${item.group.id}`)}
                    >
                      <View style={[styles.iconContainer, { backgroundColor: colors.tint + '15' }]}>
                        <FontAwesome name="users" size={18} color={colors.tint} />
                      </View>
                      <View style={styles.resultContent}>
                        <Text style={styles.resultTitle} numberOfLines={1}>
                          {item.group.name}
                        </Text>
                        {item.group.description && (
                          <Text style={styles.resultSubtitle} numberOfLines={1}>
                            {item.group.description}
                          </Text>
                        )}
                      </View>
                      <FontAwesome name="chevron-right" size={14} color={colors.text + '30'} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Wishlists Results */}
              {searchResults.wishlists.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    Wishlists ({searchResults.wishlists.length})
                  </Text>
                  {searchResults.wishlists.map((wishlist) => (
                    <TouchableOpacity
                      key={wishlist.id}
                      style={[styles.resultCard, { borderColor: colors.text + '15' }]}
                      activeOpacity={0.7}
                      onPress={() => router.push(`/wishlist/${wishlist.id}`)}
                    >
                      <View style={[styles.iconContainer, { backgroundColor: '#f59e0b15' }]}>
                        <FontAwesome name="gift" size={18} color="#f59e0b" />
                      </View>
                      <View style={styles.resultContent}>
                        <Text style={styles.resultTitle} numberOfLines={1}>
                          {wishlist.name}
                        </Text>
                        {wishlist.description && (
                          <Text style={styles.resultSubtitle} numberOfLines={1}>
                            {wishlist.description}
                          </Text>
                        )}
                      </View>
                      <FontAwesome name="chevron-right" size={14} color={colors.text + '30'} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    padding: 16,
    paddingBottom: 8,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    height: '100%',
  },
  clearButton: {
    padding: 4,
  },
  results: {
    flex: 1,
  },
  resultsContent: {
    padding: 16,
    paddingTop: 8,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
    maxWidth: 250,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    opacity: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  emoji: {
    fontSize: 20,
  },
  resultContent: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  resultSubtitle: {
    fontSize: 13,
    opacity: 0.6,
  },
});
