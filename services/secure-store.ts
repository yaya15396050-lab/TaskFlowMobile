import * as NativeSecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export async function setItemAsync(key: string, value: string, options?: any): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(key, value);
    return;
  }
  return NativeSecureStore.setItemAsync(key, value, options);
}

export async function getItemAsync(key: string, options?: any): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(key);
  }
  return NativeSecureStore.getItemAsync(key, options);
}

export async function deleteItemAsync(key: string, options?: any): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.removeItem(key);
    return;
  }
  return NativeSecureStore.deleteItemAsync(key, options);
}
