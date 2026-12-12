/**
 * Drop-alert scaffold. PUSH_NOTIFICATIONS stays off, so this never asks for
 * permission and never requests a token. No APNs or FCM key is committed.
 *
 * When Jamil turns the flag on, the next native build needs expo-notifications
 * and his push credentials. Prompt after the first add-to-cart, not at launch.
 */

import { pushNotificationsEnabled } from './launchFlags';

export type DropAlertPrompt = 'add_to_cart' | 'sign_in';

export async function maybePromptForDropAlerts(_reason: DropAlertPrompt): Promise<string | null> {
  if (!pushNotificationsEnabled()) return null;
  const Notifications = await import('expo-notifications');
  const existing = await Notifications.getPermissionsAsync();
  const permission = existing.granted ? existing : await Notifications.requestPermissionsAsync();
  if (!permission.granted) return null;
  const token = await Notifications.getExpoPushTokenAsync();
  return token.data;
}
