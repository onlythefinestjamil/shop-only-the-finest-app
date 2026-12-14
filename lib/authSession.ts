/**
 * Base44 accounts for the same shop as shoponlythefinest.com.
 *
 * The access token is stored in the platform keychain via expo-secure-store.
 * Hosted login matches the website SDK: /login?from_url= an https /auth URL.
 * Google, Apple, and Facebook buttons stay behind SOCIAL_SIGN_IN, which is off.
 * A token is accepted only from openAuthSessionAsync after the state matches.
 * This file does not delete a website user record.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@base44/sdk';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { buildHostedLoginUrl, buildSocialLoginUrl, createSocialAttemptGate } from './authToken';
import { getBase44Client, resetBase44Client } from './base44';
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

async function readToken(): Promise<string | null> {
  const secure = await SecureStore.getItemAsync(SESSION_KEY).catch(() => null);
  if (secure) return secure;
  const legacy = await AsyncStorage.getItem(LEGACY_SESSION_KEY).catch(() => null);
  if (!legacy) return null;
  await SecureStore.setItemAsync(SESSION_KEY, legacy);
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY).catch(() => {});
  return legacy;
}

async function writeToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(SESSION_KEY, token);
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY).catch(() => {});
}

async function deleteToken(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY).catch(() => {});
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY).catch(() => {});
}

const GUEST_MESSAGE = 'Sign in with the shoponlythefinest.com account. Provider buttons stay off.';

function guestOnly(): never {
  throw new Error(GUEST_MESSAGE);
}

/** Restore the token into the SDK, then validate it with auth.me(). */
export async function restoreSession(): Promise<User | null> {
  const token = await readToken().catch(() => null);
  if (!token) return null;
  try {
    const client = getBase44Client();
    client.auth.setToken(token, false);
    return await client.auth.me();
  } catch {
    await clearSession();
    return null;
  }
}

export async function login(email: string, password: string): Promise<User> {
  const client = getBase44Client();
  const response = await client.auth.loginViaEmailPassword(email.trim(), password);
  if (!response?.access_token || !response.user) {
    throw new Error('Sign-in did not return a session.');
  }
  await writeToken(response.access_token);
  client.auth.setToken(response.access_token, false);
  return response.user;
}

export async function register(email: string, password: string): Promise<void> {
  await getBase44Client().auth.register({ email: email.trim(), password });
}

export async function verifyOtp(email: string, otpCode: string, password: string): Promise<User> {
  await getBase44Client().auth.verifyOtp({ email: email.trim(), otpCode: otpCode.trim() });
  return login(email, password);
}

export async function resendOtp(email: string): Promise<void> {
  await getBase44Client().auth.resendOtp(email.trim());
}

export async function requestPasswordReset(email: string): Promise<void> {
  await getBase44Client().auth.resetPasswordRequest(email.trim());
}

/**
 * Signed-in deletion uses the live Base44 user record.
 * The session is cleared only after the server accepts it.
 * Do not treat a refusal as success.
 */
export async function deleteAccount(): Promise<void> {
  const client = getBase44Client();
  const user = await client.auth.me();
  if (!user?.id) throw new Error('No signed-in account to delete.');
  await client.entities.User.delete(user.id);
  await clearSession();
}

export async function clearSession(): Promise<void> {
  await deleteToken();
  resetBase44Client();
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
 * Provider buttons stay off. The gate is first so a deep link cannot open them.
 */
export async function socialLogin(provider: SocialProvider): Promise<User> {
  if (!socialSignInEnabled()) return guestOnly();
  const WebBrowser = await import('expo-web-browser');
  const state = socialAttempts.begin(Date.now());
  const loginUrl = buildSocialLoginUrl(config.appBaseUrl, config.appId, provider, state);
  const result = await WebBrowser.openAuthSessionAsync(loginUrl, 'onlythefinest://auth');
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

/**
 * The website's hosted Base44 login. On web this navigates away.
 * On a phone the return must be the https /auth URL with the same state.
 */
export async function hostedLogin(): Promise<User> {
  const state = socialAttempts.begin(Date.now());
  const loginUrl = buildHostedLoginUrl(config.appBaseUrl, state);
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.assign(loginUrl);
    return new Promise(() => {});
  }
  const WebBrowser = await import('expo-web-browser');
  const result = await WebBrowser.openAuthSessionAsync(loginUrl, 'https://www.shoponlythefinest.com/auth');
  const token = socialAttempts.accept(
    {
      type: result.type,
      url: result.type === 'success' ? result.url : undefined,
      source: 'openAuthSessionAsync',
    },
    Date.now(),
  );
  if (!token) throw new Error('Sign-in did not return to the app.');
  const client = getBase44Client();
  await writeToken(token);
  client.auth.setToken(token, false);
  return client.auth.me();
}
