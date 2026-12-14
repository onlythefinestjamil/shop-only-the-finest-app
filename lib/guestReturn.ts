import AsyncStorage from '@react-native-async-storage/async-storage';
import { safeGuestReturn } from './guestMode';

const RETURN_KEY = '@otf/guest-return';

export async function rememberGuestReturn(path: string): Promise<void> {
  const safe = safeGuestReturn(path);
  if (!safe) return;
  await AsyncStorage.setItem(RETURN_KEY, safe).catch(() => {});
}

export async function takeGuestReturn(): Promise<string | null> {
  const stored = await AsyncStorage.getItem(RETURN_KEY).catch(() => null);
  await AsyncStorage.removeItem(RETURN_KEY).catch(() => {});
  return safeGuestReturn(stored);
}
