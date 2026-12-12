import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfirmationProvider } from '@/components/confirmation';
import { couleurs } from '@/constants/theme';
import { TontinesProvider } from '@/context/TontinesContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <TontinesProvider>
        <ConfirmationProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: couleurs.primaire },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: couleurs.fond },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Mes tontines' }} />
          <Stack.Screen name="tontine/nouvelle" options={{ title: 'Nouvelle tontine', presentation: 'modal' }} />
          <Stack.Screen name="tontine/[id]/index" options={{ title: 'Tontine' }} />
          <Stack.Screen name="tontine/[id]/tour/[tour]" options={{ title: 'Tour' }} />
        </Stack>
        </ConfirmationProvider>
      </TontinesProvider>
    </SafeAreaProvider>
  );
}
