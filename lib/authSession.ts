/**
 * Base44 auth session for Only The Finest customer accounts.
 *
 * The access token is stored in the platform keychain via expo-secure-store.
 * A token left in AsyncStorage by older builds is moved into the keychain and deleted.
 *
 * Social sign-in is behind SOCIAL_SIGN_IN, which is off. The guest launch does
 * not open /auth. A token is accepted only from openAuthSessionAsync, and this
 * app does not store one or delete a website account.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@base44/sdk';
import * as SecureStore from 'expo-secure-store';
import { AUTH_RETURN_URL, buildSocialLoginUrl, createSocialAttemptGate } from './authToken';
import { config } from './config';
import { socialSignInEnabled } from './launchFlags';
import { redactSensitive } from './redact';

/** SecureStore keys are limited to alphanumeric characters, ".", "-", and "_". */
export const SESSION_KEY = 'otf.base44.access_token';
const LEGACY_SESSION_KEY = '@otf/base44-access-token';

export type AuthSessionState = {
  status: 'loading' | 'signed_out' | 'signed_in';
  user: User | null;
  error: string | null;
};

export type SocialProvider = 'google' | 'apple' | 'facebook';

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'object' && error && 'message' in error && typeof error.message === 'string' && error.message) {
    return error.message;
  }
  return fallback;
}

async function deleteToken(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY).catch(() => {});
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY).catch(() => {});
}

const GUEST_MESSAGE = 'This app does not create an account. Shop as a guest. To delete a website account, use Privacy and terms.';

function guestOnly(): never {
  throw new Error(GUEST_MESSAGE);
}

/** The app does not restore a Base44 session. A leftover token is deleted. */
export async function restoreSession(): Promise<User | null> {
  await deleteToken();
  return null;
}

export async function login(_email: string, _password: string): Promise<User> {
  return guestOnly();
}

export async function register(_email: string, _password: string): Promise<void> {
  guestOnly();
}

export async function verifyOtp(_email: string, _otpCode: string, _password: string): Promise<User> {
  return guestOnly();
}

export async function resendOtp(_email: string): Promise<void> {
  guestOnly();
}

export async function requestPasswordReset(_email: string): Promise<void> {
  guestOnly();
}

/** Clears any leftover app session. Website account deletion is the email path on the legal screen. */
export async function deleteAccount(): Promise<void> {
  await clearSession();
}

export async function clearSession(): Promise<void> {
  await deleteToken();
}

export function isUnauthorizedError(error: unknown): boolean {
  const value = error as { status?: unknown; response?: { status?: unknown } } | null;
  return value?.status === 401 || value?.response?.status === 401;
}

export function authErrorMessage(error: unknown): string {
  return redactSensitive(errorMessage(error, 'Authentication failed. Check your details and try again.'));
}

const socialAttempts = createSocialAttemptGate();

/**
 * Opens a browser only when social sign-in is explicitly on.
 * The guest launch flag is off, so this returns before any auth URL is built.
 * A token is read only from the openAuthSessionAsync result, then discarded:
 * this app does not keep a Base44 session and does not delete a website account.
 */
export async function socialLogin(provider: SocialProvider): Promise<User> {
  if (!socialSignInEnabled()) return guestOnly();
  const WebBrowser = await import('expo-web-browser');
  const state = socialAttempts.begin(Date.now());
  const loginUrl = buildSocialLoginUrl(config.appBaseUrl, config.appId, provider, state);
  const result = await WebBrowser.openAuthSessionAsync(loginUrl, AUTH_RETURN_URL);
  const token = socialAttempts.accept(
    {
      type: result.type,
      url: result.type === 'success' ? result.url : undefined,
      source: 'openAuthSessionAsync',
    },
    Date.now(),
  );
  if (!token) throw new Error('Sign-in did not return a session.');
  return guestOnly();
}
