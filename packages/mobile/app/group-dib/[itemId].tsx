/**
 * Group Dib Detail Screen - Manage group dibs and contributions
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
  View as RNView,
} from 'react-native';
import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, PageLoading, EmptyState, Badge, Divider } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function GroupDibDetailScreen() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [editingContribution, setEditingContribution] = useState(false);
  const [contributionInput, setContributionInput] = useState('');
  const colors = useThemeColors();
  const { user } = useAuth();
  const utils = trpc.useUtils();

  const groupDibQuery = trpc.dib.getGroupDibDetails.useQuery(
    { itemId: itemId! },
    { enabled: !!itemId && !!user }
  );

  const setContributionMutation = trpc.dib.setContribution.useMutation({
    onSuccess: () => {
      utils.dib.getGroupDibDetails.invalidate({ itemId });
      utils.dib.getMyDibs.invalidate();
      setEditingContribution(false);
      setContributionInput('');
      Alert.alert('Success', 'Contribution updated!');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const markSettledMutation = trpc.dib.markParticipantSettled.useMutation({
    onSuccess: () => {
      utils.dib.getGroupDibDetails.invalidate({ itemId });
      Alert.alert('Success', 'Payment status updated');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const markPurchasedMutation = trpc.dib.markGroupDibPurchased.useMutation({
    onSuccess: () => {
      utils.dib.getGroupDibDetails.invalidate({ itemId });
      utils.dib.getMyDibs.invalidate();
      Alert.alert('Success', 'Marked as purchased!');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const markPaidMutation = trpc.dib.markParticipantPaid.useMutation({
    onSuccess: () => {
      utils.dib.getGroupDibDetails.invalidate({ itemId });
      Alert.alert('Success', 'Payment status updated');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const disbandMutation = trpc.dib.disbandGroupDib.useMutation({
    onSuccess: () => {
      utils.dib.getGroupDibDetails.invalidate({ itemId });
      utils.dib.getMyDibs.invalidate();
      Alert.alert('Success', 'Group dib disbanded', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await groupDibQuery.refetch();
    setRefreshing(false);
  }, [groupDibQuery]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const handleSetContribution = () => {
    const amount = parseFloat(contributionInput);
    if (isNaN(amount) || amount < 1) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount of at least $1');
      return;
    }
    setContributionMutation.mutate({ itemId: itemId!, amount });
  };

  const handleToggleSettled = (participantUserId: string, currentlySettled: boolean) => {
    Alert.alert(
      currentlySettled ? 'Mark as Unsettled' : 'Mark as Settled',
      currentlySettled
        ? 'Mark this participant as not yet paid?'
        : 'Mark this participant as paid?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: currentlySettled ? 'Mark Unsettled' : 'Mark Settled',
          onPress: () =>
            markSettledMutation.mutate({
              itemId: itemId!,
              participantUserId,
              settled: !currentlySettled,
            }),
        },
      ]
    );
  };

  const handleMarkPurchased = () => {
    Alert.alert(
      'Mark as Purchased',
      'Mark this group dib as purchased? This indicates the item has been bought.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Purchased',
          onPress: () => markPurchasedMutation.mutate({ itemId: itemId!, purchased: true }),
        },
      ]
    );
  };

  const handleTogglePaid = (currentlyPaid: boolean) => {
    Alert.alert(
      currentlyPaid ? 'Mark as Not Paid' : 'Mark as Paid',
      currentlyPaid
        ? 'Mark yourself as not yet paid?'
        : 'Mark yourself as paid? The group leader will see this.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: currentlyPaid ? 'Mark Not Paid' : 'Mark Paid',
          onPress: () => markPaidMutation.mutate({ itemId: itemId!, paid: !currentlyPaid }),
        },
      ]
    );
  };

  const handleDisband = () => {
    Alert.alert(
      'Disband Group Dib',
      'This will remove the group dib and notify all participants. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disband',
          style: 'destructive',
          onPress: () => disbandMutation.mutate({ itemId: itemId! }),
        },
      ]
    );
  };

  if (groupDibQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Group Dib' }} />
        <PageLoading text="Loading group dib..." />
      </>
    );
  }

  if (!groupDibQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Group Dib' }} />
        <RNView style={[styles.container, { backgroundColor: colors.background }]}>
          <EmptyState
            icon={<Icon name="users" size="xl" color="muted" />}
            title="No Group Dib Found"
            description="This item doesn't have an active group dib."
            action={{ label: 'Go Back', onPress: () => router.back() }}
          />
        </RNView>
      </>
    );
  }

  const data = groupDibQuery.data;
  const currentUserParticipant = data.participants.find((p) => p.isCurrentUser);

  return (
    <>
      <Stack.Screen options={{ title: data.itemName }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Item Info Header */}
        <RNView style={[styles.headerCard, { borderColor: colors.secondary + '30', backgroundColor: colors.surface }]}>
          <RNView style={[styles.headerIcon, { backgroundColor: colors.secondary + '20' }]}>
            <Icon name="users" size="lg" customColor={colors.secondary} />
          </RNView>
          <Text variant="h3" style={styles.itemName}>{data.itemName}</Text>
          <Text variant="body" color="muted">
            For {data.recipient.displayName}
          </Text>
          {data.itemPrice > 0 && (
            <Text variant="h2" color="primary" style={styles.priceText}>
              {formatCurrency(data.itemPrice)}
            </Text>
          )}
        </RNView>

        {/* Contribution Breakdown */}
        {data.itemPrice > 0 && (
          <RNView style={styles.section}>
            <Text variant="caption" color="muted" weight="semibold" style={styles.sectionTitle}>
              CONTRIBUTION BREAKDOWN
            </Text>
            <RNView style={[styles.breakdownCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <RNView style={styles.breakdownRow}>
                <Text variant="body" color="muted">Total Price</Text>
                <Text variant="body" weight="semibold">{formatCurrency(data.itemPrice)}</Text>
              </RNView>
              <RNView style={styles.breakdownRow}>
                <Text variant="body" color="muted">Your Share</Text>
                <Text variant="body" weight="semibold" color="secondary">
                  {formatCurrency(data.yourContribution)}
                </Text>
              </RNView>
              <RNView style={styles.breakdownRow}>
                <Text variant="body" color="muted">Others' Total</Text>
                <Text variant="body" weight="semibold">{formatCurrency(data.othersTotal)}</Text>
              </RNView>
              <Divider style={styles.breakdownDivider} />
              <RNView style={styles.breakdownRow}>
                <Text variant="body" color="muted">Total Allocated</Text>
                <Text
                  variant="body"
                  weight="semibold"
                  style={data.totalAllocated >= data.itemPrice ? { color: colors.success } : undefined}
                >
                  {formatCurrency(data.totalAllocated)}
                </Text>
              </RNView>
              {data.remainingCapacity > 0 && (
                <RNView style={[styles.warningBanner, { backgroundColor: colors.warning + '20' }]}>
                  <Icon name="exclamation-triangle" size="sm" customColor={colors.warning} />
                  <Text variant="label" style={{ color: colors.warning }}>
                    {formatCurrency(data.remainingCapacity)} still needed
                  </Text>
                </RNView>
              )}
            </RNView>
          </RNView>
        )}

        {/* Your Contribution */}
        {data.isParticipant && data.itemPrice > 0 && (
          <RNView style={styles.section}>
            <Text variant="caption" color="muted" weight="semibold" style={styles.sectionTitle}>
              YOUR CONTRIBUTION
            </Text>
            <RNView style={[styles.contributionCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              {editingContribution ? (
                <RNView style={styles.editContributionContainer}>
                  <Text variant="caption" color="muted">
                    Enter your contribution amount (min $1)
                  </Text>
                  <RNView style={styles.inputRow}>
                    <Text variant="h3" style={styles.currencySymbol}>$</Text>
                    <TextInput
                      style={[styles.contributionInput, { color: colors.text, borderColor: colors.border }]}
                      value={contributionInput}
                      onChangeText={setContributionInput}
                      keyboardType="decimal-pad"
                      placeholder={data.dynamicEqualShare.toFixed(2)}
                      placeholderTextColor={colors.textMuted}
                      autoFocus
                    />
                  </RNView>
                  <RNView style={styles.editButtonsRow}>
                    <Pressable
                      style={[styles.cancelButton, { borderColor: colors.border }]}
                      onPress={() => {
                        setEditingContribution(false);
                        setContributionInput('');
                      }}
                    >
                      <Text variant="body" weight="medium">Cancel</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.saveButton, { backgroundColor: colors.primary }]}
                      onPress={handleSetContribution}
                      disabled={setContributionMutation.isPending}
                    >
                      {setContributionMutation.isPending ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text variant="body" weight="semibold" style={styles.saveButtonText}>Save</Text>
                      )}
                    </Pressable>
                  </RNView>
                </RNView>
              ) : (
                <RNView style={styles.currentContributionContainer}>
                  <RNView style={styles.contributionInfo}>
                    <Text variant="h2">{formatCurrency(data.yourContribution)}</Text>
                    {data.isYourContributionLocked ? (
                      <Badge variant="success" size="sm">
                        <RNView style={styles.lockedBadgeContent}>
                          <Icon name="lock" size="xs" customColor={colors.success} />
                          <Text variant="caption" style={{ color: colors.success }}>Locked</Text>
                        </RNView>
                      </Badge>
                    ) : (
                      <Text variant="caption" color="muted">(Equal split)</Text>
                    )}
                  </RNView>
                  <Pressable
                    style={[styles.editButton, { borderColor: colors.primary }]}
                    onPress={() => {
                      setContributionInput(data.yourContribution.toString());
                      setEditingContribution(true);
                    }}
                  >
                    <Icon name="pencil" size="sm" customColor={colors.primary} />
                    <Text variant="label" color="primary">Edit</Text>
                  </Pressable>
                </RNView>
              )}
            </RNView>
          </RNView>
        )}

        {/* Participants */}
        <RNView style={styles.section}>
          <Text variant="caption" color="muted" weight="semibold" style={styles.sectionTitle}>
            PARTICIPANTS ({data.currentParticipants})
          </Text>
          <RNView style={styles.participantsList}>
            {data.participants.map((participant) => (
              <RNView
                key={participant.id}
                style={[styles.participantCard, { borderColor: colors.border, backgroundColor: colors.surface }]}
              >
                <RNView style={styles.participantInfo}>
                  {participant.avatarUrl ? (
                    <Image source={{ uri: participant.avatarUrl }} style={styles.participantAvatar} />
                  ) : (
                    <RNView style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '20' }]}>
                      <Icon name="user" size="sm" customColor={colors.primary} />
                    </RNView>
                  )}
                  <RNView style={styles.participantDetails}>
                    <RNView style={styles.participantNameRow}>
                      <Text variant="body" weight="medium">
                        {participant.displayName}
                        {participant.isCurrentUser && ' (You)'}
                      </Text>
                      {participant.type === 'GROUP_INITIATOR' && (
                        <Badge variant="secondary" size="sm">
                          <RNView style={styles.initiatorBadgeContent}>
                            <Icon name="star" size="xs" customColor={colors.secondary} />
                            <Text variant="caption" style={{ color: colors.secondary }}>Leader</Text>
                          </RNView>
                        </Badge>
                      )}
                    </RNView>
                    <Text variant="caption" color="muted">
                      {formatCurrency(participant.contributionAmount)}
                      {participant.isContributionLocked && (
                        <Text style={{ color: colors.success }}> (locked)</Text>
                      )}
                    </Text>
                  </RNView>
                </RNView>

                {/* I paid toggle for participant */}
                {!data.isInitiator && participant.isCurrentUser && (
                  <Pressable
                    style={[
                      styles.settledButton,
                      { backgroundColor: colors.border },
                      participant.participantPurchased && { backgroundColor: colors.primary + '15' },
                    ]}
                    onPress={() => handleTogglePaid(participant.participantPurchased)}
                    disabled={markPaidMutation.isPending}
                  >
                    {markPaidMutation.isPending ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <Icon
                          name={participant.participantPurchased ? 'check-circle' : 'circle-o'}
                          size="sm"
                          customColor={participant.participantPurchased ? colors.primary : colors.textMuted}
                        />
                        <Text
                          variant="caption"
                          weight="medium"
                          style={{ color: participant.participantPurchased ? colors.primary : colors.textMuted }}
                        >
                          {participant.participantPurchased ? 'I Paid' : 'Mark Paid'}
                        </Text>
                      </>
                    )}
                  </Pressable>
                )}

                {/* Settlement status for initiator */}
                {data.isInitiator && !participant.isCurrentUser && (
                  <Pressable
                    style={[
                      styles.settledButton,
                      { backgroundColor: colors.border },
                      participant.participantSettled && { backgroundColor: colors.success + '15' },
                    ]}
                    onPress={() => handleToggleSettled(participant.userId, participant.participantSettled)}
                    disabled={markSettledMutation.isPending}
                  >
                    {markSettledMutation.isPending ? (
                      <ActivityIndicator size="small" color={colors.success} />
                    ) : (
                      <>
                        <Icon
                          name={participant.participantSettled ? 'check-circle' : 'circle-o'}
                          size="sm"
                          customColor={participant.participantSettled ? colors.success : colors.textMuted}
                        />
                        <Text
                          variant="caption"
                          weight="medium"
                          style={{ color: participant.participantSettled ? colors.success : colors.textMuted }}
                        >
                          {participant.participantSettled ? 'Settled' : 'Unsettled'}
                        </Text>
                      </>
                    )}
                  </Pressable>
                )}

                {/* Status badges for non-initiator viewing others */}
                {!data.isInitiator && !participant.isCurrentUser && participant.participantPurchased && (
                  <Badge variant="primary" size="sm">Paid</Badge>
                )}
                {!data.isInitiator && participant.participantSettled && (
                  <Badge variant="success" size="sm">Settled</Badge>
                )}
              </RNView>
            ))}
          </RNView>
        </RNView>

        {/* Actions for Initiator */}
        {data.isInitiator && (
          <RNView style={styles.section}>
            <Text variant="caption" color="muted" weight="semibold" style={styles.sectionTitle}>
              ACTIONS
            </Text>
            <RNView style={styles.actionsContainer}>
              <Pressable
                style={[styles.purchaseButton, { backgroundColor: colors.success }]}
                onPress={handleMarkPurchased}
                disabled={markPurchasedMutation.isPending}
              >
                {markPurchasedMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Icon name="check" size="md" customColor="#fff" />
                    <Text variant="body" weight="semibold" style={styles.purchaseButtonText}>
                      Mark as Purchased
                    </Text>
                  </>
                )}
              </Pressable>
              <Pressable
                style={[styles.disbandButton, { borderColor: colors.error }]}
                onPress={handleDisband}
                disabled={disbandMutation.isPending}
              >
                {disbandMutation.isPending ? (
                  <ActivityIndicator color={colors.error} />
                ) : (
                  <>
                    <Icon name="times" size="md" customColor={colors.error} />
                    <Text variant="body" weight="semibold" style={{ color: colors.error }}>
                      Disband
                    </Text>
                  </>
                )}
              </Pressable>
            </RNView>
          </RNView>
        )}

        {/* Tip */}
        <RNView style={[styles.tipCard, { backgroundColor: colors.primary + '10' }]}>
          <Icon name="lightbulb-o" size="md" customColor={colors.primary} />
          <Text variant="caption" color="muted" style={styles.tipText}>
            {data.isInitiator
              ? 'As the leader, you can track who has paid and mark the item as purchased when ready.'
              : 'Your contribution is split equally unless you set a custom amount. Coordinate with the group leader for payment.'}
          </Text>
        </RNView>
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
  headerCard: {
    alignItems: 'center',
    padding: spacing[6],
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    marginBottom: spacing[5],
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
  },
  itemName: {
    textAlign: 'center',
    marginBottom: spacing[1],
  },
  priceText: {
    marginTop: spacing[2],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[3],
    marginLeft: spacing[1],
  },
  breakdownCard: {
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2.5],
  },
  breakdownDivider: {
    marginVertical: spacing[3],
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[2.5],
    borderRadius: borderRadius.md,
    gap: spacing[2],
    marginTop: spacing[2],
  },
  contributionCard: {
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  currentContributionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contributionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  lockedBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing[1.5],
  },
  editContributionContainer: {
    gap: spacing[3],
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    marginRight: spacing[2],
  },
  contributionInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  editButtonsRow: {
    flexDirection: 'row',
    gap: spacing[2.5],
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  saveButton: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
  },
  participantsList: {
    gap: spacing[2.5],
  },
  participantCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  participantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  participantAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: spacing[3],
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  participantDetails: {
    flex: 1,
  },
  participantNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
    flexWrap: 'wrap',
  },
  initiatorBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  settledButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[2.5],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.md,
    gap: spacing[1.5],
  },
  actionsContainer: {
    gap: spacing[3],
  },
  purchaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2.5],
    paddingVertical: spacing[4],
    borderRadius: borderRadius.lg,
  },
  purchaseButtonText: {
    color: '#fff',
  },
  disbandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2.5],
    paddingVertical: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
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
