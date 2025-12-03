import Constants from 'expo-constants';
import { Platform } from 'react-native';

// API configuration
export function getApiBaseUrl(): string {
  // Check for environment variable first (for development)
  const envUrl = Constants.expoConfig?.extra?.apiUrl;
  if (envUrl) return envUrl;

  // Default for development
  if (__DEV__) {
    // iOS simulator needs the host machine's IP address
    // Android emulator can use 10.0.2.2 which maps to host's localhost
    if (Platform.OS === 'ios') {
      return 'http://192.168.1.79:3000';
    } else if (Platform.OS === 'android') {
      return 'http://10.0.2.2:3000';
    }
    return 'http://localhost:3000';
  }

  // Production URL
  return 'https://dibgifts.com';
}

export const config = {
  apiBaseUrl: getApiBaseUrl(),
};
