/**
 * Social sign-in helpers. The guest launch keeps SOCIAL_SIGN_IN off, so
 * nothing calls these to open a browser. If that flag is later turned on,
 * a token is accepted only from an openAuthSessionAsync success result
 * whose per-attempt state is still live. A deep link never yields a token.
 * The website /auth page is not the return URL: a failed return there can
 * leave the token in the query on a GTM-loaded page.
 */

export type SocialProviderName = 'google' | 'apple' | 'facebook';

export const AUTH_RETURN_URL = 'onlythefinest://auth';
export const AUTH_STATE_TTL_MS = 5 * 60 * 1000;

export function createAuthState(bytes?: Uint8Array): string {
  const value = bytes && bytes.length >= 16 ? bytes.subarray(0, 16) : randomAuthBytes(16);
  return Array.from(value, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function randomAuthBytes(size: number): Uint8Array {
  const out = new Uint8Array(size);
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) throw new Error('Secure random is unavailable.');
  cryptoObj.getRandomValues(out);
  return out;
}

export function statesMatch(expected: string | null | undefined, received: string | null | undefined): boolean {
  if (!expected || !received || expected.length !== received.length) return false;
  let diff = 0;
  for (let index = 0; index < expected.length; index += 1) {
    diff |= expected.charCodeAt(index) ^ received.charCodeAt(index);
  }
  return diff === 0;
}

export type AuthReturn = { accessToken: string | null; state: string | null };

/** Fragment wins over the query. This does not authorize the token. */
export function parseAuthReturn(url: string): AuthReturn {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { accessToken: null, state: null };
  }
  const hash = new URLSearchParams(parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash);
  return {
    accessToken: hash.get('access_token') || parsed.searchParams.get('access_token') || null,
    state: hash.get('state') || parsed.searchParams.get('state') || null,
  };
}

const TOKEN_PATTERN = /^[A-Za-z0-9\-._~+/]+=*$/;

export function acceptableAccessToken(token: string | null): token is string {
  return Boolean(token && token.length >= 20 && token.length <= 4096 && TOKEN_PATTERN.test(token));
}

function sessionUrlAllowed(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.username || url.password) return false;
  if (url.protocol === 'onlythefinest:') return url.hostname === 'auth';
  if (url.protocol !== 'https:') return false;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const host = url.hostname.toLowerCase();
  return (host === 'shoponlythefinest.com' || host === 'www.shoponlythefinest.com') && path === '/auth';
}

export type AuthSessionResult = {
  type?: string;
  url?: string;
  source?: string;
};

export function createSocialAttemptGate() {
  let pending: { state: string; expiresAt: number } | null = null;
  return {
    begin(now: number, bytes?: Uint8Array): string {
      const state = createAuthState(bytes);
      pending = { state, expiresAt: now + AUTH_STATE_TTL_MS };
      return state;
    },
    /**
     * Burns the pending attempt on every read. A second read fails.
     * Expired attempts fail. A URL that did not come from openAuthSessionAsync fails.
     */
    accept(result: AuthSessionResult | null | undefined, now: number): string | null {
      const current = pending;
      pending = null;
      if (!current || now >= current.expiresAt) return null;
      if (!result || result.source !== 'openAuthSessionAsync' || result.type !== 'success' || !result.url) return null;
      if (!sessionUrlAllowed(result.url)) return null;
      const parsed = parseAuthReturn(result.url);
      if (!statesMatch(current.state, parsed.state)) return null;
      if (!acceptableAccessToken(parsed.accessToken)) return null;
      return parsed.accessToken;
    },
  };
}

/** Linking and universal links are not an auth session. */
export function tokenFromDeepLink(_url: string): null {
  return null;
}

export function canonicalAppOrigin(appBaseUrl: string): string {
  const url = new URL(appBaseUrl);
  const host = url.hostname.replace(/^www\./i, '');
  return `${url.protocol}//${host}`;
}

/**
 * Same login URL the website SDK builds: `{appBaseUrl}/login?from_url=`.
 * The return is https on /auth, not a custom scheme. Base44 rejects custom
 * schemes as "Invalid redirect domain". `state` is on that return URL and
 * must be echoed back; a missing or different state is refused.
 */
/** Apex serves the live association file. www redirects there, so the return stays on the apex. */
export const HOSTED_AUTH_RETURN = 'https://shoponlythefinest.com/auth';

export function buildHostedLoginUrl(appBaseUrl: string, state: string): string {
  if (!/^[0-9a-f]{32}$/.test(state)) throw new Error('Sign-in needs a per-attempt state.');
  const returnUrl = `${HOSTED_AUTH_RETURN}?state=${encodeURIComponent(state)}`;
  const base = appBaseUrl.replace(/\/$/, '');
  return `${base}/login?from_url=${encodeURIComponent(returnUrl)}`;
}

/** Provider login URL. The app does not open this while SOCIAL_SIGN_IN is off. */
export function buildSocialLoginUrl(appBaseUrl: string, appId: string, provider: SocialProviderName, state: string): string {
  if (!/^[0-9a-f]{32}$/.test(state)) throw new Error('Social sign-in needs a per-attempt state.');
  const origin = canonicalAppOrigin(appBaseUrl);
  const fromUrl = `${AUTH_RETURN_URL}?state=${encodeURIComponent(state)}`;
  const path = provider === 'google' ? '' : `/${provider}`;
  return `${origin}/api/apps/auth${path}/login?app_id=${encodeURIComponent(appId)}&state=${encodeURIComponent(state)}&from_url=${encodeURIComponent(fromUrl)}`;
}

export function socialSessionFailureMessage(resultType: string): string {
  if (resultType === 'cancel' || resultType === 'dismiss') {
    return 'Sign-in did not return to the app.';
  }
  return 'Sign-in did not return a session.';
}
