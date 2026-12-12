/**
 * Drop-alert scaffold. PUSH_NOTIFICATIONS stays off, so this never asks for
 * permission and never requests a token. No APNs or FCM key is committed.
 *
 * When Jamil turns the flag on, the next native build needs expo-notifications
 * and his push credentials. Prompt after the first add-to-cart, not at launch.
 */

import { pushNotificationsEnabled } from './launchFlags';

export type DropAlertPrompt = 'add_to_cart' | 'sign_in';

/** Held only in this process. Never posted to a server. */
let heldToken: string | null = null;

export function dropAlertAction(enabled: boolean): 'skip' | 'prompt' {
  return enabled ? 'prompt' : 'skip';
}

export function heldDropAlertToken(): string | null {
  return heldToken;
}

export async function maybePromptForDropAlerts(_reason: DropAlertPrompt): Promise<string | null> {
  if (dropAlertAction(pushNotificationsEnabled()) === 'skip') return null;
  try {
    const Notifications = await import('expo-notifications');
    const Constants = await import('expo-constants');
    const projectId = Constants.default.expoConfig?.extra?.eas?.projectId;
    if (typeof projectId !== 'string' || projectId.length === 0) return null;
    const existing = await Notifications.getPermissionsAsync();
    const permission = existing.granted ? existing : await Notifications.requestPermissionsAsync();
    if (!permission.granted) return null;
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    heldToken = token.data;
    return heldToken;
  } catch {
    return null;
  }
}
