/**
 * GroupsSkeleton Component - Skeleton loader for Groups screen
 *
 * Shows a placeholder loading state while groups data is being fetched.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from './Loading';
import { spacing, borderRadius } from '@dibgifts/shared';

export interface GroupsSkeletonProps {
  /** Number of skeleton cards to show */
  count?: number;
}

function GroupCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton circle height={48} />
      <View style={styles.content}>
        <Skeleton width={150} height={18} />
        <Skeleton width={100} height={14} style={styles.line2} />
      </View>
      <Skeleton width={60} height={24} radius={borderRadius.sm} />
    </View>
  );
}

export function GroupsSkeleton({ count = 4 }: GroupsSkeletonProps) {
  return (
    <View style={styles.container}>
      {/* Section header skeleton */}
      <Skeleton width={100} height={16} style={styles.sectionHeader} />

      {/* Card skeletons */}
      {Array.from({ length: count }).map((_, index) => (
        <GroupCardSkeleton key={index} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing[4],
    gap: spacing[3],
  },
  sectionHeader: {
    marginBottom: spacing[1],
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    gap: spacing[3],
    borderRadius: borderRadius.lg,
  },
  content: {
    flex: 1,
    gap: spacing[1],
  },
  line2: {
    marginTop: spacing[1],
  },
});

export default GroupsSkeleton;
