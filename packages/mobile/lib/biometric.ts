import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState, useCallback } from 'react';

const BIOMETRIC_ENABLED_KEY = 'biometric_lock_enabled';

export interface BiometricState {
  isSupported: boolean;
  isEnabled: boolean;
  isAuthenticated: boolean;
  biometricType: string | null;
  isLoading: boolean;
}

export function useBiometric() {
  const [state, setState] = useState<BiometricState>({
    isSupported: false,
    isEnabled: false,
    isAuthenticated: false,
    biometricType: null,
    isLoading: true,
  });

  // Check if device supports biometric authentication
  const checkSupport = useCallback(async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

      let biometricType: string | null = null;
      if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        biometricType = 'Face ID';
      } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        biometricType = 'Touch ID';
      } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
        biometricType = 'Iris';
      }

      // Check if biometric lock is enabled
      const enabledValue = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
      const isEnabled = enabledValue === 'true';

      setState((prev) => ({
        ...prev,
        isSupported: compatible && enrolled,
        biometricType,
        isEnabled,
        // If biometric is not enabled, user is considered authenticated
        isAuthenticated: !isEnabled,
        isLoading: false,
      }));

      return compatible && enrolled;
    } catch (error) {
      console.error('Error checking biometric support:', error);
      setState((prev) => ({ ...prev, isLoading: false, isAuthenticated: true }));
      return false;
    }
  }, []);

  // Authenticate using biometrics
  const authenticate = useCallback(async (promptMessage?: string): Promise<boolean> => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage || 'Authenticate to access your wishlists',
        fallbackLabel: 'Use passcode',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setState((prev) => ({ ...prev, isAuthenticated: true }));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Biometric authentication error:', error);
      return false;
    }
  }, []);

  // Enable biometric lock
  const enableBiometric = useCallback(async (): Promise<boolean> => {
    // First verify user can authenticate
    const success = await authenticate('Enable biometric lock');
    if (success) {
      await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'true');
      setState((prev) => ({ ...prev, isEnabled: true, isAuthenticated: true }));
      return true;
    }
    return false;
  }, [authenticate]);

  // Disable biometric lock
  const disableBiometric = useCallback(async (): Promise<boolean> => {
    // Verify user before disabling
    const success = await authenticate('Disable biometric lock');
    if (success) {
      await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'false');
      setState((prev) => ({ ...prev, isEnabled: false, isAuthenticated: true }));
      return true;
    }
    return false;
  }, [authenticate]);

  // Reset authentication state (when app goes to background)
  const resetAuth = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: !prev.isEnabled,
    }));
  }, []);

  // Initialize on mount
  useEffect(() => {
    checkSupport();
  }, [checkSupport]);

  return {
    ...state,
    authenticate,
    enableBiometric,
    disableBiometric,
    resetAuth,
    checkSupport,
  };
}

// Utility function to check if biometric is available and enabled (without hooks)
export async function isBiometricLockEnabled(): Promise<boolean> {
  try {
    const enabledValue = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
    return enabledValue === 'true';
  } catch {
    return false;
  }
}

// Utility to check if device supports biometrics
export async function isBiometricSupported(): Promise<{
  supported: boolean;
  type: string | null;
}> {
  try {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

    let type: string | null = null;
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      type = 'Face ID';
    } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      type = 'Touch ID';
    }

    return {
      supported: compatible && enrolled,
      type,
    };
  } catch {
    return { supported: false, type: null };
  }
}
