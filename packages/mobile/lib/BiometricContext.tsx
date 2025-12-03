import React, { createContext, useContext, useEffect, useRef, ReactNode } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useBiometric, BiometricState } from './biometric';

interface BiometricContextType extends BiometricState {
  authenticate: (promptMessage?: string) => Promise<boolean>;
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<boolean>;
  resetAuth: () => void;
  checkSupport: () => Promise<boolean>;
}

const BiometricContext = createContext<BiometricContextType | null>(null);

export function BiometricProvider({ children }: { children: ReactNode }) {
  const biometric = useBiometric();
  const appState = useRef(AppState.currentState);

  // Handle app state changes - require re-authentication when returning from background
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      // When coming back from background, reset authentication if biometric is enabled
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active' &&
        biometric.isEnabled
      ) {
        biometric.resetAuth();
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [biometric.isEnabled, biometric.resetAuth]);

  return (
    <BiometricContext.Provider value={biometric}>
      {children}
    </BiometricContext.Provider>
  );
}

export function useBiometricAuth() {
  const context = useContext(BiometricContext);
  if (!context) {
    throw new Error('useBiometricAuth must be used within a BiometricProvider');
  }
  return context;
}
