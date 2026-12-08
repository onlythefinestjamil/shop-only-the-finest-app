/**
 * Base44 auth session for Only The Finest customer accounts.
 *
 * The access token is stored in the platform keychain via expo-secure-store.
 * A token left in AsyncStorage by older builds is moved into the keychain and deleted.
 *
 * Social sign-in stays on the https app origin. Base44 rejects custom URL schemes
 * ("Invalid redirect domain"). The https callback is claimed with associated domains
 * (preferUniversalLinks) so the session returns to the app. The token is read from
 * the callback and is not written anywhere except the keychain.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@base44/sdk';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { readAccessToken } from './authToken';
import { getBase44Client, resetBase44Client } from './base44';
import { config } from './config';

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

/** Restore the token into the SDK, then validate it server-side with auth.me(). */
export async function restoreSession(): Promise<User | null> {
  const client = getBase44Client();
  const token = await readToken().catch(() => null);
  if (!token) return null;
  try {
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
  const client = getBase44Client();
  await client.auth.register({ email: email.trim(), password });
}

export async function verifyOtp(email: string, otpCode: string, password: string): Promise<User> {
  const client = getBase44Client();
  await client.auth.verifyOtp({ email: email.trim(), otpCode: otpCode.trim() });
  return login(email, password);
}

export async function resendOtp(email: string): Promise<void> {
  const client = getBase44Client();
  await client.auth.resendOtp(email.trim());
}

export async function requestPasswordReset(email: string): Promise<void> {
  const client = getBase44Client();
  await client.auth.resetPasswordRequest(email.trim());
}

/**
 * Delete the signed-in Base44 user, then drop the local session.
 * Throws when the server refuses — the app does not report success in that case.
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
  return errorMessage(error, 'Authentication failed. Check your details and try again.');
}

/**
 * Social sign-in via the Base44 auth server.
 * Google is the default provider path; Apple and Facebook use their own path segments.
 * The redirect is the https /auth URL on the storefront origin.
 */
export async function socialLogin(provider: SocialProvider): Promise<User> {
  const client = getBase44Client();
  WebBrowser.maybeCompleteAuthSession();
  const redirect = `${config.appBaseUrl.replace(/\/$/, '')}/auth`;
  const path = provider === 'google' ? '' : `/${provider}`;
  const loginUrl = `${config.appBaseUrl.replace(/\/$/, '')}/api/apps/auth${path}/login?app_id=${encodeURIComponent(config.appId)}&from_url=${encodeURIComponent(redirect)}`;
  const result = await WebBrowser.openAuthSessionAsync(loginUrl, redirect, {
    preferEphemeralSession: true,
    preferUniversalLinks: true,
  });
  if (result.type !== 'success' || !result.url) throw new Error('Sign-in was cancelled.');
  const token = readAccessToken(result.url);
  if (!token) throw new Error('Sign-in did not return a token.');
  await writeToken(token);
  client.auth.setToken(token, false);
  return client.auth.me();
}
