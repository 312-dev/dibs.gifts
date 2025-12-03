/**
 * Account Settings Screen - Comprehensive account management
 */

import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
  RefreshControl,
  Linking,
  View as RNView,
} from 'react-native';
import { useState, useCallback, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, PageLoading, Divider, Badge } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

type ExpandedSection = 'password' | 'email' | 'address' | 'preferences' | 'avatar' | 'payment' | null;

export default function AccountSettingsScreen() {
  const colors = useThemeColors();
  const { user, signOut } = useAuth();
  const utils = trpc.useUtils();
  const [refreshing, setRefreshing] = useState(false);
  const [expandedSection, setExpandedSection] = useState<ExpandedSection>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Email state
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');

  // Address state
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [country, setCountry] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');

  // Gift preferences state
  const [giftPreferences, setGiftPreferences] = useState('');

  // Payment methods state (for group dibs)
  const [venmo, setVenmo] = useState('');
  const [paypal, setPaypal] = useState('');
  const [zelle, setZelle] = useState('');
  const [cashapp, setCashapp] = useState('');

  // Avatar style state (matches web: thumbs, avataaars, bottts, lorelei)
  const [avatarStyle, setAvatarStyle] = useState<'thumbs' | 'avataaars' | 'bottts' | 'lorelei'>('thumbs');

  // Queries
  const accountQuery = trpc.user.getAccountPageData.useQuery();
  const shippingQuery = trpc.user.getShippingAddress.useQuery();
  const groupDibPrefsQuery = trpc.user.getGroupDibPreferences.useQuery();

  // Mutations
  const setPasswordMutation = trpc.user.setPassword.useMutation({
    onSuccess: () => {
      Alert.alert('Success', 'Password has been set');
      clearPasswordFields();
      utils.user.getAccountPageData.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const changePasswordMutation = trpc.user.changePassword.useMutation({
    onSuccess: () => {
      Alert.alert('Success', 'Password has been changed');
      clearPasswordFields();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const removePasswordMutation = trpc.user.removePassword.useMutation({
    onSuccess: () => {
      Alert.alert('Success', 'Password has been removed. You can now use magic link to sign in.');
      clearPasswordFields();
      utils.user.getAccountPageData.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const initiateEmailChangeMutation = trpc.user.initiateEmailChange.useMutation({
    onSuccess: () => {
      Alert.alert(
        'Verification Sent',
        'A verification email has been sent to your new email address. Please click the link to confirm the change.'
      );
      setNewEmail('');
      setEmailPassword('');
      utils.user.getAccountPageData.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const cancelEmailChangeMutation = trpc.user.cancelEmailChange.useMutation({
    onSuccess: () => {
      Alert.alert('Cancelled', 'Email change request has been cancelled.');
      utils.user.getAccountPageData.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const updateShippingMutation = trpc.user.updateShippingAddress.useMutation({
    onSuccess: () => {
      Alert.alert('Success', 'Shipping address updated');
      utils.user.getShippingAddress.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const updateProfileMutation = trpc.user.updateProfile.useMutation({
    onSuccess: () => {
      Alert.alert('Success', 'Gift preferences updated');
      utils.user.getAccountPageData.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const updateAvatarStyleMutation = trpc.user.updateProfile.useMutation({
    onSuccess: () => {
      utils.user.getAccountPageData.invalidate();
      utils.user.me.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const regenerateAvatarMutation = trpc.user.regenerateAvatar.useMutation({
    onSuccess: () => {
      utils.user.getAccountPageData.invalidate();
      utils.user.me.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const removeAvatarMutation = trpc.user.removeCustomAvatar.useMutation({
    onSuccess: () => {
      Alert.alert('Success', 'Custom avatar removed');
      utils.user.getAccountPageData.invalidate();
      utils.user.me.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const requestDeletionMutation = trpc.user.requestAccountDeletion.useMutation({
    onSuccess: (data) => {
      Alert.alert(
        'Account Scheduled for Deletion',
        `Your account will be permanently deleted in ${data.daysRemaining} days. You can cancel this from your account settings.`
      );
      utils.user.getAccountPageData.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const cancelDeletionMutation = trpc.user.cancelAccountDeletion.useMutation({
    onSuccess: () => {
      Alert.alert('Cancelled', 'Account deletion has been cancelled.');
      utils.user.getAccountPageData.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const updateGroupDibPrefsMutation = trpc.user.updateGroupDibPreferences.useMutation({
    onSuccess: () => {
      Alert.alert('Success', 'Payment methods updated');
      utils.user.getGroupDibPreferences.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const clearPasswordFields = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([accountQuery.refetch(), shippingQuery.refetch()]);
    setRefreshing(false);
  }, [accountQuery, shippingQuery]);

  // Load shipping address into form when expanded
  const handleExpandAddress = () => {
    if (expandedSection === 'address') {
      setExpandedSection(null);
    } else {
      const addr = shippingQuery.data;
      if (addr) {
        setStreet(addr.street || '');
        setCity(addr.city || '');
        setState(addr.state || '');
        setZipCode(addr.zipCode || '');
        setCountry(addr.country || '');
        setSpecialInstructions(addr.specialInstructions || '');
      }
      setExpandedSection('address');
    }
  };

  // Load gift preferences when expanded
  const handleExpandPreferences = () => {
    if (expandedSection === 'preferences') {
      setExpandedSection(null);
    } else {
      setGiftPreferences(accountQuery.data?.user?.giftPreferences || '');
      setExpandedSection('preferences');
    }
  };

  const handleSetPassword = () => {
    if (!newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    setPasswordMutation.mutate({ password: newPassword, confirmPassword });
  };

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword, confirmPassword });
  };

  const handleRemovePassword = () => {
    Alert.alert(
      'Remove Password',
      'Are you sure? You will only be able to sign in using magic link.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            if (!currentPassword) {
              Alert.alert('Error', 'Please enter your current password');
              return;
            }
            removePasswordMutation.mutate({ currentPassword });
          },
        },
      ]
    );
  };

  const handleInitiateEmailChange = () => {
    if (!newEmail) {
      Alert.alert('Error', 'Please enter a new email address');
      return;
    }
    initiateEmailChangeMutation.mutate({
      newEmail,
      currentPassword: accountQuery.data?.hasPassword ? emailPassword : undefined,
    });
  };

  const handleUpdateAddress = () => {
    updateShippingMutation.mutate({
      street,
      city,
      state,
      zipCode,
      country,
      specialInstructions: specialInstructions || undefined,
    });
  };

  const handleUpdatePreferences = () => {
    updateProfileMutation.mutate({ giftPreferences });
  };

  // Load payment methods when expanded
  const handleExpandPayment = () => {
    if (expandedSection === 'payment') {
      setExpandedSection(null);
    } else {
      const prefs = groupDibPrefsQuery.data;
      if (prefs?.paymentMethods) {
        setVenmo(prefs.paymentMethods.venmo || '');
        setPaypal(prefs.paymentMethods.paypal || '');
        setZelle(prefs.paymentMethods.zelle || '');
        setCashapp(prefs.paymentMethods.cashapp || '');
      }
      setExpandedSection('payment');
    }
  };

  const handleUpdatePaymentMethods = () => {
    updateGroupDibPrefsMutation.mutate({
      paymentMethods: {
        venmo: venmo || undefined,
        paypal: paypal || undefined,
        zelle: zelle || undefined,
        cashapp: cashapp || undefined,
      },
    });
  };

  const handleAvatarStyleChange = (newStyle: typeof avatarStyle) => {
    setAvatarStyle(newStyle);
    updateAvatarStyleMutation.mutate({ avatarStyle: newStyle });
  };

  // Load avatar style from account data
  useEffect(() => {
    if (accountQuery.data?.user?.avatarStyle) {
      setAvatarStyle(accountQuery.data.user.avatarStyle as typeof avatarStyle);
    }
  }, [accountQuery.data?.user?.avatarStyle]);

  const handleRequestDeletion = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This will schedule your account for permanent deletion after a 7-day grace period.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (accountQuery.data?.hasPassword) {
              Alert.prompt(
                'Confirm Password',
                'Enter your password to confirm account deletion',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: (password?: string) => {
                      requestDeletionMutation.mutate({ password });
                    },
                  },
                ],
                'secure-text'
              );
            } else {
              requestDeletionMutation.mutate({});
            }
          },
        },
      ]
    );
  };

  if (accountQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Account Settings' }} />
        <PageLoading text="Loading account..." />
      </>
    );
  }

  const account = accountQuery.data;
  const userData = account?.user;
  const hasPassword = account?.hasPassword;
  const pendingEmail = account?.pendingEmailChange;
  const deletionStatus = account?.deletionStatus;

  return (
    <>
      <Stack.Screen options={{ title: 'Account Settings' }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Profile Header */}
        <RNView style={styles.profileHeader}>
          <Pressable
            onPress={() => setExpandedSection(expandedSection === 'avatar' ? null : 'avatar')}
          >
            {userData?.customAvatarUrl ? (
              <Image source={{ uri: userData.customAvatarUrl }} style={styles.avatar} />
            ) : userData?.generatedAvatarUrl ? (
              <Image source={{ uri: userData.generatedAvatarUrl }} style={styles.avatar} />
            ) : (
              <RNView style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '20' }]}>
                <Icon name="user" size="xl" customColor={colors.primary} />
              </RNView>
            )}
            <RNView style={[styles.editAvatarBadge, { backgroundColor: colors.primary }]}>
              <Icon name="camera" size="xs" customColor="#fff" />
            </RNView>
          </Pressable>
          <Text variant="h3" style={styles.displayName}>{userData?.displayName || 'User'}</Text>
          <Text variant="body" color="muted">{userData?.email || user?.email}</Text>
        </RNView>

        {/* Avatar Section (Expanded) */}
        {expandedSection === 'avatar' && (
          <RNView style={[styles.expandedSection, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Text variant="h4" style={styles.expandedTitle}>Avatar Settings</Text>

            {/* Avatar Style Selector - only show when no custom avatar */}
            {!userData?.customAvatarUrl && (
              <RNView style={styles.avatarStyleSection}>
                <Text variant="label" color="muted" style={styles.avatarStyleLabel}>
                  Avatar Style
                </Text>
                <RNView style={styles.avatarStylePicker}>
                  {(['thumbs', 'avataaars', 'bottts', 'lorelei'] as const).map((style) => (
                    <Pressable
                      key={style}
                      style={[
                        styles.styleOption,
                        { borderColor: colors.border },
                        avatarStyle === style && { borderColor: colors.primary, backgroundColor: colors.primary + '10' },
                      ]}
                      onPress={() => handleAvatarStyleChange(style)}
                      disabled={updateAvatarStyleMutation.isPending}
                    >
                      <Text
                        variant="label"
                        style={{ color: avatarStyle === style ? colors.primary : colors.textMuted }}
                      >
                        {style.charAt(0).toUpperCase() + style.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </RNView>
              </RNView>
            )}

            <RNView style={styles.avatarActions}>
              <Pressable
                style={[styles.avatarButton, { backgroundColor: colors.primary }]}
                onPress={() => regenerateAvatarMutation.mutate()}
                disabled={regenerateAvatarMutation.isPending}
              >
                {regenerateAvatarMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Icon name="refresh" size="sm" customColor="#fff" />
                    <Text variant="label" style={styles.avatarButtonText}>Generate New</Text>
                  </>
                )}
              </Pressable>
              {userData?.customAvatarUrl && (
                <Pressable
                  style={[styles.avatarButton, { backgroundColor: colors.error }]}
                  onPress={() => removeAvatarMutation.mutate()}
                  disabled={removeAvatarMutation.isPending}
                >
                  {removeAvatarMutation.isPending ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Icon name="trash" size="sm" customColor="#fff" />
                      <Text variant="label" style={styles.avatarButtonText}>Remove Custom</Text>
                    </>
                  )}
                </Pressable>
              )}
            </RNView>
            <Text variant="caption" color="muted" style={styles.hint}>
              {userData?.customAvatarUrl
                ? 'Upload a custom avatar from the web app for more options'
                : 'Select a style and tap "Generate New" for a new random avatar'}
            </Text>
          </RNView>
        )}

        {/* Deletion Warning Banner */}
        {deletionStatus?.isScheduledForDeletion && (
          <RNView style={[styles.warningBanner, { backgroundColor: colors.error + '15' }]}>
            <Icon name="exclamation-triangle" size="md" customColor={colors.error} />
            <RNView style={styles.warningContent}>
              <Text variant="label" style={{ color: colors.error }}>
                Account scheduled for deletion
              </Text>
              <Text variant="caption" style={{ color: colors.error }}>
                Your account will be permanently deleted in {deletionStatus.daysRemaining} days.
              </Text>
            </RNView>
            <Pressable
              style={[styles.warningButton, { borderColor: colors.error }]}
              onPress={() => cancelDeletionMutation.mutate()}
              disabled={cancelDeletionMutation.isPending}
            >
              {cancelDeletionMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <Text variant="label" style={{ color: colors.error }}>Cancel</Text>
              )}
            </Pressable>
          </RNView>
        )}

        {/* Password Section */}
        <RNView style={styles.section}>
          <Pressable
            style={[styles.sectionHeader, { borderColor: colors.border, backgroundColor: colors.surface }]}
            onPress={() => setExpandedSection(expandedSection === 'password' ? null : 'password')}
          >
            <RNView style={styles.sectionLeft}>
              <Icon name="lock" size="md" customColor={colors.primary} />
              <RNView>
                <Text variant="body" weight="medium">Password</Text>
                <Text variant="caption" color="muted">
                  {hasPassword ? 'Password is set' : 'Use magic link to sign in'}
                </Text>
              </RNView>
            </RNView>
            <Icon
              name={expandedSection === 'password' ? 'chevron-up' : 'chevron-down'}
              size="sm"
              color="muted"
            />
          </Pressable>

          {expandedSection === 'password' && (
            <RNView style={[styles.expandedContent, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              {hasPassword ? (
                <>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="Current password"
                    placeholderTextColor={colors.textMuted}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="New password"
                    placeholderTextColor={colors.textMuted}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="Confirm new password"
                    placeholderTextColor={colors.textMuted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <Text variant="caption" color="muted" style={styles.passwordHint}>
                    Password must be at least 8 characters with uppercase, number, and special character.
                  </Text>
                  <RNView style={styles.buttonRow}>
                    <Button
                      variant="primary"
                      onPress={handleChangePassword}
                      disabled={changePasswordMutation.isPending}
                      style={styles.flexButton}
                    >
                      {changePasswordMutation.isPending ? 'Changing...' : 'Change Password'}
                    </Button>
                    <Button
                      variant="outline"
                      onPress={handleRemovePassword}
                      disabled={removePasswordMutation.isPending}
                      style={[styles.flexButton, { borderColor: colors.error }]}
                    >
                      <Text variant="label" style={{ color: colors.error }}>
                        {removePasswordMutation.isPending ? 'Removing...' : 'Remove'}
                      </Text>
                    </Button>
                  </RNView>
                </>
              ) : (
                <>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="New password"
                    placeholderTextColor={colors.textMuted}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="Confirm password"
                    placeholderTextColor={colors.textMuted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <Text variant="caption" color="muted" style={styles.passwordHint}>
                    Password must be at least 8 characters with uppercase, number, and special character.
                  </Text>
                  <Button
                    variant="primary"
                    onPress={handleSetPassword}
                    disabled={setPasswordMutation.isPending}
                    fullWidth
                  >
                    {setPasswordMutation.isPending ? 'Setting...' : 'Set Password'}
                  </Button>
                </>
              )}
            </RNView>
          )}
        </RNView>

        {/* Email Section */}
        <RNView style={styles.section}>
          <Pressable
            style={[styles.sectionHeader, { borderColor: colors.border, backgroundColor: colors.surface }]}
            onPress={() => setExpandedSection(expandedSection === 'email' ? null : 'email')}
          >
            <RNView style={styles.sectionLeft}>
              <Icon name="envelope" size="md" customColor={colors.primary} />
              <RNView>
                <Text variant="body" weight="medium">Email Address</Text>
                <Text variant="caption" color="muted">{userData?.email}</Text>
              </RNView>
            </RNView>
            <Icon
              name={expandedSection === 'email' ? 'chevron-up' : 'chevron-down'}
              size="sm"
              color="muted"
            />
          </Pressable>

          {expandedSection === 'email' && (
            <RNView style={[styles.expandedContent, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              {pendingEmail ? (
                <RNView style={[styles.pendingBanner, { backgroundColor: colors.primary + '10' }]}>
                  <Icon name="clock-o" size="md" customColor={colors.primary} />
                  <RNView style={styles.pendingContent}>
                    <Text variant="label" style={{ color: colors.primary }}>
                      Verification pending
                    </Text>
                    <Text variant="caption" color="muted">
                      Check {pendingEmail.newEmail} for verification link
                    </Text>
                  </RNView>
                  <Pressable
                    onPress={() => cancelEmailChangeMutation.mutate()}
                    disabled={cancelEmailChangeMutation.isPending}
                  >
                    {cancelEmailChangeMutation.isPending ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Icon name="times" size="md" color="muted" />
                    )}
                  </Pressable>
                </RNView>
              ) : (
                <>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                    placeholder="New email address"
                    placeholderTextColor={colors.textMuted}
                    value={newEmail}
                    onChangeText={setNewEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {hasPassword && (
                    <TextInput
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                      placeholder="Current password"
                      placeholderTextColor={colors.textMuted}
                      value={emailPassword}
                      onChangeText={setEmailPassword}
                      secureTextEntry
                      autoCapitalize="none"
                    />
                  )}
                  <Button
                    variant="primary"
                    onPress={handleInitiateEmailChange}
                    disabled={initiateEmailChangeMutation.isPending}
                    fullWidth
                  >
                    {initiateEmailChangeMutation.isPending ? 'Sending...' : 'Change Email'}
                  </Button>
                </>
              )}
            </RNView>
          )}
        </RNView>

        {/* Shipping Address Section */}
        <RNView style={styles.section}>
          <Pressable
            style={[styles.sectionHeader, { borderColor: colors.border, backgroundColor: colors.surface }]}
            onPress={handleExpandAddress}
          >
            <RNView style={styles.sectionLeft}>
              <Icon name="map-marker" size="md" customColor={colors.primary} />
              <RNView>
                <Text variant="body" weight="medium">Shipping Address</Text>
                <Text variant="caption" color="muted">
                  {shippingQuery.data?.street ? 'Address saved' : 'Not set'}
                </Text>
              </RNView>
            </RNView>
            <Icon
              name={expandedSection === 'address' ? 'chevron-up' : 'chevron-down'}
              size="sm"
              color="muted"
            />
          </Pressable>

          {expandedSection === 'address' && (
            <RNView style={[styles.expandedContent, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="Street address"
                placeholderTextColor={colors.textMuted}
                value={street}
                onChangeText={setStreet}
              />
              <RNView style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputHalf, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  placeholder="City"
                  placeholderTextColor={colors.textMuted}
                  value={city}
                  onChangeText={setCity}
                />
                <TextInput
                  style={[styles.input, styles.inputHalf, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  placeholder="State"
                  placeholderTextColor={colors.textMuted}
                  value={state}
                  onChangeText={setState}
                />
              </RNView>
              <RNView style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputHalf, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  placeholder="ZIP code"
                  placeholderTextColor={colors.textMuted}
                  value={zipCode}
                  onChangeText={setZipCode}
                />
                <TextInput
                  style={[styles.input, styles.inputHalf, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  placeholder="Country"
                  placeholderTextColor={colors.textMuted}
                  value={country}
                  onChangeText={setCountry}
                />
              </RNView>
              <TextInput
                style={[styles.input, styles.textArea, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="Special delivery instructions (optional)"
                placeholderTextColor={colors.textMuted}
                value={specialInstructions}
                onChangeText={setSpecialInstructions}
                multiline
                numberOfLines={3}
              />
              <Button
                variant="primary"
                onPress={handleUpdateAddress}
                disabled={updateShippingMutation.isPending}
                fullWidth
              >
                {updateShippingMutation.isPending ? 'Saving...' : 'Save Address'}
              </Button>
            </RNView>
          )}
        </RNView>

        {/* Gift Preferences Section */}
        <RNView style={styles.section}>
          <Pressable
            style={[styles.sectionHeader, { borderColor: colors.border, backgroundColor: colors.surface }]}
            onPress={handleExpandPreferences}
          >
            <RNView style={styles.sectionLeft}>
              <Icon name="gift" size="md" customColor={colors.primary} />
              <RNView>
                <Text variant="body" weight="medium">Gift Preferences</Text>
                <Text variant="caption" color="muted">
                  {userData?.giftPreferences ? 'Preferences set' : 'Not set'}
                </Text>
              </RNView>
            </RNView>
            <Icon
              name={expandedSection === 'preferences' ? 'chevron-up' : 'chevron-down'}
              size="sm"
              color="muted"
            />
          </Pressable>

          {expandedSection === 'preferences' && (
            <RNView style={[styles.expandedContent, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <Text variant="caption" color="muted" style={styles.hint}>
                Tell your friends and family about your general preferences, sizes, allergies, or anything helpful for gift-giving.
              </Text>
              <TextInput
                style={[styles.input, styles.textAreaLarge, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="E.g., I love books! Size M in most clothes. Allergic to nuts."
                placeholderTextColor={colors.textMuted}
                value={giftPreferences}
                onChangeText={setGiftPreferences}
                multiline
                numberOfLines={5}
              />
              <Button
                variant="primary"
                onPress={handleUpdatePreferences}
                disabled={updateProfileMutation.isPending}
                fullWidth
              >
                {updateProfileMutation.isPending ? 'Saving...' : 'Save Preferences'}
              </Button>
            </RNView>
          )}
        </RNView>

        {/* Payment Methods Section (for Group Dibs) */}
        <RNView style={styles.section}>
          <Pressable
            style={[styles.sectionHeader, { borderColor: colors.border, backgroundColor: colors.surface }]}
            onPress={handleExpandPayment}
          >
            <RNView style={styles.sectionLeft}>
              <Icon name="dollar" size="md" customColor={colors.primary} />
              <RNView>
                <Text variant="body" weight="medium">Payment Methods</Text>
                <Text variant="caption" color="muted">For organizing group gifts</Text>
              </RNView>
            </RNView>
            <Icon
              name={expandedSection === 'payment' ? 'chevron-up' : 'chevron-down'}
              size="sm"
              color="muted"
            />
          </Pressable>

          {expandedSection === 'payment' && (
            <RNView style={[styles.expandedContent, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <Text variant="caption" color="muted" style={styles.hint}>
                These will be shown to participants when you organize a group dib.
              </Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="Venmo (@username)"
                placeholderTextColor={colors.textMuted}
                value={venmo}
                onChangeText={setVenmo}
                autoCapitalize="none"
              />
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="PayPal (email or @username)"
                placeholderTextColor={colors.textMuted}
                value={paypal}
                onChangeText={setPaypal}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="Zelle (email or phone)"
                placeholderTextColor={colors.textMuted}
                value={zelle}
                onChangeText={setZelle}
                autoCapitalize="none"
              />
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                placeholder="Cash App ($cashtag)"
                placeholderTextColor={colors.textMuted}
                value={cashapp}
                onChangeText={setCashapp}
                autoCapitalize="none"
              />
              <Button
                variant="primary"
                onPress={handleUpdatePaymentMethods}
                disabled={updateGroupDibPrefsMutation.isPending}
                fullWidth
              >
                {updateGroupDibPrefsMutation.isPending ? 'Saving...' : 'Save Payment Methods'}
              </Button>
            </RNView>
          )}
        </RNView>

        {/* Notifications Section - Link to settings */}
        <Pressable
          style={[styles.linkSection, { borderColor: colors.border, backgroundColor: colors.surface }]}
          onPress={() => router.push('/notification-settings')}
        >
          <RNView style={styles.sectionLeft}>
            <Icon name="bell" size="md" customColor={colors.primary} />
            <RNView>
              <Text variant="body" weight="medium">Notifications</Text>
              <Text variant="caption" color="muted">Manage email and push notifications</Text>
            </RNView>
          </RNView>
          <Icon name="chevron-right" size="sm" color="muted" />
        </Pressable>

        {/* Appearance Section */}
        <RNView style={[styles.appearanceSection, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <RNView style={styles.sectionLeft}>
            <Icon name="moon-o" size="md" customColor={colors.primary} />
            <RNView>
              <Text variant="body" weight="medium">Appearance</Text>
              <Text variant="caption" color="muted">Using system theme</Text>
            </RNView>
          </RNView>
          <Badge variant="primary" size="sm">System</Badge>
        </RNView>
        <Text variant="caption" color="muted" style={styles.appearanceHint}>
          Theme follows your device settings. Change it in your device's display settings.
        </Text>

        {/* Privacy & Data Section */}
        <RNView style={[styles.privacySection, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text variant="caption" color="muted" weight="semibold" style={styles.privacySectionTitle}>
            PRIVACY & DATA
          </Text>
          <Pressable
            style={styles.privacyRow}
            onPress={() => Linking.openURL('https://dibgifts.com/privacy')}
          >
            <Icon name="shield" size="sm" color="muted" />
            <Text variant="body" style={styles.privacyRowText}>Privacy Policy</Text>
            <Icon name="external-link" size="sm" color="muted" />
          </Pressable>
          <Divider style={styles.privacyDivider} />
          <Pressable
            style={styles.privacyRow}
            onPress={() => Linking.openURL('https://dibgifts.com/terms')}
          >
            <Icon name="file-text-o" size="sm" color="muted" />
            <Text variant="body" style={styles.privacyRowText}>Terms of Service</Text>
            <Icon name="external-link" size="sm" color="muted" />
          </Pressable>
          <Divider style={styles.privacyDivider} />
          <Pressable
            style={styles.privacyRow}
            onPress={() => {
              Alert.alert(
                'Export Your Data',
                'To download a copy of your data, please visit the web app at dibgifts.com/account',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Open Web', onPress: () => Linking.openURL('https://dibgifts.com/account') },
                ]
              );
            }}
          >
            <Icon name="download" size="sm" color="muted" />
            <Text variant="body" style={styles.privacyRowText}>Download My Data</Text>
            <Icon name="chevron-right" size="sm" color="muted" />
          </Pressable>
        </RNView>

        {/* Danger Zone */}
        {!deletionStatus?.isScheduledForDeletion && (
          <RNView style={styles.dangerSection}>
            <Text variant="caption" weight="semibold" style={[styles.dangerTitle, { color: colors.error }]}>
              DANGER ZONE
            </Text>
            <Pressable
              style={[styles.dangerButton, { borderColor: colors.error + '40' }]}
              onPress={handleRequestDeletion}
              disabled={requestDeletionMutation.isPending}
            >
              {requestDeletionMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <>
                  <Icon name="trash" size="sm" customColor={colors.error} />
                  <Text variant="body" weight="medium" style={{ color: colors.error }}>Delete Account</Text>
                </>
              )}
            </Pressable>
            <Text variant="caption" color="muted" style={styles.dangerHint}>
              This will schedule your account for permanent deletion after a 7-day grace period.
            </Text>
          </RNView>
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
  profileHeader: {
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  displayName: {
    marginTop: spacing[3],
  },
  expandedSection: {
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    marginBottom: spacing[4],
  },
  expandedTitle: {
    marginBottom: spacing[3],
  },
  avatarActions: {
    flexDirection: 'row',
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  avatarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2.5],
    borderRadius: borderRadius.md,
  },
  avatarButtonText: {
    color: '#fff',
  },
  avatarStyleSection: {
    marginBottom: spacing[4],
  },
  avatarStyleLabel: {
    marginBottom: spacing[2],
  },
  avatarStylePicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  styleOption: {
    paddingHorizontal: spacing[3.5],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.lg,
    marginBottom: spacing[4],
    gap: spacing[3],
  },
  warningContent: {
    flex: 1,
  },
  warningButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  section: {
    marginBottom: spacing[3],
  },
  linkSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    marginBottom: spacing[3],
  },
  appearanceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    marginBottom: spacing[1],
    marginTop: spacing[1],
  },
  appearanceHint: {
    marginBottom: spacing[3],
    marginLeft: spacing[1],
  },
  privacySection: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    marginBottom: spacing[6],
    overflow: 'hidden',
  },
  privacySectionTitle: {
    padding: spacing[3],
    paddingBottom: spacing[2],
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3.5],
    gap: spacing[3],
  },
  privacyRowText: {
    flex: 1,
  },
  privacyDivider: {
    marginHorizontal: spacing[3],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.lg,
  },
  sectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  expandedContent: {
    padding: spacing[4],
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: borderRadius.lg,
    borderBottomRightRadius: borderRadius.lg,
    marginTop: -spacing[3],
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[3.5],
    marginBottom: spacing[3],
    fontSize: 16,
  },
  inputRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  inputHalf: {
    flex: 1,
  },
  textArea: {
    height: 80,
    paddingTop: spacing[3],
    textAlignVertical: 'top',
  },
  textAreaLarge: {
    height: 120,
    paddingTop: spacing[3],
    textAlignVertical: 'top',
  },
  passwordHint: {
    marginBottom: spacing[3],
    marginTop: -spacing[1],
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  flexButton: {
    flex: 1,
  },
  hint: {
    marginBottom: spacing[3],
    lineHeight: 18,
  },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    gap: spacing[2.5],
  },
  pendingContent: {
    flex: 1,
  },
  dangerSection: {
    marginTop: spacing[6],
    paddingTop: spacing[4],
    borderTopWidth: 1,
    borderTopColor: '#ef444440',
  },
  dangerTitle: {
    marginBottom: spacing[3],
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    padding: spacing[3.5],
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  dangerHint: {
    textAlign: 'center',
    marginTop: spacing[2],
  },
});
