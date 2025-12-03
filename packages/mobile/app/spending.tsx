/**
 * Spending Screen - Spending analytics and budget tracking
 */

import { Stack } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  View as RNView,
} from 'react-native';
import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, PageLoading, EmptyState } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function SpendingScreen() {
  const colors = useThemeColors();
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
        <PageLoading text="Loading spending data..." />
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
    if (limit === null) return colors.primary;
    const ratio = spent / limit;
    if (ratio >= 1) return colors.error;
    if (ratio >= 0.8) return colors.warning;
    return colors.success;
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Spending Analytics' }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {spending.length === 0 ? (
          <EmptyState
            icon={<Icon name="pie-chart" size="xl" color="muted" />}
            title="No Spending Data"
            description="When you claim items from wishlists, your spending will be tracked here."
          />
        ) : (
          <>
            {/* Summary Cards */}
            <RNView style={styles.summaryRow}>
              <RNView style={[styles.summaryCard, { backgroundColor: colors.primary + '15' }]}>
                <Text variant="h2" style={{ color: colors.primary }}>
                  {formatCurrency(totalSpent)}
                </Text>
                <Text variant="caption" color="muted">Total Spent</Text>
              </RNView>
              <RNView style={[styles.summaryCard, { backgroundColor: colors.primary + '15' }]}>
                <Text variant="h2" style={{ color: colors.primary }}>{totalItems}</Text>
                <Text variant="caption" color="muted">Items Claimed</Text>
              </RNView>
            </RNView>

            {overLimit.length > 0 && (
              <RNView style={[styles.warningBanner, { backgroundColor: colors.error + '15' }]}>
                <Icon name="exclamation-triangle" size="md" customColor={colors.error} />
                <Text variant="label" style={{ color: colors.error }}>
                  {overLimit.length} person{overLimit.length !== 1 ? 's' : ''} over spend limit
                </Text>
              </RNView>
            )}

            {/* Spending by Person */}
            <RNView style={styles.section}>
              <Text variant="h4" style={styles.sectionTitle}>
                Spending by Person ({spending.length})
              </Text>
              <RNView style={styles.list}>
                {sortedSpending.map((person) => {
                  const hasLimit = person.spendLimit !== null;
                  const progressPercent = hasLimit
                    ? Math.min((person.totalSpent / person.spendLimit!) * 100, 100)
                    : 0;
                  const progressColor = getProgressColor(person.totalSpent, person.spendLimit);
                  const isOverLimit = hasLimit && person.totalSpent > person.spendLimit!;

                  return (
                    <RNView
                      key={person.ownerId}
                      style={[styles.personCard, { borderColor: colors.border, backgroundColor: colors.surface }]}
                    >
                      <RNView style={styles.personHeader}>
                        <RNView style={styles.personInfo}>
                          <RNView
                            style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '20' }]}
                          >
                            <Text variant="body" weight="semibold" style={{ color: colors.primary }}>
                              {person.ownerName?.[0]?.toUpperCase() || '?'}
                            </Text>
                          </RNView>
                          <RNView>
                            <Text variant="body" weight="medium">{person.ownerName}</Text>
                            <Text variant="caption" color="muted">
                              {person.itemsClaimed} item{person.itemsClaimed !== 1 ? 's' : ''} claimed
                            </Text>
                          </RNView>
                        </RNView>
                        <RNView style={styles.spendInfo}>
                          <Text
                            variant="body"
                            weight="semibold"
                            style={isOverLimit ? { color: colors.error } : undefined}
                          >
                            {formatCurrency(person.totalSpent)}
                          </Text>
                          {hasLimit && (
                            <Text variant="caption" color="muted">
                              of {formatCurrency(person.spendLimit!)}
                            </Text>
                          )}
                        </RNView>
                      </RNView>

                      {hasLimit && (
                        <RNView style={styles.progressContainer}>
                          <RNView style={[styles.progressBackground, { backgroundColor: colors.border }]}>
                            <RNView
                              style={[
                                styles.progressFill,
                                { backgroundColor: progressColor, width: `${progressPercent}%` },
                              ]}
                            />
                          </RNView>
                          {isOverLimit && (
                            <RNView style={styles.overLimitBadge}>
                              <Icon name="exclamation-circle" size="xs" customColor={colors.error} />
                              <Text variant="caption" style={{ color: colors.error }}>
                                {formatCurrency(person.totalSpent - person.spendLimit!)} over
                              </Text>
                            </RNView>
                          )}
                        </RNView>
                      )}
                    </RNView>
                  );
                })}
              </RNView>
            </RNView>

            {/* Tips */}
            <RNView style={[styles.tipCard, { backgroundColor: colors.primary + '10' }]}>
              <Icon name="lightbulb-o" size="md" customColor={colors.primary} />
              <Text variant="caption" color="muted" style={styles.tipText}>
                Set spend limits from the web app to help manage your gift budget for each person.
              </Text>
            </RNView>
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
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  summaryCard: {
    flex: 1,
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    gap: spacing[2.5],
    marginBottom: spacing[4],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[3],
  },
  list: {
    gap: spacing[2.5],
  },
  personCard: {
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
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
    marginRight: spacing[2.5],
  },
  spendInfo: {
    alignItems: 'flex-end',
  },
  progressContainer: {
    marginTop: spacing[3],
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
    gap: spacing[1],
    marginTop: spacing[1.5],
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    gap: spacing[2.5],
  },
  tipText: {
    flex: 1,
    lineHeight: 18,
  },
});
