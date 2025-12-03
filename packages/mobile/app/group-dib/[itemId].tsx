import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function GroupDibDetailScreen() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [editingContribution, setEditingContribution] = useState(false);
  const [contributionInput, setContributionInput] = useState('');
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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

  // Participant marks themselves as paid (matches web's "I paid" checkbox)
  const markPaidMutation = trpc.dib.markParticipantPaid.useMutation({
    onSuccess: () => {
      utils.dib.getGroupDibDetails.invalidate({ itemId });
      Alert.alert('Success', 'Payment status updated');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  // Initiator disbands the group dib (matches web's disband option)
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

  // Handler for participant to toggle their own "I paid" status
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

  // Handler for initiator to disband the group dib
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  if (!groupDibQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Group Dib' }} />
        <View style={styles.container}>
          <View style={styles.emptyState}>
            <FontAwesome name="users" size={48} color={colors.text + '30'} />
            <Text style={styles.emptyTitle}>No Group Dib Found</Text>
            <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
              This item doesn't have an active group dib.
            </Text>
            <TouchableOpacity
              style={[styles.backButton, { backgroundColor: colors.tint }]}
              onPress={() => router.back()}
            >
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </>
    );
  }

  const data = groupDibQuery.data;
  const currentUserParticipant = data.participants.find((p) => p.isCurrentUser);

  return (
    <>
      <Stack.Screen options={{ title: data.itemName }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Item Info Header */}
        <View style={[styles.headerCard, { borderColor: '#8b5cf6' + '30' }]}>
          <View style={[styles.headerIcon, { backgroundColor: '#8b5cf6' + '20' }]}>
            <FontAwesome name="users" size={24} color="#8b5cf6" />
          </View>
          <Text style={styles.itemName}>{data.itemName}</Text>
          <Text style={[styles.recipientText, { color: colors.text + '60' }]}>
            For {data.recipient.displayName}
          </Text>
          {data.itemPrice > 0 && (
            <Text style={[styles.priceText, { color: colors.tint }]}>
              {formatCurrency(data.itemPrice)}
            </Text>
          )}
        </View>

        {/* Contribution Breakdown */}
        {data.itemPrice > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contribution Breakdown</Text>
            <View style={[styles.breakdownCard, { borderColor: colors.text + '15' }]}>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.text + '60' }]}>
                  Total Price
                </Text>
                <Text style={styles.breakdownValue}>{formatCurrency(data.itemPrice)}</Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.text + '60' }]}>
                  Your Share
                </Text>
                <Text style={[styles.breakdownValue, { color: '#8b5cf6' }]}>
                  {formatCurrency(data.yourContribution)}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.text + '60' }]}>
                  Others' Total
                </Text>
                <Text style={styles.breakdownValue}>{formatCurrency(data.othersTotal)}</Text>
              </View>
              <View style={[styles.breakdownDivider, { backgroundColor: colors.text + '10' }]} />
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.text + '60' }]}>
                  Total Allocated
                </Text>
                <Text
                  style={[
                    styles.breakdownValue,
                    data.totalAllocated >= data.itemPrice && { color: '#22c55e' },
                  ]}
                >
                  {formatCurrency(data.totalAllocated)}
                </Text>
              </View>
              {data.remainingCapacity > 0 && (
                <View style={[styles.warningBanner, { backgroundColor: '#f59e0b' + '20' }]}>
                  <FontAwesome name="exclamation-triangle" size={14} color="#f59e0b" />
                  <Text style={[styles.warningText, { color: '#f59e0b' }]}>
                    {formatCurrency(data.remainingCapacity)} still needed
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Your Contribution */}
        {data.isParticipant && data.itemPrice > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Contribution</Text>
            <View style={[styles.contributionCard, { borderColor: colors.text + '15' }]}>
              {editingContribution ? (
                <View style={styles.editContributionContainer}>
                  <Text style={[styles.contributionHint, { color: colors.text + '60' }]}>
                    Enter your contribution amount (min $1)
                  </Text>
                  <View style={styles.inputRow}>
                    <Text style={styles.currencySymbol}>$</Text>
                    <TextInput
                      style={[styles.contributionInput, { color: colors.text, borderColor: colors.text + '20' }]}
                      value={contributionInput}
                      onChangeText={setContributionInput}
                      keyboardType="decimal-pad"
                      placeholder={data.dynamicEqualShare.toFixed(2)}
                      placeholderTextColor={colors.text + '40'}
                      autoFocus
                    />
                  </View>
                  <View style={styles.editButtonsRow}>
                    <TouchableOpacity
                      style={[styles.cancelButton, { borderColor: colors.text + '30' }]}
                      onPress={() => {
                        setEditingContribution(false);
                        setContributionInput('');
                      }}
                    >
                      <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.saveButton, { backgroundColor: colors.tint }]}
                      onPress={handleSetContribution}
                      disabled={setContributionMutation.isPending}
                    >
                      {setContributionMutation.isPending ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.saveButtonText}>Save</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.currentContributionContainer}>
                  <View style={styles.contributionInfo}>
                    <Text style={styles.contributionAmount}>
                      {formatCurrency(data.yourContribution)}
                    </Text>
                    {data.isYourContributionLocked ? (
                      <View style={[styles.lockedBadge, { backgroundColor: '#22c55e' + '20' }]}>
                        <FontAwesome name="lock" size={10} color="#22c55e" />
                        <Text style={[styles.lockedText, { color: '#22c55e' }]}>Locked</Text>
                      </View>
                    ) : (
                      <Text style={[styles.dynamicText, { color: colors.text + '50' }]}>
                        (Equal split)
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity
                    style={[styles.editButton, { borderColor: colors.tint }]}
                    onPress={() => {
                      setContributionInput(data.yourContribution.toString());
                      setEditingContribution(true);
                    }}
                  >
                    <FontAwesome name="pencil" size={14} color={colors.tint} />
                    <Text style={[styles.editButtonText, { color: colors.tint }]}>Edit</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Participants */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Participants ({data.currentParticipants})
          </Text>
          <View style={styles.participantsList}>
            {data.participants.map((participant) => (
              <View
                key={participant.id}
                style={[styles.participantCard, { borderColor: colors.text + '10' }]}
              >
                <View style={styles.participantInfo}>
                  {participant.avatarUrl ? (
                    <Image source={{ uri: participant.avatarUrl }} style={styles.participantAvatar} />
                  ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                      <FontAwesome name="user" size={14} color={colors.tint} />
                    </View>
                  )}
                  <View style={styles.participantDetails}>
                    <View style={styles.participantNameRow}>
                      <Text style={styles.participantName}>
                        {participant.displayName}
                        {participant.isCurrentUser && ' (You)'}
                      </Text>
                      {participant.type === 'GROUP_INITIATOR' && (
                        <View style={[styles.initiatorBadge, { backgroundColor: '#8b5cf6' + '20' }]}>
                          <FontAwesome name="star" size={8} color="#8b5cf6" />
                          <Text style={[styles.initiatorText, { color: '#8b5cf6' }]}>Leader</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.participantContribution, { color: colors.text + '60' }]}>
                      {formatCurrency(participant.contributionAmount)}
                      {participant.isContributionLocked && (
                        <Text style={{ color: '#22c55e' }}> (locked)</Text>
                      )}
                    </Text>
                  </View>
                </View>

                {/* "I paid" toggle for participant (their own row only) - matches web */}
                {!data.isInitiator && participant.isCurrentUser && (
                  <TouchableOpacity
                    style={[
                      styles.settledButton,
                      participant.participantPurchased && styles.settledButtonActive,
                    ]}
                    onPress={() => handleTogglePaid(participant.participantPurchased)}
                    disabled={markPaidMutation.isPending}
                  >
                    {markPaidMutation.isPending ? (
                      <ActivityIndicator size="small" color={participant.participantPurchased ? colors.tint : colors.text + '40'} />
                    ) : (
                      <>
                        <FontAwesome
                          name={participant.participantPurchased ? 'check-circle' : 'circle-o'}
                          size={16}
                          color={participant.participantPurchased ? colors.tint : colors.text + '40'}
                        />
                        <Text
                          style={[
                            styles.settledButtonText,
                            { color: participant.participantPurchased ? colors.tint : colors.text + '60' },
                          ]}
                        >
                          {participant.participantPurchased ? 'I Paid' : 'Mark Paid'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {/* Settlement status for initiator (others' rows) */}
                {data.isInitiator && !participant.isCurrentUser && (
                  <TouchableOpacity
                    style={[
                      styles.settledButton,
                      participant.participantSettled && styles.settledButtonActive,
                    ]}
                    onPress={() => handleToggleSettled(participant.userId, participant.participantSettled)}
                    disabled={markSettledMutation.isPending}
                  >
                    {markSettledMutation.isPending ? (
                      <ActivityIndicator size="small" color={participant.participantSettled ? '#22c55e' : colors.text + '40'} />
                    ) : (
                      <>
                        <FontAwesome
                          name={participant.participantSettled ? 'check-circle' : 'circle-o'}
                          size={16}
                          color={participant.participantSettled ? '#22c55e' : colors.text + '40'}
                        />
                        <Text
                          style={[
                            styles.settledButtonText,
                            { color: participant.participantSettled ? '#22c55e' : colors.text + '60' },
                          ]}
                        >
                          {participant.participantSettled ? 'Settled' : 'Unsettled'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {/* Show badges for participants to see others' status */}
                {!data.isInitiator && !participant.isCurrentUser && participant.participantPurchased && (
                  <View style={[styles.statusBadge, { backgroundColor: colors.tint + '20' }]}>
                    <Text style={[styles.statusBadgeText, { color: colors.tint }]}>Paid</Text>
                  </View>
                )}
                {!data.isInitiator && participant.participantSettled && (
                  <View style={[styles.statusBadge, { backgroundColor: '#22c55e' + '20' }]}>
                    <Text style={[styles.statusBadgeText, { color: '#22c55e' }]}>Settled</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Actions for Initiator */}
        {data.isInitiator && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Actions</Text>
            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={[styles.purchaseButton, { backgroundColor: '#22c55e' }]}
                onPress={handleMarkPurchased}
                disabled={markPurchasedMutation.isPending}
              >
                {markPurchasedMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <FontAwesome name="check" size={18} color="#fff" />
                    <Text style={styles.purchaseButtonText}>Mark as Purchased</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.disbandButton, { borderColor: '#ef4444' }]}
                onPress={handleDisband}
                disabled={disbandMutation.isPending}
              >
                {disbandMutation.isPending ? (
                  <ActivityIndicator color="#ef4444" />
                ) : (
                  <>
                    <FontAwesome name="times" size={18} color="#ef4444" />
                    <Text style={[styles.disbandButtonText, { color: '#ef4444' }]}>Disband</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Tip */}
        <View style={[styles.tipCard, { backgroundColor: colors.tint + '10' }]}>
          <FontAwesome name="lightbulb-o" size={16} color={colors.tint} />
          <Text style={[styles.tipText, { color: colors.text + '70' }]}>
            {data.isInitiator
              ? 'As the leader, you can track who has paid and mark the item as purchased when ready.'
              : 'Your contribution is split equally unless you set a custom amount. Coordinate with the group leader for payment.'}
          </Text>
        </View>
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
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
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
    marginBottom: 24,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  headerCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  itemName: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  recipientText: {
    fontSize: 14,
    marginBottom: 8,
  },
  priceText: {
    fontSize: 24,
    fontWeight: '700',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    opacity: 0.5,
    marginBottom: 12,
  },
  breakdownCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  breakdownLabel: {
    fontSize: 14,
  },
  breakdownValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  breakdownDivider: {
    height: 1,
    marginVertical: 12,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  warningText: {
    fontSize: 13,
    fontWeight: '500',
  },
  contributionCard: {
    padding: 16,
    borderRadius: 12,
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
    gap: 8,
  },
  contributionAmount: {
    fontSize: 22,
    fontWeight: '700',
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  lockedText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dynamicText: {
    fontSize: 13,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  editContributionContainer: {
    gap: 12,
  },
  contributionHint: {
    fontSize: 13,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '600',
    marginRight: 8,
  },
  contributionInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  editButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  participantsList: {
    gap: 10,
  },
  participantCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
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
    marginRight: 12,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  participantDetails: {
    flex: 1,
  },
  participantNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  participantName: {
    fontSize: 15,
    fontWeight: '500',
  },
  initiatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 3,
  },
  initiatorText: {
    fontSize: 10,
    fontWeight: '600',
  },
  participantContribution: {
    fontSize: 13,
    marginTop: 2,
  },
  settledButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  settledButtonActive: {
    backgroundColor: '#22c55e' + '15',
  },
  settledButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  actionsContainer: {
    gap: 12,
  },
  purchaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 12,
  },
  purchaseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  disbandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  disbandButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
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
