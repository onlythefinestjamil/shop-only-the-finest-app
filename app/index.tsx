import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WELCOME_KEY } from '../lib/onboarding';

/** First launch opens the welcome screen. Later launches go to Shop. */
export default function Index() {
  const [target, setTarget] = useState<'welcome' | 'shop' | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(WELCOME_KEY)
      .then((value) => setTarget(value === '1' ? 'shop' : 'welcome'))
      .catch(() => setTarget('shop'));
  }, []);

  if (!target) return null;
  return <Redirect href={target === 'welcome' ? '/welcome' : '/shop'} />;
}
