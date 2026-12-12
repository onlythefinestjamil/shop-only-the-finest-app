/**
 * Read an OAuth access token from a callback URL.
 * The fragment is preferred. Base44 still appends the token as a query parameter;
 * that value is accepted so sign-in can finish, and the URL itself is never stored.
 */
export type SocialProviderName = 'google' | 'apple' | 'facebook';

/** https login URL. Google uses the default path; Apple and Facebook get their own segment. */
export function buildSocialLoginUrl(appBaseUrl: string, appId: string, provider: SocialProviderName): string {
  const origin = appBaseUrl.replace(/\/$/, '');
  const redirect = `${origin}/auth`;
  const path = provider === 'google' ? '' : `/${provider}`;
  return `${origin}/api/apps/auth${path}/login?app_id=${encodeURIComponent(appId)}&from_url=${encodeURIComponent(redirect)}`;
}

/**
 * Shown when the browser session does not hand a URL back.
 * Universal links cannot return until apple-app-site-association lists this app.
 */
export function socialSessionFailureMessage(resultType: string): string {
  if (resultType === 'cancel' || resultType === 'dismiss') {
    return 'Sign-in did not return to the app. Email and password still work. Google sign-in also needs the Base44 callback added in Google Cloud, and the site still needs the Apple association file for /auth.';
  }
  return 'Sign-in did not return a session.';
}

export function readAccessToken(callbackUrl: string): string | null {
  const hashIndex = callbackUrl.indexOf('#');
  if (hashIndex >= 0) {
    const fromHash = new URLSearchParams(callbackUrl.slice(hashIndex + 1)).get('access_token');
    if (fromHash) return fromHash;
  }
  try {
    return new URL(callbackUrl).searchParams.get('access_token');
  } catch {
    return null;
  }
}
