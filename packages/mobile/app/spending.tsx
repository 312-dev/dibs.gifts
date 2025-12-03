import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function SpendingScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [refreshing, setRefreshing] = useState(false);

  const spendingQuery = trpc.spend.getMySpendingOverview.useQuery();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await spendingQuery.refetch();
    setRefreshing(false);
  }, [spendingQuery]);

  if (spendingQuery.isLoading && !refreshing) {
    return (
      <>
        <Stack.Screen options={{ title: 'Spending Analytics' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  const spending = spendingQuery.data ?? [];

  // Calculate totals
  const totalSpent = spending.reduce((sum, s) => sum + s.totalSpent, 0);
  const totalItems = spending.reduce((sum, s) => sum + s.itemsClaimed, 0);
  const withLimits = spending.filter((s) => s.spendLimit !== null);
  const overLimit = withLimits.filter((s) => s.spendLimit !== null && s.totalSpent > s.spendLimit);

  // Sort by total spent descending
  const sortedSpending = [...spending].sort((a, b) => b.totalSpent - a.totalSpent);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getProgressColor = (spent: number, limit: number | null) => {
    if (limit === null) return colors.tint;
    const ratio = spent / limit;
    if (ratio >= 1) return '#ef4444';
    if (ratio >= 0.8) return '#f59e0b';
    return '#22c55e';
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Spending Analytics' }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {spending.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesome name="pie-chart" size={48} color={colors.text + '30'} />
            <Text style={styles.emptyTitle}>No Spending Data</Text>
            <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
              When you claim items from wishlists, your spending will be tracked here.
            </Text>
          </View>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryRow}>
              <View style={[styles.summaryCard, { backgroundColor: colors.tint + '15' }]}>
                <Text style={[styles.summaryValue, { color: colors.tint }]}>
                  {formatCurrency(totalSpent)}
                </Text>
                <Text style={[styles.summaryLabel, { color: colors.text + '60' }]}>
                  Total Spent
                </Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: colors.tint + '15' }]}>
                <Text style={[styles.summaryValue, { color: colors.tint }]}>{totalItems}</Text>
                <Text style={[styles.summaryLabel, { color: colors.text + '60' }]}>Items Claimed</Text>
              </View>
            </View>

            {overLimit.length > 0 && (
              <View style={[styles.warningBanner, { backgroundColor: '#ef444420' }]}>
                <FontAwesome name="exclamation-triangle" size={16} color="#ef4444" />
                <Text style={[styles.warningText, { color: '#ef4444' }]}>
                  {overLimit.length} person{overLimit.length !== 1 ? 's' : ''} over spend limit
                </Text>
              </View>
            )}

            {/* Spending by Person */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Spending by Person ({spending.length})
              </Text>
              <View style={styles.list}>
                {sortedSpending.map((person) => {
                  const hasLimit = person.spendLimit !== null;
                  const progressPercent = hasLimit
                    ? Math.min((person.totalSpent / person.spendLimit!) * 100, 100)
                    : 0;
                  const progressColor = getProgressColor(person.totalSpent, person.spendLimit);
                  const isOverLimit = hasLimit && person.totalSpent > person.spendLimit!;

                  return (
                    <View
                      key={person.ownerId}
                      style={[styles.personCard, { borderColor: colors.text + '15' }]}
                    >
                      <View style={styles.personHeader}>
                        <View style={styles.personInfo}>
                          <View
                            style={[
                              styles.avatarPlaceholder,
                              { backgroundColor: colors.tint + '20' },
                            ]}
                          >
                            <Text style={[styles.avatarInitial, { color: colors.tint }]}>
                              {person.ownerName?.[0]?.toUpperCase() || '?'}
                            </Text>
                          </View>
                          <View>
                            <Text style={styles.personName}>{person.ownerName}</Text>
                            <Text style={[styles.personStats, { color: colors.text + '60' }]}>
                              {person.itemsClaimed} item{person.itemsClaimed !== 1 ? 's' : ''} claimed
                            </Text>
                          </View>
                        </View>
                        <View style={styles.spendInfo}>
                          <Text
                            style={[
                              styles.spentAmount,
                              isOverLimit && { color: '#ef4444' },
                            ]}
                          >
                            {formatCurrency(person.totalSpent)}
                          </Text>
                          {hasLimit && (
                            <Text style={[styles.limitText, { color: colors.text + '50' }]}>
                              of {formatCurrency(person.spendLimit!)}
                            </Text>
                          )}
                        </View>
                      </View>

                      {hasLimit && (
                        <View style={styles.progressContainer}>
                          <View
                            style={[
                              styles.progressBackground,
                              { backgroundColor: colors.text + '10' },
                            ]}
                          >
                            <View
                              style={[
                                styles.progressFill,
                                {
                                  backgroundColor: progressColor,
                                  width: `${progressPercent}%`,
                                },
                              ]}
                            />
                          </View>
                          {isOverLimit && (
                            <View style={styles.overLimitBadge}>
                              <FontAwesome
                                name="exclamation-circle"
                                size={12}
                                color="#ef4444"
                              />
                              <Text style={styles.overLimitText}>
                                {formatCurrency(person.totalSpent - person.spendLimit!)} over
                              </Text>
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Tips */}
            <View style={[styles.tipCard, { backgroundColor: colors.tint + '10' }]}>
              <FontAwesome name="lightbulb-o" size={16} color={colors.tint} />
              <Text style={[styles.tipText, { color: colors.text + '70' }]}>
                Set spend limits from the web app to help manage your gift budget for each person.
              </Text>
            </View>
          </>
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
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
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
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  summaryLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    gap: 10,
    marginBottom: 16,
  },
  warningText: {
    fontWeight: '500',
    fontSize: 14,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  list: {
    gap: 10,
  },
  personCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  personHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  personInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '600',
  },
  personName: {
    fontSize: 15,
    fontWeight: '500',
  },
  personStats: {
    fontSize: 12,
    marginTop: 2,
  },
  spendInfo: {
    alignItems: 'flex-end',
  },
  spentAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  limitText: {
    fontSize: 12,
    marginTop: 2,
  },
  progressContainer: {
    marginTop: 12,
  },
  progressBackground: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  overLimitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  overLimitText: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '500',
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
