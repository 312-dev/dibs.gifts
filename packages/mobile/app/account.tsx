import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
  RefreshControl,
  Linking,
} from 'react-native';
import { useState, useCallback, useEffect } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type ExpandedSection = 'password' | 'email' | 'address' | 'preferences' | 'avatar' | 'payment' | null;

export default function AccountSettingsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
                    onPress: (password) => {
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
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
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <TouchableOpacity
            onPress={() => setExpandedSection(expandedSection === 'avatar' ? null : 'avatar')}
          >
            {userData?.customAvatarUrl ? (
              <Image source={{ uri: userData.customAvatarUrl }} style={styles.avatar} />
            ) : userData?.generatedAvatarUrl ? (
              <Image source={{ uri: userData.generatedAvatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                <FontAwesome name="user" size={32} color={colors.tint} />
              </View>
            )}
            <View style={[styles.editAvatarBadge, { backgroundColor: colors.tint }]}>
              <FontAwesome name="camera" size={10} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.displayName}>{userData?.displayName || 'User'}</Text>
          <Text style={[styles.email, { color: colors.text + '60' }]}>
            {userData?.email || user?.email}
          </Text>
        </View>

        {/* Avatar Section (Expanded) */}
        {expandedSection === 'avatar' && (
          <View style={[styles.expandedSection, { borderColor: colors.text + '15' }]}>
            <Text style={styles.expandedTitle}>Avatar Settings</Text>

            {/* Avatar Style Selector - only show when no custom avatar */}
            {!userData?.customAvatarUrl && (
              <View style={styles.avatarStyleSection}>
                <Text style={[styles.avatarStyleLabel, { color: colors.text + '80' }]}>
                  Avatar Style
                </Text>
                <View style={styles.avatarStylePicker}>
                  {(['thumbs', 'avataaars', 'bottts', 'lorelei'] as const).map((style) => (
                    <TouchableOpacity
                      key={style}
                      style={[
                        styles.styleOption,
                        { borderColor: colors.text + '20' },
                        avatarStyle === style && { borderColor: colors.tint, backgroundColor: colors.tint + '10' },
                      ]}
                      onPress={() => handleAvatarStyleChange(style)}
                      disabled={updateAvatarStyleMutation.isPending}
                    >
                      <Text
                        style={[
                          styles.styleOptionText,
                          { color: avatarStyle === style ? colors.tint : colors.text + '80' },
                        ]}
                      >
                        {style.charAt(0).toUpperCase() + style.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.avatarActions}>
              <TouchableOpacity
                style={[styles.avatarButton, { backgroundColor: colors.tint }]}
                onPress={() => regenerateAvatarMutation.mutate()}
                disabled={regenerateAvatarMutation.isPending}
              >
                {regenerateAvatarMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <FontAwesome name="refresh" size={14} color="#fff" />
                    <Text style={styles.avatarButtonText}>Generate New</Text>
                  </>
                )}
              </TouchableOpacity>
              {userData?.customAvatarUrl && (
                <TouchableOpacity
                  style={[styles.avatarButton, { backgroundColor: '#ef4444' }]}
                  onPress={() => removeAvatarMutation.mutate()}
                  disabled={removeAvatarMutation.isPending}
                >
                  {removeAvatarMutation.isPending ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <FontAwesome name="trash" size={14} color="#fff" />
                      <Text style={styles.avatarButtonText}>Remove Custom</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
            <Text style={[styles.hint, { color: colors.text + '50' }]}>
              {userData?.customAvatarUrl
                ? 'Upload a custom avatar from the web app for more options'
                : 'Select a style and tap "Generate New" for a new random avatar'}
            </Text>
          </View>
        )}

        {/* Deletion Warning Banner */}
        {deletionStatus?.isScheduledForDeletion && (
          <View style={[styles.warningBanner, { backgroundColor: '#ef444420' }]}>
            <FontAwesome name="exclamation-triangle" size={16} color="#ef4444" />
            <View style={styles.warningContent}>
              <Text style={[styles.warningTitle, { color: '#ef4444' }]}>
                Account scheduled for deletion
              </Text>
              <Text style={[styles.warningText, { color: '#ef4444' }]}>
                Your account will be permanently deleted in {deletionStatus.daysRemaining} days.
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.warningButton, { borderColor: '#ef4444' }]}
              onPress={() => cancelDeletionMutation.mutate()}
              disabled={cancelDeletionMutation.isPending}
            >
              {cancelDeletionMutation.isPending ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <Text style={[styles.warningButtonText, { color: '#ef4444' }]}>Cancel</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Password Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.sectionHeader, { borderColor: colors.text + '15' }]}
            onPress={() => setExpandedSection(expandedSection === 'password' ? null : 'password')}
            activeOpacity={0.7}
          >
            <View style={styles.sectionLeft}>
              <FontAwesome name="lock" size={20} color={colors.tint} />
              <View>
                <Text style={styles.sectionTitle}>Password</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.text + '60' }]}>
                  {hasPassword ? 'Password is set' : 'Use magic link to sign in'}
                </Text>
              </View>
            </View>
            <FontAwesome
              name={expandedSection === 'password' ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.text + '40'}
            />
          </TouchableOpacity>

          {expandedSection === 'password' && (
            <View style={[styles.expandedContent, { borderColor: colors.text + '15' }]}>
              {hasPassword ? (
                <>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                    placeholder="Current password"
                    placeholderTextColor={colors.text + '40'}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                    placeholder="New password"
                    placeholderTextColor={colors.text + '40'}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                    placeholder="Confirm new password"
                    placeholderTextColor={colors.text + '40'}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <Text style={[styles.passwordHint, { color: colors.text + '50' }]}>
                    Password must be at least 8 characters with uppercase, number, and special character.
                  </Text>
                  <View style={styles.buttonRow}>
                    <TouchableOpacity
                      style={[styles.button, { backgroundColor: colors.tint }]}
                      onPress={handleChangePassword}
                      disabled={changePasswordMutation.isPending}
                    >
                      {changePasswordMutation.isPending ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={styles.buttonText}>Change Password</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.button, { backgroundColor: '#ef444420', borderWidth: 1, borderColor: '#ef4444' }]}
                      onPress={handleRemovePassword}
                      disabled={removePasswordMutation.isPending}
                    >
                      {removePasswordMutation.isPending ? (
                        <ActivityIndicator size="small" color="#ef4444" />
                      ) : (
                        <Text style={[styles.buttonText, { color: '#ef4444' }]}>Remove</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                    placeholder="New password"
                    placeholderTextColor={colors.text + '40'}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                    placeholder="Confirm password"
                    placeholderTextColor={colors.text + '40'}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                  <Text style={[styles.passwordHint, { color: colors.text + '50' }]}>
                    Password must be at least 8 characters with uppercase, number, and special character.
                  </Text>
                  <TouchableOpacity
                    style={[styles.button, { backgroundColor: colors.tint }]}
                    onPress={handleSetPassword}
                    disabled={setPasswordMutation.isPending}
                  >
                    {setPasswordMutation.isPending ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.buttonText}>Set Password</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </View>

        {/* Email Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.sectionHeader, { borderColor: colors.text + '15' }]}
            onPress={() => setExpandedSection(expandedSection === 'email' ? null : 'email')}
            activeOpacity={0.7}
          >
            <View style={styles.sectionLeft}>
              <FontAwesome name="envelope" size={20} color={colors.tint} />
              <View>
                <Text style={styles.sectionTitle}>Email Address</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.text + '60' }]}>
                  {userData?.email}
                </Text>
              </View>
            </View>
            <FontAwesome
              name={expandedSection === 'email' ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.text + '40'}
            />
          </TouchableOpacity>

          {expandedSection === 'email' && (
            <View style={[styles.expandedContent, { borderColor: colors.text + '15' }]}>
              {pendingEmail ? (
                <View style={[styles.pendingBanner, { backgroundColor: colors.tint + '10' }]}>
                  <FontAwesome name="clock-o" size={16} color={colors.tint} />
                  <View style={styles.pendingContent}>
                    <Text style={[styles.pendingTitle, { color: colors.tint }]}>
                      Verification pending
                    </Text>
                    <Text style={[styles.pendingText, { color: colors.text + '60' }]}>
                      Check {pendingEmail.newEmail} for verification link
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => cancelEmailChangeMutation.mutate()}
                    disabled={cancelEmailChangeMutation.isPending}
                  >
                    {cancelEmailChangeMutation.isPending ? (
                      <ActivityIndicator size="small" color={colors.tint} />
                    ) : (
                      <FontAwesome name="times" size={18} color={colors.text + '40'} />
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                    placeholder="New email address"
                    placeholderTextColor={colors.text + '40'}
                    value={newEmail}
                    onChangeText={setNewEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {hasPassword && (
                    <TextInput
                      style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                      placeholder="Current password"
                      placeholderTextColor={colors.text + '40'}
                      value={emailPassword}
                      onChangeText={setEmailPassword}
                      secureTextEntry
                      autoCapitalize="none"
                    />
                  )}
                  <TouchableOpacity
                    style={[styles.button, { backgroundColor: colors.tint }]}
                    onPress={handleInitiateEmailChange}
                    disabled={initiateEmailChangeMutation.isPending}
                  >
                    {initiateEmailChangeMutation.isPending ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.buttonText}>Change Email</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </View>

        {/* Shipping Address Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.sectionHeader, { borderColor: colors.text + '15' }]}
            onPress={handleExpandAddress}
            activeOpacity={0.7}
          >
            <View style={styles.sectionLeft}>
              <FontAwesome name="map-marker" size={20} color={colors.tint} />
              <View>
                <Text style={styles.sectionTitle}>Shipping Address</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.text + '60' }]}>
                  {shippingQuery.data?.street ? 'Address saved' : 'Not set'}
                </Text>
              </View>
            </View>
            <FontAwesome
              name={expandedSection === 'address' ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.text + '40'}
            />
          </TouchableOpacity>

          {expandedSection === 'address' && (
            <View style={[styles.expandedContent, { borderColor: colors.text + '15' }]}>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="Street address"
                placeholderTextColor={colors.text + '40'}
                value={street}
                onChangeText={setStreet}
              />
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputHalf, { color: colors.text, borderColor: colors.text + '20' }]}
                  placeholder="City"
                  placeholderTextColor={colors.text + '40'}
                  value={city}
                  onChangeText={setCity}
                />
                <TextInput
                  style={[styles.input, styles.inputHalf, { color: colors.text, borderColor: colors.text + '20' }]}
                  placeholder="State"
                  placeholderTextColor={colors.text + '40'}
                  value={state}
                  onChangeText={setState}
                />
              </View>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputHalf, { color: colors.text, borderColor: colors.text + '20' }]}
                  placeholder="ZIP code"
                  placeholderTextColor={colors.text + '40'}
                  value={zipCode}
                  onChangeText={setZipCode}
                />
                <TextInput
                  style={[styles.input, styles.inputHalf, { color: colors.text, borderColor: colors.text + '20' }]}
                  placeholder="Country"
                  placeholderTextColor={colors.text + '40'}
                  value={country}
                  onChangeText={setCountry}
                />
              </View>
              <TextInput
                style={[styles.input, styles.textArea, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="Special delivery instructions (optional)"
                placeholderTextColor={colors.text + '40'}
                value={specialInstructions}
                onChangeText={setSpecialInstructions}
                multiline
                numberOfLines={3}
              />
              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.tint }]}
                onPress={handleUpdateAddress}
                disabled={updateShippingMutation.isPending}
              >
                {updateShippingMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Save Address</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Gift Preferences Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.sectionHeader, { borderColor: colors.text + '15' }]}
            onPress={handleExpandPreferences}
            activeOpacity={0.7}
          >
            <View style={styles.sectionLeft}>
              <FontAwesome name="gift" size={20} color={colors.tint} />
              <View>
                <Text style={styles.sectionTitle}>Gift Preferences</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.text + '60' }]}>
                  {userData?.giftPreferences ? 'Preferences set' : 'Not set'}
                </Text>
              </View>
            </View>
            <FontAwesome
              name={expandedSection === 'preferences' ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.text + '40'}
            />
          </TouchableOpacity>

          {expandedSection === 'preferences' && (
            <View style={[styles.expandedContent, { borderColor: colors.text + '15' }]}>
              <Text style={[styles.hint, { color: colors.text + '60' }]}>
                Tell your friends and family about your general preferences, sizes, allergies, or anything helpful for gift-giving.
              </Text>
              <TextInput
                style={[styles.input, styles.textAreaLarge, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="E.g., I love books! Size M in most clothes. Allergic to nuts."
                placeholderTextColor={colors.text + '40'}
                value={giftPreferences}
                onChangeText={setGiftPreferences}
                multiline
                numberOfLines={5}
              />
              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.tint }]}
                onPress={handleUpdatePreferences}
                disabled={updateProfileMutation.isPending}
              >
                {updateProfileMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Save Preferences</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Payment Methods Section (for Group Dibs) */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.sectionHeader, { borderColor: colors.text + '15' }]}
            onPress={handleExpandPayment}
            activeOpacity={0.7}
          >
            <View style={styles.sectionLeft}>
              <FontAwesome name="dollar" size={20} color={colors.tint} />
              <View>
                <Text style={styles.sectionTitle}>Payment Methods</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.text + '60' }]}>
                  For organizing group gifts
                </Text>
              </View>
            </View>
            <FontAwesome
              name={expandedSection === 'payment' ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.text + '40'}
            />
          </TouchableOpacity>

          {expandedSection === 'payment' && (
            <View style={[styles.expandedContent, { borderColor: colors.text + '15' }]}>
              <Text style={[styles.hint, { color: colors.text + '60' }]}>
                These will be shown to participants when you organize a group dib.
              </Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="Venmo (@username)"
                placeholderTextColor={colors.text + '40'}
                value={venmo}
                onChangeText={setVenmo}
                autoCapitalize="none"
              />
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="PayPal (email or @username)"
                placeholderTextColor={colors.text + '40'}
                value={paypal}
                onChangeText={setPaypal}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="Zelle (email or phone)"
                placeholderTextColor={colors.text + '40'}
                value={zelle}
                onChangeText={setZelle}
                autoCapitalize="none"
              />
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="Cash App ($cashtag)"
                placeholderTextColor={colors.text + '40'}
                value={cashapp}
                onChangeText={setCashapp}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.tint }]}
                onPress={handleUpdatePaymentMethods}
                disabled={updateGroupDibPrefsMutation.isPending}
              >
                {updateGroupDibPrefsMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Save Payment Methods</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Notifications Section - Link to settings */}
        <TouchableOpacity
          style={[styles.linkSection, { borderColor: colors.text + '15' }]}
          onPress={() => router.push('/notification-settings')}
          activeOpacity={0.7}
        >
          <View style={styles.sectionLeft}>
            <FontAwesome name="bell" size={20} color={colors.tint} />
            <View>
              <Text style={styles.sectionTitle}>Notifications</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.text + '60' }]}>
                Manage email and push notifications
              </Text>
            </View>
          </View>
          <FontAwesome name="chevron-right" size={14} color={colors.text + '40'} />
        </TouchableOpacity>

        {/* Appearance Section */}
        <View style={[styles.appearanceSection, { borderColor: colors.text + '15' }]}>
          <View style={styles.sectionLeft}>
            <FontAwesome name={colorScheme === 'dark' ? 'moon-o' : 'sun-o'} size={20} color={colors.tint} />
            <View>
              <Text style={styles.sectionTitle}>Appearance</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.text + '60' }]}>
                {colorScheme === 'dark' ? 'Using dark theme' : 'Using light theme'}
              </Text>
            </View>
          </View>
          <Text style={[styles.systemBadge, { backgroundColor: colors.tint + '15', color: colors.tint }]}>
            System
          </Text>
        </View>
        <Text style={[styles.appearanceHint, { color: colors.text + '50' }]}>
          Theme follows your device settings. Change it in your device's display settings.
        </Text>

        {/* Privacy & Data Section */}
        <View style={[styles.privacySection, { borderColor: colors.text + '15' }]}>
          <Text style={[styles.privacySectionTitle, { color: colors.text + '60' }]}>
            Privacy & Data
          </Text>
          <TouchableOpacity
            style={styles.privacyRow}
            onPress={() => Linking.openURL('https://dibgifts.com/privacy')}
          >
            <FontAwesome name="shield" size={16} color={colors.text + '60'} />
            <Text style={styles.privacyRowText}>Privacy Policy</Text>
            <FontAwesome name="external-link" size={14} color={colors.text + '40'} />
          </TouchableOpacity>
          <View style={[styles.privacyDivider, { backgroundColor: colors.text + '10' }]} />
          <TouchableOpacity
            style={styles.privacyRow}
            onPress={() => Linking.openURL('https://dibgifts.com/terms')}
          >
            <FontAwesome name="file-text-o" size={16} color={colors.text + '60'} />
            <Text style={styles.privacyRowText}>Terms of Service</Text>
            <FontAwesome name="external-link" size={14} color={colors.text + '40'} />
          </TouchableOpacity>
          <View style={[styles.privacyDivider, { backgroundColor: colors.text + '10' }]} />
          <TouchableOpacity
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
            <FontAwesome name="download" size={16} color={colors.text + '60'} />
            <Text style={styles.privacyRowText}>Download My Data</Text>
            <FontAwesome name="chevron-right" size={14} color={colors.text + '40'} />
          </TouchableOpacity>
        </View>

        {/* Danger Zone */}
        {!deletionStatus?.isScheduledForDeletion && (
          <View style={styles.dangerSection}>
            <Text style={[styles.dangerTitle, { color: '#ef4444' }]}>Danger Zone</Text>
            <TouchableOpacity
              style={[styles.dangerButton, { borderColor: '#ef444440' }]}
              onPress={handleRequestDeletion}
              disabled={requestDeletionMutation.isPending}
            >
              {requestDeletionMutation.isPending ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <>
                  <FontAwesome name="trash" size={16} color="#ef4444" />
                  <Text style={styles.dangerButtonText}>Delete Account</Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={[styles.dangerHint, { color: colors.text + '50' }]}>
              This will schedule your account for permanent deletion after a 7-day grace period.
            </Text>
          </View>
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
  profileHeader: {
    alignItems: 'center',
    marginBottom: 24,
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
    fontSize: 20,
    fontWeight: '600',
    marginTop: 12,
  },
  email: {
    fontSize: 14,
    marginTop: 4,
  },
  expandedSection: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 16,
  },
  expandedTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  avatarActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  avatarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  avatarButtonText: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 14,
  },
  avatarStyleSection: {
    marginBottom: 16,
  },
  avatarStyleLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
  },
  avatarStylePicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  styleOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  styleOptionText: {
    fontSize: 13,
    fontWeight: '500',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontWeight: '600',
    fontSize: 14,
  },
  warningText: {
    fontSize: 12,
    marginTop: 2,
  },
  warningButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  warningButtonText: {
    fontWeight: '500',
    fontSize: 12,
  },
  section: {
    marginBottom: 12,
  },
  linkSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 12,
  },
  appearanceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 4,
    marginTop: 4,
  },
  systemBadge: {
    fontSize: 12,
    fontWeight: '500',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  appearanceHint: {
    fontSize: 12,
    marginBottom: 12,
    marginLeft: 4,
  },
  privacySection: {
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 24,
    overflow: 'hidden',
  },
  privacySectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    padding: 12,
    paddingBottom: 8,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 12,
  },
  privacyRowText: {
    flex: 1,
    fontSize: 15,
  },
  privacyDivider: {
    height: 1,
    marginHorizontal: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
  },
  sectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  sectionSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  expandedContent: {
    padding: 16,
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    marginTop: -12,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
    fontSize: 16,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputHalf: {
    flex: 1,
  },
  textArea: {
    height: 80,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  textAreaLarge: {
    height: 120,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  passwordHint: {
    fontSize: 12,
    marginBottom: 12,
    marginTop: -4,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  hint: {
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 18,
  },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    gap: 10,
  },
  pendingContent: {
    flex: 1,
  },
  pendingTitle: {
    fontWeight: '600',
    fontSize: 13,
  },
  pendingText: {
    fontSize: 12,
    marginTop: 2,
  },
  dangerSection: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#ef444440',
  },
  dangerTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  dangerButtonText: {
    color: '#ef4444',
    fontWeight: '500',
    fontSize: 15,
  },
  dangerHint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
