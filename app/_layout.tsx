import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { Platform } from 'react-native';
import { useEffect } from 'react';

import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  initialRouteName: 'login',
};

// Create a custom hook that safely handles keep awake
function useSafeKeepAwake() {
  useEffect(() => {
    if (Platform.OS !== 'web') {
      let isMounted = true;
      
      const enableKeepAwake = async () => {
        try {
          await activateKeepAwakeAsync();
        } catch (e) {
          console.warn('Keep awake error:', e);
        }
      };
      
      enableKeepAwake();
      
      return () => {
        isMounted = false;
        try {
          deactivateKeepAwake();
        } catch (e) {
          console.warn('Deactivate keep awake error:', e);
        }
      };
    }
  }, []);
}

export default function RootLayout() {
  useSafeKeepAwake();
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
