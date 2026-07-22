import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as KeepAwake from 'expo-keep-awake';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  // Activate keep-awake safely: avoid requesting WakeLock on web when
  // the document is not visible (otherwise Wake Lock API rejects).
  const colorScheme = useColorScheme();

  useEffect(() => {
    let activated = false;
    let activationPromise: Promise<any> | null = null;

    const activate = async () => {
      try {
        if (Platform.OS !== 'web') {
          await (KeepAwake as any).activateKeepAwakeAsync?.();
          activated = true;
        } else {
          if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
            await (KeepAwake as any).activateKeepAwakeAsync?.();
            activated = true;
          }
        }
      } catch (e: any) {
        // don't crash the app for WakeLock errors on web
        console.warn('KeepAwake activation failed:', e?.message || e);
        activated = false;
      }
    };

    activationPromise = activate();

    return () => {
      // Ensure we only call deactivate after activationPromise settles and only if activation succeeded
      if (activationPromise) {
        activationPromise.then(() => {
          if (activated) {
            try {
              (KeepAwake as any).deactivateKeepAwakeAsync?.();
            } catch (e) {
              // ignore deactivation errors
            }
          }
        }).catch(() => {
          // activation failed, nothing to deactivate
        });
      } else {
        if (activated) {
          try {
            (KeepAwake as any).deactivateKeepAwakeAsync?.();
          } catch (e) {
            // ignore
          }
        }
      }
    };
  }, []);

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
