import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import * as SecureStore from '@/services/secure-store';

export default function Index() {
  const [redirectTo, setRedirectTo] = useState<'/' | '/login' | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const token = await SecureStore.getItemAsync('user_token');
      setRedirectTo(token ? '/' : '/login');
    };
    checkAuth();
  }, []);

  if (!redirectTo) {
    return null;
  }

  return <Redirect href={redirectTo} />;
}
